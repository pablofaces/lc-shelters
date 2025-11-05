import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Activity, 
  LogIn, 
  MousePointer, 
  TrendingUp,
  Clock,
  Monitor,
  Globe
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { formatDistanceToNow } from "date-fns"

interface UserActivityMonitorProps {
  userId: string
  tenantId: string
}

interface LoginHistory {
  id: string
  login_at: string
  ip_address?: string
  device_type?: string
  browser?: string
  os?: string
  location?: string
}

interface ActivityLog {
  id: string
  action_type: string
  action_category?: string
  entity_type?: string
  description?: string
  created_at: string
}

interface ActivitySummary {
  total_logins: number
  total_actions: number
  features_used: number
  last_login?: string
  most_used_feature?: string
}

export function UserActivityMonitor({ userId, tenantId }: UserActivityMonitorProps) {
  const [loginHistory, setLoginHistory] = useState<LoginHistory[]>([])
  const [activityLog, setActivityLog] = useState<ActivityLog[]>([])
  const [summary, setSummary] = useState<ActivitySummary | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadActivityData()
  }, [userId])

  const loadActivityData = async () => {
    try {
      // Load login history (last 30 days)
      const { data: logins } = await supabase
        .from('user_login_history')
        .select('*')
        .eq('user_id', userId)
        .gte('login_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('login_at', { ascending: false })
        .limit(20)

      if (logins) setLoginHistory(logins)

      // Load activity log (last 30 days)
      const { data: activities } = await supabase
        .from('user_activity_log')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at', { ascending: false })
        .limit(50)

      if (activities) setActivityLog(activities)

      // Load summary
      const { data: summaryData } = await supabase.rpc('get_user_activity_summary', {
        p_user_id: userId,
        p_days: 30
      })

      if (summaryData) setSummary(summaryData)
    } catch (error) {
      console.error('Error loading activity data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Logins</CardTitle>
              <LogIn className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.total_logins}</div>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Actions</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.total_actions}</div>
              <p className="text-xs text-muted-foreground">Last 30 days</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Features Used</CardTitle>
              <MousePointer className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.features_used}</div>
              <p className="text-xs text-muted-foreground">Unique features</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Last Login</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-sm font-bold">
                {summary.last_login 
                  ? formatDistanceToNow(new Date(summary.last_login), { addSuffix: true })
                  : 'Never'}
              </div>
              <p className="text-xs text-muted-foreground">
                {summary.most_used_feature || 'No data'}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Activity Tabs */}
      <Tabs defaultValue="logins" className="space-y-4">
        <TabsList>
          <TabsTrigger value="logins">
            Login History ({loginHistory.length})
          </TabsTrigger>
          <TabsTrigger value="actions">
            Activity Log ({activityLog.length})
          </TabsTrigger>
        </TabsList>

        {/* Login History Tab */}
        <TabsContent value="logins">
          <Card>
            <CardHeader>
              <CardTitle>Login History</CardTitle>
              <CardDescription>Recent login sessions (last 30 days)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {loginHistory.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No login history available
                  </p>
                ) : (
                  loginHistory.map((login) => (
                    <div
                      key={login.id}
                      className="flex items-start justify-between border-b pb-4 last:border-0"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          <Monitor className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              {formatDistanceToNow(new Date(login.login_at), { addSuffix: true })}
                            </span>
                            <Badge variant="outline" className="text-xs">
                              {login.device_type || 'Unknown'}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground space-y-1">
                            {login.browser && <div>Browser: {login.browser}</div>}
                            {login.os && <div>OS: {login.os}</div>}
                            {login.ip_address && (
                              <div className="flex items-center gap-1">
                                <Globe className="h-3 w-3" />
                                {login.ip_address}
                                {login.location && ` • ${login.location}`}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(login.login_at).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Log Tab */}
        <TabsContent value="actions">
          <Card>
            <CardHeader>
              <CardTitle>Activity Log</CardTitle>
              <CardDescription>Recent actions and events (last 30 days)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {activityLog.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No activity log available
                  </p>
                ) : (
                  activityLog.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex items-start justify-between border-b pb-3 last:border-0"
                    >
                      <div className="flex items-start gap-3">
                        <div className="mt-1">
                          <Activity className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {activity.action_type}
                            </Badge>
                            {activity.entity_type && (
                              <span className="text-xs text-muted-foreground">
                                {activity.entity_type}
                              </span>
                            )}
                          </div>
                          {activity.description && (
                            <p className="text-sm">{activity.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
