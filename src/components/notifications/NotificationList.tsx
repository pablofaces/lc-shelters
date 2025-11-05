import * as React from "react"
import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { 
  CheckCheck, 
  Archive, 
  ExternalLink,
  Loader2,
  Bell,
  AlertCircle
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { Notification, NOTIFICATION_PRIORITY_COLORS, NOTIFICATION_PRIORITY_ICONS } from "@/domain/entities/notification"
import { formatDistanceToNow } from "date-fns"

interface NotificationListProps {
  onMarkAllRead: () => void
  onNotificationRead: () => void
  onClose: () => void
}

export function NotificationList({
  onMarkAllRead,
  onNotificationRead,
  onClose
}: NotificationListProps) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const navigate = useNavigate()

  useEffect(() => {
    loadNotifications()
  }, [filter])

  const loadNotifications = async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase.rpc('get_user_notifications', {
        p_limit: 20,
        p_offset: 0,
        p_unread_only: filter === 'unread'
      })

      if (error) throw error

      setNotifications(data || [])
    } catch (error) {
      console.error('Error loading notifications:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await supabase.rpc('mark_notification_read', {
        p_notification_id: notificationId
      })
      
      // Update local state
      setNotifications(prev =>
        prev.map(n =>
          n.id === notificationId
            ? { ...n, is_read: true, read_at: new Date().toISOString() }
            : n
        )
      )
      
      onNotificationRead()
    } catch (error) {
      console.error('Error marking as read:', error)
    }
  }

  const handleArchive = async (notificationId: string) => {
    try {
      await supabase.rpc('archive_notification', {
        p_notification_id: notificationId
      })
      
      // Remove from local state
      setNotifications(prev => prev.filter(n => n.id !== notificationId))
      onNotificationRead()
    } catch (error) {
      console.error('Error archiving notification:', error)
    }
  }

  const handleNotificationClick = async (notification: Notification) => {
    // Mark as read if unread
    if (!notification.is_read) {
      await handleMarkAsRead(notification.id)
    }

    // Navigate if action URL exists
    if (notification.action_url) {
      navigate(notification.action_url)
      onClose()
    } else if (notification.project_id) {
      navigate(`/app/projects/${notification.project_id}`)
      onClose()
    }
  }

  const getTimeAgo = (dateString: string) => {
    try {
      return formatDistanceToNow(new Date(dateString), { addSuffix: true })
    } catch {
      return 'recently'
    }
  }

  return (
    <div className="flex flex-col h-[500px]">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onMarkAllRead}
            className="text-xs"
          >
            <CheckCheck className="h-3 w-3 mr-1" />
            Mark all read
          </Button>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2">
          <Button
            variant={filter === 'all' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setFilter('all')}
            className="flex-1"
          >
            All
          </Button>
          <Button
            variant={filter === 'unread' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setFilter('unread')}
            className="flex-1"
          >
            Unread
          </Button>
        </div>
      </div>

      {/* Notification list */}
      <ScrollArea className="flex-1">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center px-4">
            <Bell className="h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground">
              {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            </p>
          </div>
        ) : (
          <div className="divide-y">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-4 hover:bg-accent cursor-pointer transition-colors ${
                  !notification.is_read ? 'bg-blue-50/50' : ''
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div className="flex items-start gap-3">
                  {/* Priority icon */}
                  <div className="flex-shrink-0 mt-1">
                    <span className="text-xl">
                      {NOTIFICATION_PRIORITY_ICONS[notification.priority]}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="font-medium text-sm leading-tight">
                        {notification.title}
                      </h4>
                      {!notification.is_read && (
                        <div className="h-2 w-2 rounded-full bg-blue-600 flex-shrink-0 mt-1" />
                      )}
                    </div>

                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {notification.message}
                    </p>

                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Priority badge */}
                      <Badge
                        variant="outline"
                        className={`text-xs ${NOTIFICATION_PRIORITY_COLORS[notification.priority]}`}
                      >
                        {notification.priority}
                      </Badge>

                      {/* Time ago */}
                      <span className="text-xs text-muted-foreground">
                        {getTimeAgo(notification.created_at)}
                      </span>

                      {/* Actionable badge */}
                      {notification.is_actionable && (
                        <Badge variant="secondary" className="text-xs">
                          Action Required
                        </Badge>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1 flex-shrink-0">
                    {!notification.is_read && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation()
                          handleMarkAsRead(notification.id)
                        }}
                        title="Mark as read"
                      >
                        <CheckCheck className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleArchive(notification.id)
                      }}
                      title="Archive"
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Action button for actionable notifications */}
                {notification.is_actionable && notification.action_url && (
                  <div className="mt-3 pt-3 border-t">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleNotificationClick(notification)
                      }}
                    >
                      <ExternalLink className="h-3 w-3 mr-2" />
                      {notification.action_type === 'approve' ? 'Review & Approve' :
                       notification.action_type === 'review' ? 'Review' :
                       notification.action_type === 'create_task' ? 'Create Task' :
                       'View Details'}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Footer */}
      {notifications.length > 0 && (
        <>
          <Separator />
          <div className="p-3 text-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                navigate('/app/notifications')
                onClose()
              }}
              className="text-xs"
            >
              View all notifications
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
