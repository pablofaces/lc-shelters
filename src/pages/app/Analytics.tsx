import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-radix"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts'
import {
  CalendarIcon,
  Download,
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart as PieChartIcon,
  Activity,
  Users,
  FileText,
  CheckCircle,
  Clock,
  AlertTriangle,
  X
} from "lucide-react"
import { format, subDays, startOfMonth, endOfMonth, eachDayOfInterval } from "date-fns"
import { cn } from "@/lib/utils"
import { useAnalyticsData } from "@/hooks/useAnalytics"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { useToast } from "@/hooks/use-toast"

const Analytics = () => {
  const { toast } = useToast()
  const [dateFrom, setDateFrom] = React.useState<Date | undefined>(startOfMonth(new Date()))
  const [dateTo, setDateTo] = React.useState<Date | undefined>(endOfMonth(new Date()))
  const [selectedCouncil, setSelectedCouncil] = React.useState<string>("all")

  const { data: analytics, isLoading } = useAnalyticsData({
    dateFrom,
    dateTo,
    council: selectedCouncil === "all" ? undefined : selectedCouncil
  })

  const handleExport = (format: 'csv' | 'pdf') => {
    if (!analytics) {
      toast({
        title: "No data available",
        description: "Please wait for analytics data to load",
        variant: "destructive"
      })
      return
    }

    if (format === 'csv') {
      // Generate CSV content
      const csvData = [
        // Summary metrics
        ['Summary Metrics'],
        ['Metric', 'Value'],
        ['Total Projects', analytics.totalProjects],
        ['Completed Projects', analytics.completedProjects],
        ['Active Projects', analytics.activeProjects],
        ['Average Processing Days', analytics.avgProcessingDays],
        [],

        // Status distribution
        ['Status Distribution'],
        ['Status', 'Count', 'Percentage'],
        ...analytics.statusDistribution.map(status => [
          status.name,
          status.value,
          `${((status.value / analytics.totalProjects) * 100).toFixed(1)}%`
        ]),
        [],

        // Council performance
        ['Council Performance'],
        ['Council', 'Completed', 'Active', 'Pending'],
        ...analytics.councilPerformance.map(council => [
          council.name,
          council.completed,
          council.active,
          council.pending
        ]),
        [],

        // Monthly trends
        ['Monthly Trends'],
        ['Month', 'Submissions'],
        ...analytics.monthlyTrends.map(month => [
          month.month,
          month.submissions
        ])
      ]

      const csvContent = csvData.map(row =>
        row.map(cell => `"${cell}"`).join(',')
      ).join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `analytics_${format(new Date(), 'yyyy-MM-dd')}.csv`
      link.click()

      toast({
        title: "CSV export completed",
        description: "Analytics data exported successfully"
      })
    } else if (format === 'pdf') {
      // For PDF export, we'll create a simple text-based export for now
      // In a real implementation, you'd use a library like jsPDF or react-pdf
      const pdfContent = `
Analytics Report - ${format(new Date(), 'PPP')}

SUMMARY METRICS
Total Projects: ${analytics.totalProjects}
Completed Projects: ${analytics.completedProjects}
Active Projects: ${analytics.activeProjects}
Average Processing Days: ${analytics.avgProcessingDays}

STATUS DISTRIBUTION
${analytics.statusDistribution.map(status =>
  `${status.name}: ${status.value} (${((status.value / analytics.totalProjects) * 100).toFixed(1)}%)`
).join('\n')}

COUNCIL PERFORMANCE
${analytics.councilPerformance.map(council =>
  `${council.name}: ${council.completed} completed, ${council.active} active, ${council.pending} pending`
).join('\n')}

MONTHLY TRENDS
${analytics.monthlyTrends.map(month =>
  `${month.month}: ${month.submissions} submissions`
).join('\n')}
      `.trim()

      const blob = new Blob([pdfContent], { type: 'text/plain;charset=utf-8;' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = `analytics_${format(new Date(), 'yyyy-MM-dd')}.txt`
      link.click()

      toast({
        title: "Text export completed",
        description: "Analytics report exported as text file (PDF export coming soon)"
      })
    }
  }

  if (isLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner />
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Analytics Dashboard</h1>
            <p className="text-muted-foreground">
              Comprehensive insights into bus shelter project performance and trends
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => handleExport('csv')}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button variant="outline" onClick={() => handleExport('pdf')}>
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="text-sm font-medium mb-2 block">Filter by Council</label>
            <Select value={selectedCouncil} onValueChange={setSelectedCouncil}>
              <SelectTrigger>
                <SelectValue placeholder="All Councils" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Councils</SelectItem>
                {analytics?.councils?.map((council) => (
                  <SelectItem key={council.id} value={council.id}>
                    {council.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2">
            <div>
              <label className="text-sm font-medium mb-2 block">Date From</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-[140px] justify-start text-left font-normal",
                      !dateFrom && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateFrom ? format(dateFrom, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={setDateFrom}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Date To</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-[140px] justify-start text-left font-normal",
                      !dateTo && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateTo ? format(dateTo, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={setDateTo}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {(dateFrom || dateTo) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDateFrom(undefined)
                  setDateTo(undefined)
                }}
                className="self-end"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Key Metrics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Projects</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.totalProjects || 0}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600 flex items-center">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  +12%
                </span>
                from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.completedProjects || 0}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-green-600 flex items-center">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  +8%
                </span>
                completion rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.activeProjects || 0}</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-orange-600 flex items-center">
                  <Clock className="h-3 w-3 mr-1" />
                  In progress
                </span>
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Avg. Processing Time</CardTitle>
              <BarChart3 className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{analytics?.avgProcessingDays || 0}d</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-red-600 flex items-center">
                  <TrendingDown className="h-3 w-3 mr-1" />
                  +2d
                </span>
                from target
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="status">Status Distribution</TabsTrigger>
            <TabsTrigger value="council">Council Performance</TabsTrigger>
            <TabsTrigger value="timeline">Timeline Trends</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Project Status Overview */}
              <Card>
                <CardHeader>
                  <CardTitle>Project Status Overview</CardTitle>
                  <CardDescription>Current distribution of project statuses</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={analytics?.statusDistribution || []}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {analytics?.statusDistribution?.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Monthly Trends */}
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Trends</CardTitle>
                  <CardDescription>Project submissions over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={analytics?.monthlyTrends || []}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="submissions" stroke="#8884d8" fill="#8884d8" />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="council" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Council Performance</CardTitle>
                <CardDescription>Performance metrics by council</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={analytics?.councilPerformance || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="completed" fill="#22c55e" />
                    <Bar dataKey="active" fill="#f59e0b" />
                    <Bar dataKey="pending" fill="#ef4444" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="timeline" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Timeline Analysis</CardTitle>
                <CardDescription>Project completion trends and bottlenecks</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={analytics?.timelineAnalysis || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="avgDays" stroke="#8884d8" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  )
}

export default Analytics
