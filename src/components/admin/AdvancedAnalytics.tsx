import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { 
  Download, 
  TrendingUp, 
  Calendar,
  BarChart3,
  FileText,
  Users,
  Activity
} from "lucide-react"
import { BulkImportUser } from "@/hooks/useBulkImportUsers"

interface AdvancedAnalyticsProps {
  users: BulkImportUser[]
  tenantId: string
}

export function AdvancedAnalytics({ users, tenantId }: AdvancedAnalyticsProps) {
  const { toast } = useToast()

  // Calculate engagement metrics
  const calculateEngagement = () => {
    const totalUsers = users.length
    const activeUsers = users.filter(u => u.active).length
    const registeredUsers = users.filter(u => u.registrationCompletedAt).length
    
    return {
      totalUsers,
      activeUsers,
      registeredUsers,
      engagementRate: totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0,
      registrationRate: totalUsers > 0 ? Math.round((registeredUsers / totalUsers) * 100) : 0
    }
  }

  // Calculate growth trends
  const calculateGrowth = () => {
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)

    const last30Days = users.filter(u => {
      const date = u.registrationCompletedAt ? new Date(u.registrationCompletedAt) : null
      return date && date > thirtyDaysAgo
    }).length

    const previous30Days = users.filter(u => {
      const date = u.registrationCompletedAt ? new Date(u.registrationCompletedAt) : null
      return date && date > sixtyDaysAgo && date <= thirtyDaysAgo
    }).length

    const growth = previous30Days > 0 
      ? Math.round(((last30Days - previous30Days) / previous30Days) * 100)
      : 100

    return {
      last30Days,
      previous30Days,
      growthRate: growth
    }
  }

  // Export to CSV
  const exportToCSV = () => {
    const headers = [
      'Email',
      'First Name',
      'Last Name',
      'Role',
      'Council',
      'Status',
      'Invitation Status',
      'Registration Date'
    ]

    const rows = users.map(user => [
      user.email,
      user.firstName || '',
      user.lastName || '',
      user.role,
      user.councilName,
      user.active ? 'Active' : 'Inactive',
      user.invitationStatus,
      user.registrationCompletedAt || ''
    ])

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `user-analytics-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)

    toast({
      title: "Export complete",
      description: "User analytics exported to CSV"
    })
  }

  // Export engagement report
  const exportEngagementReport = () => {
    const engagement = calculateEngagement()
    const growth = calculateGrowth()

    const report = `
USER ENGAGEMENT REPORT
Generated: ${new Date().toLocaleString()}

OVERVIEW
========
Total Users: ${engagement.totalUsers}
Active Users: ${engagement.activeUsers}
Registered Users: ${engagement.registeredUsers}
Engagement Rate: ${engagement.engagementRate}%
Registration Rate: ${engagement.registrationRate}%

GROWTH METRICS
==============
Last 30 Days: ${growth.last30Days} new users
Previous 30 Days: ${growth.previous30Days} new users
Growth Rate: ${growth.growthRate}%

USER BREAKDOWN BY ROLE
=====================
${Object.entries(
  users.reduce((acc, u) => {
    acc[u.role] = (acc[u.role] || 0) + 1
    return acc
  }, {} as Record<string, number>)
).map(([role, count]) => `${role}: ${count}`).join('\n')}
    `.trim()

    const blob = new Blob([report], { type: 'text/plain' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `engagement-report-${new Date().toISOString().split('T')[0]}.txt`
    a.click()
    window.URL.revokeObjectURL(url)

    toast({
      title: "Report generated",
      description: "Engagement report downloaded"
    })
  }

  const engagement = calculateEngagement()
  const growth = calculateGrowth()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Advanced Analytics</h2>
          <p className="text-muted-foreground">
            Detailed insights and export capabilities
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToCSV} className="gap-2">
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button onClick={exportEngagementReport} className="gap-2">
            <FileText className="h-4 w-4" />
            Generate Report
          </Button>
        </div>
      </div>

      <Tabs defaultValue="engagement" className="space-y-4">
        <TabsList>
          <TabsTrigger value="engagement">Engagement</TabsTrigger>
          <TabsTrigger value="growth">Growth</TabsTrigger>
          <TabsTrigger value="exports">Exports</TabsTrigger>
        </TabsList>

        {/* Engagement Tab */}
        <TabsContent value="engagement" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Engagement Rate</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{engagement.engagementRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {engagement.activeUsers} of {engagement.totalUsers} users active
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Registration Rate</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{engagement.registrationRate}%</div>
                <p className="text-xs text-muted-foreground">
                  {engagement.registeredUsers} completed registration
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{engagement.totalUsers}</div>
                <p className="text-xs text-muted-foreground">
                  Across all roles
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Growth Tab */}
        <TabsContent value="growth" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Growth Trends</CardTitle>
              <CardDescription>User growth over time</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="text-sm font-medium">Last 30 Days</p>
                  <p className="text-2xl font-bold">{growth.last30Days}</p>
                  <p className="text-xs text-muted-foreground">new users</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="text-sm font-medium">Previous 30 Days</p>
                  <p className="text-2xl font-bold">{growth.previous30Days}</p>
                  <p className="text-xs text-muted-foreground">new users</p>
                </div>
                <Calendar className="h-8 w-8 text-muted-foreground" />
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg bg-muted">
                <div>
                  <p className="text-sm font-medium">Growth Rate</p>
                  <p className="text-2xl font-bold">{growth.growthRate}%</p>
                  <p className="text-xs text-muted-foreground">
                    {growth.growthRate > 0 ? 'increase' : 'decrease'}
                  </p>
                </div>
                <Badge variant={growth.growthRate > 0 ? "default" : "outline"}>
                  {growth.growthRate > 0 ? '📈 Growing' : '📉 Declining'}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Exports Tab */}
        <TabsContent value="exports" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Export Options</CardTitle>
              <CardDescription>Download data in various formats</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">User Data (CSV)</p>
                  <p className="text-sm text-muted-foreground">
                    Complete user list with all fields
                  </p>
                </div>
                <Button variant="outline" onClick={exportToCSV}>
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">Engagement Report (TXT)</p>
                  <p className="text-sm text-muted-foreground">
                    Summary of engagement metrics
                  </p>
                </div>
                <Button variant="outline" onClick={exportEngagementReport}>
                  <Download className="h-4 w-4 mr-2" />
                  Generate
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
