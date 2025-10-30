import * as React from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  FileText, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Mail, 
  Eye, 
  Upload, 
  MessageSquare,
  User,
  Building2,
  ChevronDown,
  ChevronRight
} from "lucide-react"
import { format } from "date-fns"

// Activity milestone groupings
export const MILESTONES = {
  ELIGIBILITY: {
    title: "Eligibility Review",
    icon: FileText,
    color: "bg-blue-500",
    actions: ['created', 'updated', 'eligibility_submitted']
  },
  SURVEY: {
    title: "Site Survey",
    icon: Eye,
    color: "bg-purple-500",
    actions: ['invited', 'accessed', 'submitted', 'extension_requested', 'extension_approved', 'extension_denied']
  },
  POSITIONING: {
    title: "Positioning & Design",
    icon: FileText,
    color: "bg-green-500",
    actions: ['positioning_submitted', 'positioning_approved', 'positioning_rejected']
  },
  PLANNING: {
    title: "Planning Application",
    icon: Building2,
    color: "bg-orange-500",
    actions: ['architect_invited', 'pa_submitted', 'pa_approved', 'pa_rejected']
  },
  INSTALLATION: {
    title: "Installation",
    icon: CheckCircle2,
    color: "bg-teal-500",
    actions: ['install_scheduled', 'installed', 'complete']
  },
  DOCUMENTS: {
    title: "Documents",
    icon: Upload,
    color: "bg-indigo-500",
    actions: ['uploaded', 'deleted', 'updated']
  },
  COMMENTS: {
    title: "Comments & Tasks",
    icon: MessageSquare,
    color: "bg-pink-500",
    actions: ['commented', 'task_created', 'task_completed']
  },
  STATUS: {
    title: "Status Changes",
    icon: Clock,
    color: "bg-gray-500",
    actions: ['status_transition', 'approved', 'rejected']
  }
}

interface Activity {
  id: string
  entity_type: string
  action: string
  user_id?: string
  tenant_id?: string
  created_at: string
  changes?: any
  user?: { email: string }
  tenant?: { name: string; type: string }
}

interface TimelineHierarchyProps {
  activities: Activity[]
}

function getMilestoneForActivity(activity: Activity): keyof typeof MILESTONES {
  if (activity.entity_type === 'document') return 'DOCUMENTS'
  if (activity.entity_type === 'comment') return 'COMMENTS'
  if (activity.entity_type === 'surveyor_invitation') return 'SURVEY'
  if (activity.entity_type === 'architect_invitation') return 'PLANNING'
  if (activity.entity_type === 'positioning_package') return 'POSITIONING'
  if (activity.entity_type === 'planning_application') return 'PLANNING'
  
  if (activity.action === 'status_transition' || activity.action === 'approved' || activity.action === 'rejected') {
    return 'STATUS'
  }
  
  const status = activity.changes?.new_status || activity.changes?.status_to
  if (status) {
    if (status.includes('ELIGIBILITY')) return 'ELIGIBILITY'
    if (status.includes('SURVEY')) return 'SURVEY'
    if (status.includes('POSITIONING')) return 'POSITIONING'
    if (status.includes('PLANNING') || status.includes('PA_') || status.includes('ARCHITECT')) return 'PLANNING'
    if (status.includes('INSTALL') || status.includes('COMPLETE')) return 'INSTALLATION'
  }
  
  return 'STATUS'
}

function getActionIcon(action: string) {
  const iconMap: Record<string, any> = {
    invited: Mail,
    accessed: Eye,
    submitted: Upload,
    approved: CheckCircle2,
    rejected: XCircle,
    uploaded: Upload,
    deleted: XCircle,
    updated: FileText,
    extension_requested: Clock,
    extension_approved: CheckCircle2,
    extension_denied: XCircle,
    status_transition: Clock,
    commented: MessageSquare,
  }
  return iconMap[action] || FileText
}

function getActionLabel(activity: Activity): string {
  const { action, entity_type, changes } = activity
  
  if (entity_type === 'surveyor_invitation') {
    if (action === 'invited') return `Surveyor invited: ${changes?.surveyor_email}`
    if (action === 'accessed') return 'Surveyor accessed survey link'
    if (action === 'submitted') return 'Survey submitted'
    if (action === 'extension_requested') return `Extension requested: ${changes?.reason}`
    if (action === 'extension_approved') return `Extension approved (+${changes?.days_extended} days)`
    if (action === 'extension_denied') return 'Extension denied'
  }
  
  if (entity_type === 'document') {
    if (action === 'uploaded') return `Document uploaded: ${changes?.file_name}`
    if (action === 'deleted') return `Document deleted: ${changes?.file_name}`
    if (action === 'updated') return `Document updated: ${changes?.file_name}`
  }
  
  if (action === 'status_transition') {
    const newStatus = changes?.new_status || changes?.status_to
    return `Status changed to ${newStatus?.replace(/_/g, ' ')}`
  }
  
  if (action === 'approved') {
    return `Application approved by ${activity.tenant?.name || 'Mayor'}`
  }
  
  if (action === 'rejected') {
    return `Application rejected`
  }
  
  if (entity_type === 'comment') {
    return changes?.is_task ? 'Task created' : 'Comment added'
  }
  
  return `${action.replace(/_/g, ' ')}`
}

function MilestoneGroup({ 
  milestone, 
  activities, 
  isExpanded, 
  onToggle 
}: { 
  milestone: keyof typeof MILESTONES
  activities: Activity[]
  isExpanded: boolean
  onToggle: () => void
}) {
  const config = MILESTONES[milestone]
  const Icon = config.icon
  const latestActivity = activities[0]
  
  return (
    <Card className="mb-4">
      <button
        onClick={onToggle}
        className="w-full p-4 flex items-center justify-between hover:bg-muted/50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={`${config.color} p-2 rounded-lg`}>
            <Icon className="h-5 w-5 text-white" />
          </div>
          <div className="text-left">
            <h3 className="font-semibold">{config.title}</h3>
            <p className="text-sm text-muted-foreground">
              {activities.length} {activities.length === 1 ? 'activity' : 'activities'}
              {latestActivity && ` • Latest: ${format(new Date(latestActivity.created_at), 'MMM d, h:mm a')}`}
            </p>
          </div>
        </div>
        {isExpanded ? (
          <ChevronDown className="h-5 w-5 text-muted-foreground" />
        ) : (
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        )}
      </button>

      {isExpanded && (
        <div className="border-t">
          {activities.map((activity, index) => {
            const ActionIcon = getActionIcon(activity.action)
            return (
              <div
                key={activity.id}
                className={`p-4 flex gap-3 ${
                  index !== activities.length - 1 ? 'border-b' : ''
                }`}
              >
                <div className="flex-shrink-0 mt-1">
                  <div className="p-2 bg-muted rounded-lg">
                    <ActionIcon className="h-4 w-4 text-muted-foreground" />
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">
                    {getActionLabel(activity)}
                  </p>
                  
                  <div className="flex flex-wrap gap-2 mt-2">
                    {activity.user?.email && (
                      <Badge variant="outline" className="text-xs">
                        <User className="h-3 w-3 mr-1" />
                        {activity.user.email}
                      </Badge>
                    )}
                    {activity.tenant?.name && (
                      <Badge variant="outline" className="text-xs">
                        <Building2 className="h-3 w-3 mr-1" />
                        {activity.tenant.name}
                      </Badge>
                    )}
                    <Badge variant="outline" className="text-xs">
                      {format(new Date(activity.created_at), 'MMM d, yyyy h:mm a')}
                    </Badge>
                  </div>
                  
                  {activity.changes?.notes && (
                    <p className="text-sm text-muted-foreground mt-2 italic">
                      "{activity.changes.notes}"
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </Card>
  )
}

export function TimelineHierarchy({ activities }: TimelineHierarchyProps) {
  const [expandedMilestones, setExpandedMilestones] = React.useState<Set<string>>(
    new Set(Object.keys(MILESTONES))
  )

  const groupedActivities = React.useMemo(() => {
    const groups: Record<string, Activity[]> = {}
    
    activities.forEach(activity => {
      const milestone = getMilestoneForActivity(activity)
      if (!groups[milestone]) {
        groups[milestone] = []
      }
      groups[milestone].push(activity)
    })
    
    return groups
  }, [activities])

  const toggleMilestone = (milestone: string) => {
    setExpandedMilestones(prev => {
      const next = new Set(prev)
      if (next.has(milestone)) {
        next.delete(milestone)
      } else {
        next.add(milestone)
      }
      return next
    })
  }

  const toggleAll = () => {
    if (expandedMilestones.size === Object.keys(MILESTONES).length) {
      setExpandedMilestones(new Set())
    } else {
      setExpandedMilestones(new Set(Object.keys(MILESTONES)))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold">Project Timeline</h2>
        <button
          onClick={toggleAll}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          {expandedMilestones.size === Object.keys(MILESTONES).length ? 'Collapse All' : 'Expand All'}
        </button>
      </div>

      {Object.entries(MILESTONES).map(([key, _]) => {
        const milestoneActivities = groupedActivities[key]
        if (!milestoneActivities || milestoneActivities.length === 0) return null
        
        return (
          <MilestoneGroup
            key={key}
            milestone={key as keyof typeof MILESTONES}
            activities={milestoneActivities}
            isExpanded={expandedMilestones.has(key)}
            onToggle={() => toggleMilestone(key)}
          />
        )
      })}

      {Object.keys(groupedActivities).length === 0 && (
        <Card className="p-8 text-center text-muted-foreground">
          <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No activity yet</p>
        </Card>
      )}
    </div>
  )
}