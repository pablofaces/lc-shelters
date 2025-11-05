import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  Play,
  Pause,
  User,
  Mail,
  Phone,
  Loader2,
  FileText
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"
import {
  InstallationSchedule,
  InstallationMilestone,
  MILESTONE_STATUS_LABELS,
  INSTALLATION_STATUS_LABELS
} from "@/domain/entities/milestone4"

interface InstallationProgressCardProps {
  projectId: string
  onProgressUpdate?: () => void
}

export function InstallationProgressCard({
  projectId,
  onProgressUpdate
}: InstallationProgressCardProps) {
  const [schedule, setSchedule] = useState<InstallationSchedule | null>(null)
  const [milestones, setMilestones] = useState<InstallationMilestone[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    loadInstallationData()
  }, [projectId])

  const loadInstallationData = async () => {
    try {
      const { data, error } = await supabase.rpc('get_installation_schedule', {
        p_project_id: projectId
      })

      if (error) throw error

      if (data) {
        setSchedule(data.schedule)
        setMilestones(data.milestones || [])
      }
    } catch (error: any) {
      console.error('Error loading installation data:', error)
      toast({
        title: "Error",
        description: "Failed to load installation data",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const handleStartInstallation = async () => {
    if (!schedule) return

    setUpdating('start')
    try {
      const { data, error } = await supabase.rpc('update_installation_progress', {
        p_installation_id: schedule.id,
        p_status: 'in_progress',
        p_actual_start_date: new Date().toISOString().split('T')[0],
        p_notes: null
      })

      if (error) throw error

      if (data && !data.success) {
        throw new Error(data.error || 'Failed to start installation')
      }

      toast({
        title: "Installation Started",
        description: "Installation is now in progress",
      })

      onProgressUpdate?.()
      await loadInstallationData()

    } catch (error: any) {
      console.error('Error starting installation:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to start installation",
        variant: "destructive"
      })
    } finally {
      setUpdating(null)
    }
  }

  const handleCompleteMilestone = async (milestoneId: string) => {
    setUpdating(milestoneId)
    try {
      const { data, error } = await supabase.rpc('complete_installation_milestone', {
        p_milestone_id: milestoneId,
        p_notes: null
      })

      if (error) throw error

      if (data && !data.success) {
        throw new Error(data.error || 'Failed to complete milestone')
      }

      toast({
        title: "Milestone Completed",
        description: data.all_completed 
          ? "All milestones completed! Installation is ready for final inspection."
          : "Milestone marked as complete",
      })

      onProgressUpdate?.()
      await loadInstallationData()

    } catch (error: any) {
      console.error('Error completing milestone:', error)
      toast({
        title: "Error",
        description: error.message || "Failed to complete milestone",
        variant: "destructive"
      })
    } finally {
      setUpdating(null)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    )
  }

  if (!schedule) {
    return (
      <Card>
        <CardContent className="py-8">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No installation schedule found for this project.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  const completedMilestones = milestones.filter(m => m.status === 'completed').length
  const totalMilestones = milestones.length
  const overallProgress = totalMilestones > 0 ? (completedMilestones / totalMilestones) * 100 : 0

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500'
      case 'in_progress': return 'bg-blue-500'
      case 'blocked': return 'bg-red-500'
      default: return 'bg-gray-300'
    }
  }

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'completed': return 'default'
      case 'in_progress': return 'secondary'
      case 'blocked': return 'destructive'
      default: return 'outline'
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>Installation Progress</CardTitle>
            <CardDescription>
              Track installation milestones and overall progress
            </CardDescription>
          </div>
          <Badge variant={getStatusVariant(schedule.status)}>
            {INSTALLATION_STATUS_LABELS[schedule.status as keyof typeof INSTALLATION_STATUS_LABELS]}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Overall Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Overall Progress</span>
            <span className="text-muted-foreground">
              {completedMilestones} of {totalMilestones} milestones completed
            </span>
          </div>
          <Progress value={overallProgress} className="h-2" />
          <p className="text-xs text-muted-foreground text-right">
            {Math.round(overallProgress)}% complete
          </p>
        </div>

        <Separator />

        {/* Contractor Information */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Contractor Details</h4>
          <div className="grid gap-2 text-sm">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{schedule.contractor_name}</span>
            </div>
            {schedule.contractor_contact && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{schedule.contractor_contact}</span>
              </div>
            )}
            {schedule.contractor_email && (
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">{schedule.contractor_email}</span>
              </div>
            )}
          </div>
        </div>

        <Separator />

        {/* Schedule Information */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Schedule</h4>
          <div className="grid gap-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Scheduled Date:</span>
              <span className="font-medium">
                {new Date(schedule.scheduled_date).toLocaleDateString()}
              </span>
            </div>
            {schedule.actual_start_date && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Started:</span>
                <span className="font-medium">
                  {new Date(schedule.actual_start_date).toLocaleDateString()}
                </span>
              </div>
            )}
            {schedule.estimated_duration_days && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Estimated Duration:</span>
                <span className="font-medium">{schedule.estimated_duration_days} days</span>
              </div>
            )}
            {schedule.actual_completion_date && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Completed:</span>
                <span className="font-medium text-green-600">
                  {new Date(schedule.actual_completion_date).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>
        </div>

        <Separator />

        {/* Milestones */}
        <div className="space-y-3">
          <h4 className="text-sm font-medium">Installation Milestones</h4>
          <div className="space-y-3">
            {milestones.map((milestone, index) => (
              <div key={milestone.id} className="space-y-2">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    <div className={`h-8 w-8 rounded-full flex items-center justify-center ${getStatusColor(milestone.status)}`}>
                      {milestone.status === 'completed' ? (
                        <CheckCircle2 className="h-5 w-5 text-white" />
                      ) : (
                        <span className="text-white text-sm font-medium">{index + 1}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex-1 space-y-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{milestone.milestone_name}</p>
                        <p className="text-sm text-muted-foreground">{milestone.description}</p>
                      </div>
                      <Badge variant={getStatusVariant(milestone.status)} className="ml-2">
                        {MILESTONE_STATUS_LABELS[milestone.status as keyof typeof MILESTONE_STATUS_LABELS]}
                      </Badge>
                    </div>

                    {milestone.completed_date && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Completed: {new Date(milestone.completed_date).toLocaleDateString()}
                      </p>
                    )}

                    {milestone.notes && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <FileText className="h-3 w-3" />
                        {milestone.notes}
                      </p>
                    )}

                    {milestone.status === 'pending' && schedule.status === 'in_progress' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCompleteMilestone(milestone.id)}
                        disabled={updating === milestone.id}
                        className="mt-2"
                      >
                        {updating === milestone.id ? (
                          <>
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Completing...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Mark Complete
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
                
                {index < milestones.length - 1 && (
                  <div className="ml-4 h-6 w-0.5 bg-gray-200" />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        {schedule.status === 'scheduled' && (
          <div className="pt-4">
            <Button
              onClick={handleStartInstallation}
              disabled={updating === 'start'}
              className="w-full"
            >
              {updating === 'start' ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Starting...
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Start Installation
                </>
              )}
            </Button>
          </div>
        )}

        {schedule.notes && (
          <>
            <Separator />
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Notes</h4>
              <p className="text-sm text-muted-foreground">{schedule.notes}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
