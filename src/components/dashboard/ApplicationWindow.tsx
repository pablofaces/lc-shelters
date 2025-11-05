import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Folder, MapPin, Calendar, User, MoreVertical } from "lucide-react"
import { cn } from "@/lib/utils"

interface Application {
  id: string
  busStopName: string
  busStopRef: string
  locality: string
  status: string
  createdAt: string
  updatedAt: string
  assignedTo?: string
}

interface ApplicationWindowProps {
  applications: Application[]
  isLoading?: boolean
  title?: string
}

export function ApplicationWindow({ applications, isLoading, title = "Recent Applications" }: ApplicationWindowProps) {
  const navigate = useNavigate()

  const getStatusColor = (status: string) => {
    const statusLower = status.toLowerCase()
    if (statusLower.includes('complete') || statusLower.includes('installed')) return 'bg-green-100 text-green-700'
    if (statusLower.includes('approved')) return 'bg-blue-100 text-blue-700'
    if (statusLower.includes('pending') || statusLower.includes('review')) return 'bg-orange-100 text-orange-700'
    if (statusLower.includes('rejected')) return 'bg-red-100 text-red-700'
    return 'bg-gray-100 text-gray-700'
  }

  const formatStatus = (status: string) => {
    return status.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())
  }

  const getTimeAgo = (date: string) => {
    const now = new Date()
    const then = new Date(date)
    const diffMs = now.getTime() - then.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    
    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays}d ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`
    return then.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
  }

  if (isLoading) {
    return (
      <div className="bg-white border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Folder className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          </div>
        </div>
        <div className="p-5">
          <div className="text-sm text-gray-500">Loading applications...</div>
        </div>
      </div>
    )
  }

  if (applications.length === 0) {
    return (
      <div className="bg-white border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <Folder className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          </div>
        </div>
        <div className="p-5">
          <div className="text-center py-8">
            <Folder className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-500">No applications yet</p>
            <button
              onClick={() => navigate('/app/projects/new')}
              className="mt-3 text-xs text-blue-600 hover:text-blue-700 font-medium"
            >
              Create your first application
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white border border-gray-200">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Folder className="h-4 w-4 text-gray-700" />
            <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
          </div>
          <span className="text-xs text-gray-500">{applications.length} items</span>
        </div>
      </div>

      {/* Application List */}
      <div className="divide-y divide-gray-100">
        {applications.slice(0, 6).map((app) => (
          <button
            key={app.id}
            onClick={() => navigate(`/app/projects/${app.id}`)}
            className="w-full px-5 py-4 hover:bg-gray-50 transition-colors text-left group"
          >
            <div className="flex items-start justify-between gap-3">
              {/* Content */}
              <div className="flex-1 min-w-0">
                {/* Title */}
                <p className="text-sm text-gray-900 font-medium line-clamp-1 group-hover:text-blue-600 transition-colors mb-1">
                  {app.busStopName}
                </p>

                {/* Location */}
                <div className="flex items-center gap-1.5 mb-2">
                  <MapPin className="h-3.5 w-3.5 text-gray-400" />
                  <span className="text-xs text-gray-600">
                    {app.busStopRef} • {app.locality}
                  </span>
                </div>

                {/* Meta Info */}
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{getTimeAgo(app.updatedAt)}</span>
                  </div>
                  {app.assignedTo && (
                    <div className="flex items-center gap-1">
                      <User className="h-3.5 w-3.5" />
                      <span>{app.assignedTo}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-start gap-2">
                <span className={cn(
                  "px-2 py-1 text-xs font-medium rounded",
                  getStatusColor(app.status)
                )}>
                  {formatStatus(app.status)}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    // Handle menu action
                  }}
                  className="p-1 hover:bg-gray-200 rounded transition-colors"
                >
                  <MoreVertical className="h-3.5 w-3.5 text-gray-400" />
                </button>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Footer */}
      {applications.length > 6 && (
        <div className="px-5 py-3 border-t border-gray-200 bg-gray-50">
          <button
            onClick={() => navigate('/app/projects')}
            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
          >
            View all {applications.length} applications →
          </button>
        </div>
      )}
    </div>
  )
}
