import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-radix"
import { CheckSquare, AlertCircle, Clock, Filter, CheckCircle2, XCircle } from "lucide-react"
import { useAllTasks, useUpdateTaskStatus } from "@/hooks/useComments"
import { useTenant } from "@/hooks/useTenant"
import { useToast } from "@/hooks/use-toast"
import { useNavigate } from "react-router-dom"
import { useQueryClient } from "@tanstack/react-query"
import { MayorAuthorizationDialog } from "@/components/project/MayorAuthorizationDialog"
import type { ProjectComment } from "@/domain/entities"
import { AuthorizationService } from "@/services/AuthorizationService"
import { supabase } from "@/integrations/supabase/client"

type TaskFilter = 'all' | 'pending' | 'in_progress' | 'completed' | 'overdue'
type PriorityFilter = 'all' | 'critical' | 'urgent' | 'normal' | 'low'

export default function Tasks() {
  const { currentTenant } = useTenant()
  const { toast } = useToast()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const updateTaskStatus = useUpdateTaskStatus()

  const [statusFilter, setStatusFilter] = React.useState<TaskFilter>('all')
  const [priorityFilter, setPriorityFilter] = React.useState<PriorityFilter>('all')
  const [selectedAuthTask, setSelectedAuthTask] = React.useState<ProjectComment | null>(null)

  // Fetch all tasks for the current tenant
  const { data: tasksData, isLoading: loading } = useAllTasks()

  const handleStatusUpdate = async (taskId: string, projectId: string, newStatus: 'pending' | 'in_progress' | 'completed' | 'cancelled') => {
    try {
      await updateTaskStatus.mutateAsync({
        commentId: taskId,
        projectId,
        status: newStatus
      })

      toast({
        title: "Success",
        description: `Task marked as ${newStatus.replace('_', ' ')}`
      })
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update task",
        variant: "destructive"
      })
    }
  }

  const handleAuthorizeApplication = async (notes?: string) => {
    if (!selectedAuthTask?.project_id) return

    try {
      // 1. Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('User not authenticated')

      // 2. Get authorization record for this project
      const { data: authRecord, error: authError } = await supabase
        .from('application_authorizations')
        .select('id')
        .eq('project_id', selectedAuthTask.project_id)
        .eq('authorization_status', 'pending_mayor_approval')
        .single()

      if (authError || !authRecord) {
        throw new Error('Authorization record not found')
      }

      // 3. Authorize the application
      const result = await AuthorizationService.authorizeApplication({
        authorizationId: authRecord.id,
        authorizedByUserId: user.id,
        authorizationNotes: notes
      })

      if (!result.success) {
        throw new Error(String(result.error))
      }

      // 4. Update project status to AWAITING_FACES_APPROVAL
      const { error: projectError } = await supabase
        .from('projects')
        .update({ 
          status: 'AWAITING_FACES_APPROVAL',
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedAuthTask.project_id)

      if (projectError) throw projectError

      // 5. Log the authorization activity
      await supabase.from('activity_log').insert({
        tenant_id: currentTenant?.tenant_id,
        project_id: selectedAuthTask.project_id,
        user_id: user.id,
        action: 'approved',
        entity_type: 'project',
        entity_id: selectedAuthTask.project_id,
        changes: {
          action: 'mayor_authorization',
          authorization_id: authRecord.id,
          notes: notes || null,
          status_from: 'PENDING_MAYOR_APPROVAL',
          status_to: 'AWAITING_FACES_APPROVAL'
        }
      })

      // 6. Complete the authorization task
      await updateTaskStatus.mutateAsync({
        commentId: selectedAuthTask.id,
        projectId: selectedAuthTask.project_id,
        status: 'completed'
      })

      // 7. Refresh tasks list
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['comments'] })

      setSelectedAuthTask(null)
      toast({
        title: "Success",
        description: "Application authorized and forwarded to Faces NGO"
      })
    } catch (error: any) {
      console.error('Authorization error:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to authorize application",
        variant: "destructive"
      })
    }
  }

  const handleRejectApplication = async (reason: string) => {
    if (!selectedAuthTask?.project_id) return

    try {
      // 1. Get authorization record for this project
      const { data: authRecord, error: authError } = await supabase
        .from('application_authorizations')
        .select('id')
        .eq('project_id', selectedAuthTask.project_id)
        .eq('authorization_status', 'pending_mayor_approval')
        .single()

      if (authError || !authRecord) {
        throw new Error('Authorization record not found')
      }

      // 2. Reject the application
      const result = await AuthorizationService.rejectApplication({
        authorizationId: authRecord.id,
        rejectionReason: reason
      })

      if (!result.success) {
        throw new Error(String(result.error))
      }

      // 3. Update project status to DRAFT (send back to Executive Secretary)
      const { error: projectError } = await supabase
        .from('projects')
        .update({ 
          status: 'DRAFT',
          updated_at: new Date().toISOString()
        })
        .eq('id', selectedAuthTask.project_id)

      if (projectError) throw projectError

      // 4. Log the rejection activity
      const { data: { user: currentUser } } = await supabase.auth.getUser()
      if (currentUser) {
        await supabase.from('activity_log').insert({
          tenant_id: currentTenant?.tenant_id,
          project_id: selectedAuthTask.project_id,
          user_id: currentUser.id,
          action: 'rejected',
          entity_type: 'project',
          entity_id: selectedAuthTask.project_id,
          changes: {
            action: 'mayor_rejection',
            authorization_id: authRecord.id,
            rejection_reason: reason,
            status_from: 'PENDING_MAYOR_APPROVAL',
            status_to: 'DRAFT'
          }
        })
      }

      // 5. Complete the authorization task
      await updateTaskStatus.mutateAsync({
        commentId: selectedAuthTask.id,
        projectId: selectedAuthTask.project_id,
        status: 'completed'
      })

      // 6. Refresh tasks list
      queryClient.invalidateQueries({ queryKey: ['tasks'] })
      queryClient.invalidateQueries({ queryKey: ['comments'] })

      setSelectedAuthTask(null)
      toast({
        title: "Application Rejected",
        description: "Application returned to Executive Secretary for revision"
      })
    } catch (error: any) {
      console.error('Rejection error:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to reject application",
        variant: "destructive"
      })
    }
  }

  // Mock data for demonstration
  const mockTasks: Array<ProjectComment & { project_name?: string; project_id?: string }> = [
    {
      id: '1',
      project_id: 'proj-1',
      project_name: 'Sliema Bus Stop #123',
      tenant_id: currentTenant?.tenant_id || '',
      user_id: 'user-1',
      comment_text: 'Power supply issue at Sliema site needs immediate attention',
      comment_type: 'URGENT_ISSUE',
      visibility: 'external',
      requires_response: true,
      is_task: true,
      task_status: 'pending',
      priority: 'critical',
      due_date: new Date(Date.now() - 86400000).toISOString(), // Yesterday
      created_at: new Date(Date.now() - 172800000).toISOString(),
      updated_at: new Date(Date.now() - 172800000).toISOString(),
      resolved: false,
      edited: false,
      assigned_tenant: { name: 'Sliema Local Council', type: 'LocalCouncil' },
      user: { email: 'admin@faces.com.mt' },
      tenant: { name: 'Faces NGO', type: 'Faces' }
    },
    {
      id: '2',
      project_id: 'proj-2',
      project_name: 'Valletta Bus Stop #456',
      tenant_id: currentTenant?.tenant_id || '',
      user_id: 'user-2',
      comment_text: 'PA Malta requested additional tree survey data',
      comment_type: 'PA_RESPONSE_NEEDED',
      visibility: 'external',
      requires_response: true,
      is_task: true,
      task_status: 'in_progress',
      priority: 'urgent',
      due_date: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
      created_at: new Date(Date.now() - 259200000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
      resolved: false,
      edited: false,
      assigned_tenant: { name: 'Valletta Council', type: 'LocalCouncil' },
      user: { email: 'reviewer@faces.com.mt' },
      tenant: { name: 'Faces NGO', type: 'Faces' }
    },
    {
      id: '3',
      project_id: 'proj-3',
      project_name: 'Mdina Bus Stop #789',
      tenant_id: currentTenant?.tenant_id || '',
      user_id: 'user-3',
      comment_text: 'Please upload site photos from all four directions',
      comment_type: 'SITE_PHOTO_REQUEST',
      visibility: 'external',
      requires_response: true,
      is_task: true,
      task_status: 'pending',
      priority: 'normal',
      due_date: new Date(Date.now() + 172800000).toISOString(), // 2 days
      created_at: new Date(Date.now() - 86400000).toISOString(),
      updated_at: new Date(Date.now() - 86400000).toISOString(),
      resolved: false,
      edited: false,
      assigned_tenant: { name: 'Mdina Council', type: 'LocalCouncil' },
      user: { email: 'admin@faces.com.mt' },
      tenant: { name: 'Faces NGO', type: 'Faces' }
    }
  ]

  // Use real data if available, otherwise show empty state
  // Add project_name from project data
  const tasks = (tasksData || []).map(task => ({
    ...task,
    project_name: (task as any).project?.bus_stop?.street_name || `Project ${(task as any).project?.id?.substring(0, 8)}` || 'Unknown Project'
  }))

  // Filter tasks
  const filteredTasks = tasks.filter(task => {
    if (statusFilter !== 'all') {
      if (statusFilter === 'overdue') {
        const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.task_status !== 'completed'
        if (!isOverdue) return false
      } else if (task.task_status !== statusFilter) {
        return false
      }
    }

    if (priorityFilter !== 'all' && task.priority !== priorityFilter) {
      return false
    }

    return true
  })

  // Group by priority
  const tasksByPriority = {
    critical: filteredTasks.filter(t => t.priority === 'critical'),
    urgent: filteredTasks.filter(t => t.priority === 'urgent'),
    normal: filteredTasks.filter(t => t.priority === 'normal'),
    low: filteredTasks.filter(t => t.priority === 'low')
  }

  // Calculate stats
  const stats = {
    pending: tasks.filter(t => t.task_status === 'pending').length,
    overdue: tasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.task_status !== 'completed').length,
    dueToday: tasks.filter(t => {
      if (!t.due_date || t.task_status === 'completed') return false
      const due = new Date(t.due_date)
      const today = new Date()
      return due.toDateString() === today.toDateString()
    }).length,
    completed: tasks.filter(t => t.task_status === 'completed').length
  }

  const getDueDateColor = (dueDate?: string, status?: string) => {
    if (!dueDate || status === 'completed') return 'text-muted-foreground'
    const due = new Date(dueDate)
    const now = new Date()
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return 'text-red-600 font-semibold'
    if (diffDays === 0) return 'text-orange-600 font-semibold'
    if (diffDays <= 2) return 'text-yellow-600'
    return 'text-muted-foreground'
  }

  const getDueDateText = (dueDate?: string, status?: string) => {
    if (!dueDate) return 'No due date'
    if (status === 'completed') return `Completed`
    
    const due = new Date(dueDate)
    const now = new Date()
    const diffDays = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`
    if (diffDays === 0) return 'Due today'
    if (diffDays === 1) return 'Due tomorrow'
    return `Due in ${diffDays} days`
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'border-red-500 bg-red-50 text-red-700'
      case 'urgent': return 'border-orange-500 bg-orange-50 text-orange-700'
      case 'normal': return 'border-blue-500 bg-blue-50 text-blue-700'
      case 'low': return 'border-gray-500 bg-gray-50 text-gray-700'
      default: return 'border-gray-500 bg-gray-50 text-gray-700'
    }
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical': return '🔴'
      case 'urgent': return '🟠'
      case 'normal': return '🟡'
      case 'low': return '⚪'
      default: return '⚪'
    }
  }

  return (
    <PageLayout>
      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold">{stats.pending}</p>
              </div>
              <CheckSquare className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Overdue</p>
                <p className="text-2xl font-bold text-red-600">{stats.overdue}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Due Today</p>
                <p className="text-2xl font-bold text-orange-600">{stats.dueToday}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <div className="flex-1">
              <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tasks</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex-1">
              <Select value={priorityFilter} onValueChange={(v: any) => setPriorityFilter(v)}>
                <SelectTrigger>
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="critical">🔴 Critical</SelectItem>
                  <SelectItem value="urgent">🟠 Urgent</SelectItem>
                  <SelectItem value="normal">🟡 Normal</SelectItem>
                  <SelectItem value="low">⚪ Low</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks by Priority */}
      <div className="space-y-6">
        {(['critical', 'urgent', 'normal', 'low'] as const).map(priority => {
          const priorityTasks = tasksByPriority[priority]
          if (priorityTasks.length === 0) return null

          return (
            <div key={priority}>
              <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
                {getPriorityIcon(priority)} {priority.charAt(0).toUpperCase() + priority.slice(1)} Priority ({priorityTasks.length})
              </h2>

              <div className="space-y-3">
                {priorityTasks.map(task => (
                  <Card key={task.id} className={`border-l-4 ${getPriorityColor(task.priority)}`}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="text-xs">
                              {task.comment_type?.replace(/_/g, ' ')}
                            </Badge>
                            <Badge 
                              variant="outline" 
                              className={`text-xs ${
                                task.task_status === 'completed' 
                                  ? 'border-green-300 text-green-700 bg-green-50'
                                  : task.task_status === 'in_progress'
                                  ? 'border-blue-300 text-blue-700 bg-blue-50'
                                  : 'border-yellow-300 text-yellow-700 bg-yellow-50'
                              }`}
                            >
                              {task.task_status?.replace('_', ' ').toUpperCase()}
                            </Badge>
                          </div>

                          <p className="font-medium mb-2">{task.comment_text}</p>

                          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                            <span>📍 {task.project_name}</span>
                            <span>•</span>
                            <span>👤 {task.assigned_tenant?.name}</span>
                            <span>•</span>
                            <span className={getDueDateColor(task.due_date, task.task_status)}>
                              ⏰ {getDueDateText(task.due_date, task.task_status)}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 ml-4">
                          {task.task_status !== 'completed' && (
                            <>
                              {/* Check if this is an authorization task */}
                              {(task.comment_text?.toLowerCase().includes('authorization') || 
                               (task.comment_type === 'PA_RESPONSE_NEEDED' && task.priority === 'critical')) && (
                                <Button
                                  size="sm"
                                  onClick={() => setSelectedAuthTask(task)}
                                  className="bg-green-600 hover:bg-green-700"
                                >
                                  Authorize Application
                                </Button>
                              )}
                              {task.task_status === 'pending' && 
                               !task.comment_text?.toLowerCase().includes('authorization') && 
                               !(task.comment_type === 'PA_RESPONSE_NEEDED' && task.priority === 'critical') && (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleStatusUpdate(task.id, task.project_id!, 'in_progress')}
                                >
                                  Start
                                </Button>
                              )}
                              <Button
                                size="sm"
                                onClick={() => handleStatusUpdate(task.id, task.project_id!, 'completed')}
                              >
                                <CheckCircle2 className="h-4 w-4 mr-1" />
                                Complete
                              </Button>
                            </>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => navigate(`/app/projects/${task.project_id}`)}
                          >
                            View Project
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )
        })}

        {filteredTasks.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <CheckCircle2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-lg font-medium">No tasks found</p>
              <p className="text-sm text-muted-foreground mt-1">
                {statusFilter !== 'all' || priorityFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'All caught up! No pending tasks.'}
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Mayor Authorization Dialog */}
      <MayorAuthorizationDialog
        open={!!selectedAuthTask}
        onOpenChange={(open) => !open && setSelectedAuthTask(null)}
        onAuthorize={handleAuthorizeApplication}
        onReject={handleRejectApplication}
        applicationDetails={{
          busStopId: (selectedAuthTask as any)?.project?.bus_stop?.tm_ref || 'N/A',
          location: (selectedAuthTask as any)?.project?.bus_stop?.street_name 
            ? `${(selectedAuthTask as any)?.project?.bus_stop?.street_name} - ${(selectedAuthTask as any)?.project?.bus_stop?.locality}` 
            : 'Unknown Location',
          submittedBy: selectedAuthTask?.user?.email || 'Unknown',
          submittedAt: selectedAuthTask?.created_at || new Date().toISOString()
        }}
      />
    </PageLayout>
  )
}
