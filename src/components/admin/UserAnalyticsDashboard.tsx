import * as React from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Users, UserCheck, UserX, Clock, TrendingUp, Activity } from "lucide-react"
import { BulkImportUser } from "@/hooks/useBulkImportUsers"

interface UserAnalyticsDashboardProps {
  users: BulkImportUser[]
  viewAllTenants: boolean
}

export function UserAnalyticsDashboard({ users, viewAllTenants }: UserAnalyticsDashboardProps) {
  // Calculate statistics
  const totalUsers = users.length
  const activeUsers = users.filter(u => u.active).length
  const inactiveUsers = users.filter(u => !u.active).length
  const pendingInvites = users.filter(u => u.invitationStatus === 'pending' || u.invitationStatus === 'invited').length
  const acceptedInvites = users.filter(u => u.invitationStatus === 'accepted').length
  
  // Calculate users by tenant (if viewing all tenants)
  const usersByTenant = viewAllTenants 
    ? users.reduce((acc, user) => {
        const tenant = user.councilName
        acc[tenant] = (acc[tenant] || 0) + 1
        return acc
      }, {} as Record<string, number>)
    : {}
  
  // Calculate users by role (exclude system roles like Owner, Admin)
  const systemRoles = ['Owner', 'Admin', 'User']
  const usersByRole = users.reduce((acc, user) => {
    const role = user.role || 'User'
    // Only count tenant-specific roles (Mayor, Executive_Secretary, etc.)
    if (!systemRoles.includes(role)) {
      acc[role] = (acc[role] || 0) + 1
    }
    return acc
  }, {} as Record<string, number>)
  
  // Calculate recent registrations (last 30 days)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  const recentRegistrations = users.filter(u => {
    const registrationDate = u.registrationCompletedAt ? new Date(u.registrationCompletedAt) : null
    return registrationDate && registrationDate > thirtyDaysAgo
  }).length
  
  // Calculate acceptance rate
  const totalInvites = users.filter(u => u.invitationSentAt).length
  const acceptanceRate = totalInvites > 0 ? Math.round((acceptedInvites / totalInvites) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {viewAllTenants ? 'Across all tenants' : 'In current tenant'}
            </p>
          </CardContent>
        </Card>

        {/* Active Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <UserCheck className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{activeUsers}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0}% of total
            </p>
          </CardContent>
        </Card>

        {/* Inactive Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inactive Users</CardTitle>
            <UserX className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{inactiveUsers}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {totalUsers > 0 ? Math.round((inactiveUsers / totalUsers) * 100) : 0}% of total
            </p>
          </CardContent>
        </Card>

        {/* Pending Invites */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Invites</CardTitle>
            <Clock className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{pendingInvites}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Awaiting acceptance
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Recent Registrations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Recent Registrations</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{recentRegistrations}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Last 30 days
            </p>
          </CardContent>
        </Card>

        {/* Acceptance Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Acceptance Rate</CardTitle>
            <Activity className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{acceptanceRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">
              {acceptedInvites} of {totalInvites} invites
            </p>
          </CardContent>
        </Card>

        {/* Total Invites */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Invites Sent</CardTitle>
            <Users className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-indigo-600">{totalInvites}</div>
            <p className="text-xs text-muted-foreground mt-1">
              All time
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Users by Role */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Users by Role</CardTitle>
            <CardDescription>Distribution across roles</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(usersByRole)
                .sort(([, a], [, b]) => b - a)
                .map(([role, count]) => {
                  const isSingleRole = role === 'Mayor' || role === 'Executive_Secretary'
                  const hasMultiple = isSingleRole && count > 1
                  
                  return (
                    <div key={role} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {role.replace(/_/g, ' ')}
                        </Badge>
                        {isSingleRole && (
                          <span className="text-xs text-muted-foreground">(max 1)</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-medium ${hasMultiple ? 'text-red-600' : ''}`}>
                          {count}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          ({totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                  )
                })}
              {Object.keys(usersByRole).length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No users found
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Users by Tenant (if viewing all) */}
        {viewAllTenants && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Users by Tenant</CardTitle>
              <CardDescription>Distribution across councils</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Object.entries(usersByTenant)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 10)
                  .map(([tenant, count]) => (
                    <div key={tenant} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm truncate max-w-[200px]">{tenant}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{count}</span>
                        <span className="text-xs text-muted-foreground">
                          ({totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                  ))}
                {Object.keys(usersByTenant).length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    No tenants found
                  </p>
                )}
                {Object.keys(usersByTenant).length > 10 && (
                  <p className="text-xs text-muted-foreground text-center pt-2">
                    Showing top 10 of {Object.keys(usersByTenant).length} tenants
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Invitation Status Breakdown (if not viewing all tenants) */}
        {!viewAllTenants && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Invitation Status</CardTitle>
              <CardDescription>Current invitation states</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-green-50 text-green-700">
                    Accepted
                  </Badge>
                  <span className="text-sm font-medium">{acceptedInvites}</span>
                </div>
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-yellow-50 text-yellow-700">
                    Pending
                  </Badge>
                  <span className="text-sm font-medium">{pendingInvites}</span>
                </div>
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="bg-gray-50 text-gray-700">
                    Not Invited
                  </Badge>
                  <span className="text-sm font-medium">
                    {users.filter(u => !u.invitationSentAt).length}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
