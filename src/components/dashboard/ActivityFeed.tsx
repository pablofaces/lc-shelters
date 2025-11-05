import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { 
  Activity, 
  FileText, 
  Upload, 
  CheckCircle2, 
  XCircle,
  UserCheck,
  MapPin,
  ChevronRight
} from "lucide-react"
import { cn } from "@/lib/utils"

interface ActivityItem {
  id: string
  type: 'status_change' | 'document_upload' | 'comment' | 'approval' | 'rejection' | 'survey'
  title: string
  description: string
  timestamp: string
  projectId: string
  projectName: string
  userName?: string
}

interface ActivityFeedProps {
  activities: ActivityItem[]
  isLoading?: boolean
}

export function ActivityFeed({ activities, isLoading }: ActivityFeedProps) {
  const navigate = useNavigate()

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'status_change':
        return <Activity className="h-4 w-4" />
      case 'document_upload':
        return <Upload className="h-4 w-4" />
      case 'approval':
        return <CheckCircle2 className="h-4 w-4" />
      case 'rejection':
        return <XCircle className="h-4 w-4" />
      case 'survey':
        return <MapPin className="h-4 w-4" />
      case 'comment':
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'status_change':
        return 'bg-blue-500'
      case 'document_upload':
        return 'bg-purple-500'
      case 'approval':
        return 'bg-green-500'
      case 'rejection':
        return 'bg-red-500'
      case 'survey':
        return 'bg-orange-500'
      case 'comment':
      default:
        return 'bg-gray-500'
    }
  }

  const getRelativeTime = (timestamp: string) => {
    const now = new Date()
    const then = new Date(timestamp)
    const diffMs = now.getTime() - then.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return then.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse text-muted-foreground">Loading activity...</div>
        </CardContent>
      </Card>
    )
  }

  if (activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No recent activity</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  // Show top 10 activities
  const displayActivities = activities.slice(0, 10)

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="p-6 border-b border-gray-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500 flex items-center justify-center shadow-sm">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900">Recent Activity</h3>
        </div>
      </div>
      <div className="p-6">
        <div className="space-y-2">
          {displayActivities.map((activity) => (
            <button
              key={activity.id}
              onClick={() => navigate(`/app/projects/${activity.projectId}`)}
              className={cn(
                "group w-full flex items-start gap-3 p-3 rounded-xl transition-all text-left",
                "hover:shadow-sm hover:bg-gray-50 cursor-pointer duration-200"
              )}
            >
              {/* Icon */}
              <div className={cn(
                "w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-sm",
                "group-hover:scale-110 transition-transform duration-200",
                getActivityColor(activity.type)
              )}>
                {getActivityIcon(activity.type)}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 text-sm line-clamp-1 mb-0.5">
                  {activity.title}
                </p>
                <p className="text-xs text-gray-600 line-clamp-1">
                  {activity.projectName}
                  {activity.userName && <span className="text-gray-500"> • by {activity.userName}</span>}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {getRelativeTime(activity.timestamp)}
                </p>
              </div>

              {/* Arrow */}
              <ChevronRight className="h-4 w-4 text-gray-400 group-hover:text-gray-600 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
            </button>
          ))}
        </div>

        {/* View All Button */}
        {activities.length > 10 && (
          <button
            onClick={() => navigate('/app/projects')}
            className="w-full mt-4 px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium text-sm transition-colors"
          >
            View All Activity →
          </button>
        )}
      </div>
    </div>
  )
}
