import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Clock, User, FileText, RefreshCw, Upload } from "lucide-react"
import { formatDistance } from "date-fns"

interface ActivityTimelineProps {
  activities: Array<{
    id: string
    action: string
    entity_type: string
    created_at: string
    user_id?: string
    changes?: any
  }>
}

export function ActivityTimeline({ activities }: ActivityTimelineProps) {
  const getActionIcon = (action: string, entityType: string) => {
    if (entityType === "document") return <Upload className="h-4 w-4" />
    if (action === "updated") return <RefreshCw className="h-4 w-4" />
    return <FileText className="h-4 w-4" />
  }

  const getActionLabel = (action: string, entityType: string, changes?: any) => {
    if (entityType === "document" && action === "created") {
      return "uploaded a document"
    }
    if (entityType === "project" && action === "updated" && changes?.status) {
      return `changed status from ${changes.status.from?.replace(/_/g, " ") || "N/A"} to ${changes.status.to?.replace(/_/g, " ")}`
    }
    if (action === "created") return `created ${entityType}`
    if (action === "updated") return `updated ${entityType}`
    if (action === "deleted") return `deleted ${entityType}`
    return `${action} ${entityType}`
  }

  if (!activities || activities.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground text-center">No activity yet</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Activity Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={activity.id} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="rounded-full bg-muted p-2">
                  {getActionIcon(activity.action, activity.entity_type)}
                </div>
                {index < activities.length - 1 && (
                  <div className="w-px flex-1 bg-border mt-2" />
                )}
              </div>
              <div className="flex-1 pb-4">
                <p className="text-sm">
                  <span className="font-medium">User</span>{" "}
                  {getActionLabel(activity.action, activity.entity_type, activity.changes)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatDistance(new Date(activity.created_at), new Date(), { addSuffix: true })}
                </p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
