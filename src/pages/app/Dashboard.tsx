import * as React from "react"
import { useNavigate } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useTenant } from "@/hooks/useTenant"
import { useDashboardData } from "@/hooks/useDashboardData"
import { useAllTasks } from "@/hooks/useComments"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { SkeletonStatsCard, SkeletonApplicationCard, SkeletonTaskCard } from "@/components/ui/skeleton-card"
import { supabase } from "@/integrations/supabase/client"
import { Folder, FileText, Clock, TrendingUp, Plus } from "lucide-react"
import {
  WorkflowPipeline,
  UrgentActionsPanel,
  MyTasksWidget,
  ActivityFeed,
  PortfolioSummary,
  BusStopPortfolio,
  TaskWindow,
  MilestoneWindow,
  ApplicationWindow,
  generateUrgentActions,
  convertCommentToTaskSummary,
  DEFAULT_MILESTONES,
  MOCK_BUS_STOP_STATS
} from "@/components/dashboard"

export default function Dashboard() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  
  // Fetch dashboard data
  const { data: dashboardData, isLoading: isDashboardLoading } = useDashboardData()
  const { data: tasksData, isLoading: isTasksLoading } = useAllTasks()

  // Fetch recent projects for ApplicationWindow
  const { data: projects } = useQuery({
    queryKey: ['recent-projects', currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant?.tenant_id) return []
      
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          bus_stop:bus_stop_refs(tm_ref, street_name, locality)
        `)
        .eq('tenant_id', currentTenant.tenant_id)
        .order('updated_at', { ascending: false })
        .limit(10)
      
      if (error) throw error
      return data || []
    },
    enabled: !!currentTenant?.tenant_id
  })

  // Convert tasks for widget
  const myTasks = React.useMemo(() => {
    if (!tasksData) return []
    return tasksData
      .filter(task => task.task_status !== 'completed')
      .slice(0, 5)
      .map(task => convertCommentToTaskSummary(task as any))
  }, [tasksData])

  // Convert tasks for TaskWindow
  const taskWindowData = React.useMemo(() => {
    if (!tasksData) return []
    return tasksData
      .filter(task => task.task_status !== 'completed')
      .slice(0, 5)
      .map(task => ({
        id: task.id,
        title: task.comment_text.substring(0, 100),
        status: task.task_status as any || 'pending',
        priority: (task.priority as any) || 'normal',
        dueDate: task.due_date || new Date().toISOString(),
        projectId: task.project_id,
        projectName: (task as any).project?.bus_stop?.street_name || `Project ${task.project_id.slice(0, 8)}`
      }))
  }, [tasksData])

  // Convert projects for ApplicationWindow
  const applicationWindowData = React.useMemo(() => {
    if (!projects) return []
    return projects.map(project => ({
      id: project.id,
      busStopName: (project as any).bus_stop?.street_name || `Project ${project.id.slice(0, 8)}`,
      busStopRef: (project as any).bus_stop?.tm_ref || 'N/A',
      locality: (project as any).bus_stop?.locality || 'Unknown',
      status: project.status,
      createdAt: project.created_at,
      updatedAt: project.updated_at,
      assignedTo: undefined // TODO: Add assignee field
    }))
  }, [projects])

  // Generate urgent actions
  const urgentActions = React.useMemo(() => {
    if (!dashboardData) return []
    return generateUrgentActions(dashboardData.urgentActions)
  }, [dashboardData])

  // Mock activity feed (TODO: Implement real activity feed)
  const activities = React.useMemo(() => [], [])

  const isLoading = isDashboardLoading

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
            <p className="text-sm text-gray-600 mt-1">
              {currentTenant?.tenant_name}
            </p>
          </div>
          <Button onClick={() => navigate("/app/projects/new")}>
            <Plus className="h-4 w-4 mr-2" />
            New Application
          </Button>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-4">
          {isLoading ? (
            <>
              <SkeletonStatsCard />
              <SkeletonStatsCard />
              <SkeletonStatsCard />
              <SkeletonStatsCard />
            </>
          ) : (
            <>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Applications
              </CardTitle>
              <Folder className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{dashboardData?.stats.total || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Active Projects
              </CardTitle>
              <Clock className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{dashboardData?.stats.active || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Completed
              </CardTitle>
              <TrendingUp className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{dashboardData?.stats.completed || 0}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Shelters Installed
              </CardTitle>
              <FileText className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold">{dashboardData?.portfolioStats.installed || 0}</div>
            </CardContent>
          </Card>
            </>
          )}
        </div>

        {/* Workflow Pipeline */}
        <WorkflowPipeline 
          stages={dashboardData?.workflowStages || []} 
          isLoading={isLoading}
        />

        {/* Main Content */}
        <div className="grid gap-4 lg:grid-cols-3">
          {/* Recent Applications */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Recent Applications</CardTitle>
            </CardHeader>
            <CardContent>
              <ApplicationWindow 
                applications={applicationWindowData} 
                isLoading={isLoading}
                title=""
              />
            </CardContent>
          </Card>

          {/* Tasks & Actions */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>My Tasks</CardTitle>
              </CardHeader>
              <CardContent>
                <TaskWindow 
                  tasks={taskWindowData} 
                  isLoading={isTasksLoading}
                />
              </CardContent>
            </Card>

            <UrgentActionsPanel 
              actions={urgentActions} 
              isLoading={isLoading}
            />
          </div>
        </div>

        {/* Bus Stop Portfolio */}
        <BusStopPortfolio 
          stats={MOCK_BUS_STOP_STATS}
          isLoading={isLoading}
        />
      </div>
    </PageLayout>
  )
}
