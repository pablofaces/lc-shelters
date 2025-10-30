// Traffic Priority Scoring System - TomTom Batch Import Dashboard
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: src/pages/app/TrafficImportDashboard.tsx

import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { useTenant } from "@/hooks/useTenant"
import {
  Play,
  Pause,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Database,
  MapPin,
  TrendingUp
} from "lucide-react"

interface JobStats {
  total: number;
  pending: number;
  processing: number;
  completed: number;
  failed: number;
}

interface ImportStatus {
  isRunning: boolean;
  currentBatch: number;
  totalBatches: number;
  jobsProcessed: number;
  jobsRemaining: number;
  estimatedTimeRemaining: string;
  lastUpdate: string;
}

export default function TrafficImportDashboard() {
  const { currentTenant } = useTenant()
  const { toast } = useToast()

  // State
  const [jobStats, setJobStats] = React.useState<JobStats | null>(null)
  const [importStatus, setImportStatus] = React.useState<ImportStatus | null>(null)
  const [isLoading, setIsLoading] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState("overview")

  // Check permissions
  if (currentTenant?.tenant_type !== 'Faces') {
    return (
      <PageLayout>
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-muted-foreground">This page is only accessible to Faces administrators.</p>
        </div>
      </PageLayout>
    )
  }

  // Load initial data
  React.useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setIsLoading(true)

      // Load job statistics
      const statsResponse = await fetch('/api/tomtom/job-stats', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (statsResponse.ok) {
        const stats = await statsResponse.json()
        setJobStats(stats)
      }

      // Load import status
      const statusResponse = await fetch('/api/tomtom/import-status', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (statusResponse.ok) {
        const status = await statusResponse.json()
        setImportStatus(status)
      }

    } catch (error) {
      console.error('Failed to load dashboard data:', error)
      toast({
        title: "Load Failed",
        description: "Failed to load dashboard data",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const startBulkImport = async () => {
    try {
      setIsLoading(true)

      const response = await fetch('/api/tomtom/start-bulk-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dateRange: {
            from: '2024-10-01',
            to: '2024-12-31'
          },
          batchSize: 5
        })
      })

      if (!response.ok) {
        throw new Error('Failed to start bulk import')
      }

      const result = await response.json()

      toast({
        title: "Import Started",
        description: `Bulk import started for ${result.totalSites} sites`,
      })

      // Reload data
      await loadDashboardData()

    } catch (error) {
      console.error('Failed to start bulk import:', error)
      toast({
        title: "Import Failed",
        description: error instanceof Error ? error.message : "Failed to start bulk import",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const processNextBatch = async () => {
    try {
      setIsLoading(true)

      const response = await fetch('/api/tomtom/process-batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          maxJobs: 5
        })
      })

      if (!response.ok) {
        throw new Error('Failed to process batch')
      }

      const result = await response.json()

      toast({
        title: "Batch Processed",
        description: `${result.results.successful} jobs completed successfully`,
      })

      // Reload data
      await loadDashboardData()

    } catch (error) {
      console.error('Failed to process batch:', error)
      toast({
        title: "Batch Failed",
        description: error instanceof Error ? error.message : "Failed to process batch",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const pollJobStatuses = async () => {
    try {
      setIsLoading(true)

      const response = await fetch('/api/tomtom/poll-statuses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          maxJobs: 10
        })
      })

      if (!response.ok) {
        throw new Error('Failed to poll statuses')
      }

      const result = await response.json()

      toast({
        title: "Status Updated",
        description: `${result.results.updated} jobs updated`,
      })

      // Reload data
      await loadDashboardData()

    } catch (error) {
      console.error('Failed to poll statuses:', error)
      toast({
        title: "Poll Failed",
        description: error instanceof Error ? error.message : "Failed to poll job statuses",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const parseCompletedResults = async () => {
    try {
      setIsLoading(true)

      const response = await fetch('/api/tomtom/parse-results', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          maxJobs: 5
        })
      })

      if (!response.ok) {
        throw new Error('Failed to parse results')
      }

      const result = await response.json()

      toast({
        title: "Results Parsed",
        description: `${result.results.successful} jobs parsed successfully`,
      })

      // Reload data
      await loadDashboardData()

    } catch (error) {
      console.error('Failed to parse results:', error)
      toast({
        title: "Parse Failed",
        description: error instanceof Error ? error.message : "Failed to parse results",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const renderOverviewTab = () => (
    <div className="space-y-6">
      {/* Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Jobs</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{jobStats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{jobStats?.pending || 0}</div>
            <p className="text-xs text-muted-foreground">Awaiting processing</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Processing</CardTitle>
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{jobStats?.processing || 0}</div>
            <p className="text-xs text-muted-foreground">Currently running</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{jobStats?.completed || 0}</div>
            <p className="text-xs text-muted-foreground">Successfully finished</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress Indicator */}
      {importStatus && (
        <Card>
          <CardHeader>
            <CardTitle>Import Progress</CardTitle>
            <CardDescription>
              Current bulk import status and progress
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {importStatus.isRunning ? (
                  <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
                ) : (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                )}
                <span className="font-medium">
                  {importStatus.isRunning ? 'Import Running' : 'Import Complete'}
                </span>
              </div>
              <Badge variant={importStatus.isRunning ? "default" : "secondary"}>
                {importStatus.currentBatch} / {importStatus.totalBatches} batches
              </Badge>
            </div>

            <Progress
              value={(importStatus.jobsProcessed / (importStatus.jobsProcessed + importStatus.jobsRemaining)) * 100}
              className="w-full"
            />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="font-medium">Jobs Processed:</span> {importStatus.jobsProcessed}
              </div>
              <div>
                <span className="font-medium">Remaining:</span> {importStatus.jobsRemaining}
              </div>
              <div>
                <span className="font-medium">Est. Time:</span> {importStatus.estimatedTimeRemaining}
              </div>
              <div>
                <span className="font-medium">Last Update:</span> {new Date(importStatus.lastUpdate).toLocaleTimeString()}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Action Buttons */}
      <Card>
        <CardHeader>
          <CardTitle>Import Controls</CardTitle>
          <CardDescription>
            Manual control over the bulk import process
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Button
              onClick={startBulkImport}
              disabled={isLoading || importStatus?.isRunning}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              Start Bulk Import
            </Button>

            <Button
              onClick={processNextBatch}
              disabled={isLoading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Process Batch
            </Button>

            <Button
              onClick={pollJobStatuses}
              disabled={isLoading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Clock className="h-4 w-4" />
              Poll Statuses
            </Button>

            <Button
              onClick={parseCompletedResults}
              disabled={isLoading}
              variant="outline"
              className="flex items-center gap-2"
            >
              <Database className="h-4 w-4" />
              Parse Results
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Free Trial Alert */}
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <strong>Free Trial Active:</strong> You have 30 days to import all 2000 sites at no cost.
          After the trial, costs will be €5-15 per site for manual refreshes.
        </AlertDescription>
      </Alert>
    </div>
  )

  const renderJobsTab = () => (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Recent Jobs</CardTitle>
          <CardDescription>
            Latest TomTom API job statuses and results
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Job list component will be implemented here
          </div>
        </CardContent>
      </Card>
    </div>
  )

  const renderAnalyticsTab = () => (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Import Analytics</CardTitle>
          <CardDescription>
            Performance metrics and success rates
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Analytics dashboard will be implemented here
          </div>
        </CardContent>
      </Card>
    </div>
  )

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Traffic Import Dashboard</h1>
            <p className="text-muted-foreground">
              Manage bulk import of traffic data for 2000+ bus shelter sites
            </p>
          </div>
          <Button
            onClick={loadDashboardData}
            disabled={isLoading}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Loading State */}
        {isLoading && (
          <Card>
            <CardContent className="flex items-center justify-center py-8">
              <LoadingSpinner size="lg" />
              <span className="ml-2">Loading dashboard data...</span>
            </CardContent>
          </Card>
        )}

        {/* Main Content */}
        {!isLoading && (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="jobs">Jobs</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6">
              {renderOverviewTab()}
            </TabsContent>

            <TabsContent value="jobs" className="space-y-6">
              {renderJobsTab()}
            </TabsContent>

            <TabsContent value="analytics" className="space-y-6">
              {renderAnalyticsTab()}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </PageLayout>
  )
}
