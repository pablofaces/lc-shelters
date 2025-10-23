import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Bell, Clock, AlertTriangle } from "lucide-react"
import { formatDistance } from "date-fns"

interface ProjectRemindersProps {
  project: {
    id: string
    status: string
    created_at: string
    updated_at?: string
  }
}

export function ProjectReminders({ project }: ProjectRemindersProps) {
  const daysSinceUpdate = Math.floor(
    (Date.now() - new Date(project.updated_at || project.created_at).getTime()) / (1000 * 60 * 60 * 24)
  )

  const isStale = daysSinceUpdate > 7
  const needsAttention = daysSinceUpdate > 14

  const getUrgencyBadge = () => {
    if (needsAttention) {
      return (
        <Badge className="gap-1 bg-red-100 text-red-800">
          <AlertTriangle className="h-3 w-3" />
          Needs Attention
        </Badge>
      )
    }
    if (isStale) {
      return (
        <Badge className="gap-1 bg-gray-200 text-gray-800">
          <Clock className="h-3 w-3" />
          No Recent Updates
        </Badge>
      )
    }
    return null
  }

  const reminders = []

  if (needsAttention) {
    reminders.push({
      type: "urgent",
      message: `No updates in ${daysSinceUpdate} days - this project needs immediate attention`,
      icon: <AlertTriangle className="h-4 w-4 text-red-500" />,
    })
  } else if (isStale) {
    reminders.push({
      type: "warning",
      message: `Last updated ${formatDistance(new Date(project.updated_at || project.created_at), new Date(), { addSuffix: true })}`,
      icon: <Clock className="h-4 w-4 text-orange-500" />,
    })
  }

  if (project.status === "DRAFT") {
    reminders.push({
      type: "info",
      message: "Project is still in draft - remember to submit when ready",
      icon: <Bell className="h-4 w-4 text-blue-500" />,
    })
  }

  if (reminders.length === 0) {
    return null
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Reminders
          </CardTitle>
          {getUrgencyBadge()}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {reminders.map((reminder, index) => (
            <div key={index} className="flex gap-3 p-3 bg-muted/50 rounded-lg">
              <div className="mt-0.5">{reminder.icon}</div>
              <p className="text-sm flex-1">{reminder.message}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
