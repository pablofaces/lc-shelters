// Traffic Priority Scoring System - Shelved Projects Dashboard
// Phase 4: Decision Authority (Week 6)
// File: src/pages/app/ShelvedProjectsDashboard.tsx

import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-radix"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { useTenant } from "@/hooks/useTenant"
import { useAuth } from "@/domain/contexts/AuthContext"
import {
  FolderOpen,
  Search,
  Filter,
  Calendar as CalendarIcon,
  CheckCircle,
  XCircle,
  Clock,
  Eye,
  RefreshCw,
  Archive,
  Download,
  AlertTriangle,
  TrendingUp,
  BarChart3
} from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { shelvedProjectsService, ShelvedProjectSummary } from "@/lib/decisions/shelved-projects-service"

interface ReviewDialogState {
  open: boolean
  project: ShelvedProjectSummary | null
  notes: string
  nextReviewDate: Date | undefined
}

interface UnshelveDialogState {
  open: boolean
  project: ShelvedProjectSummary | null
  newStatus: string
  reason: string
}

export default function ShelvedProjectsDashboard() {
  const { currentTenant } = useTenant()
  const { toast } = useToast()
  const { user } = useAuth()

  // State
  const [projects, setProjects] = React.useState<ShelvedProjectSummary[]>([])
  const [total, setTotal] = React.useState(0)
  const [hasMore, setHasMore] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [stats, setStats] = React.useState<any>(null)

  // Filters
  const [searchTerm, setSearchTerm] = React.useState("")
  const [cofundingFilter, setCofundingFilter] = React.useState<string>("all") // all, candidates, non-candidates
  const [tierFilter, setTierFilter] = React.useState<string>("all") // all, high, medium, low
  const [sortBy, setSortBy] = React.useState<string>("shelved_at") // shelved_at, cofunding_potential, faces_tier

  // Bulk operations
  const [selectedProjects, setSelectedProjects] = React.useState<Set<string>>(new Set())

  // Dialogs
  const [reviewDialog, setReviewDialog] = React.useState<ReviewDialogState>({
    open: false,
    project: null,
    notes: "",
    nextReviewDate: undefined
  })

  const [unshelveDialog, setUnshelveDialog] = React.useState<UnshelveDialogState>({
    open: false,
    project: null,
    newStatus: "",
    reason: ""
  })

  // Load data on mount and when filters change
  React.useEffect(() => {
    if (currentTenant?.tenant_type === 'Faces') {
      loadProjects()
    }
  }, [searchTerm, cofundingFilter, tierFilter, sortBy, currentTenant])

  React.useEffect(() => {
    if (currentTenant?.tenant_type === 'Faces') {
      loadStats()
    }
  }, [currentTenant])

  // Check permissions - after all hooks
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

  const loadProjects = async (loadMore: boolean = false) => {
    try {
      setIsLoading(true)

      const options: any = {
        limit: 50,
        offset: loadMore ? projects.length : 0,
        sortBy,
        sortOrder: sortBy === 'shelved_at' ? 'desc' : 'asc'
      }

      // Apply filters
      if (cofundingFilter === 'candidates') {
        options.cofundingCandidatesOnly = true
      } else if (cofundingFilter === 'non-candidates') {
        // This would require a more complex query - for now we'll filter client-side
      }

      if (tierFilter !== 'all') {
        // This would also need server-side filtering
      }

      const result = await shelvedProjectsService.getShelvedProjects(options)

      if (loadMore) {
        setProjects(prev => [...prev, ...result.projects])
      } else {
        setProjects(result.projects)
      }

      setTotal(result.total)
      setHasMore(result.hasMore)

    } catch (error) {
      console.error('Failed to load shelved projects:', error)
      toast({
        title: "Load Failed",
        description: "Failed to load shelved projects",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadStats = async () => {
    try {
      const statsData = await shelvedProjectsService.getShelvedProjectsStats()
      setStats(statsData)
    } catch (error) {
      console.error('Failed to load stats:', error)
    }
  }

  const handleSelectProject = (projectId: string, selected: boolean) => {
    const newSelected = new Set(selectedProjects)
    if (selected) {
      newSelected.add(projectId)
    } else {
      newSelected.delete(projectId)
    }
    setSelectedProjects(newSelected)
  }

  const handleSelectAll = (selected: boolean) => {
    if (selected) {
      setSelectedProjects(new Set(projects.map(p => p.id)))
    } else {
      setSelectedProjects(new Set())
    }
  }

  const handleReview = (project: ShelvedProjectSummary) => {
    setReviewDialog({
      open: true,
      project,
      notes: "",
      nextReviewDate: project.nextReviewDate ? new Date(project.nextReviewDate) : undefined
    })
  }

  const handleReviewSubmit = async () => {
    if (!reviewDialog.project) return

    try {
      setIsLoading(true)

      await shelvedProjectsService.reviewShelvedProject({
        shelvedProjectId: reviewDialog.project.id,
        reviewNotes: reviewDialog.notes,
        nextReviewDate: reviewDialog.nextReviewDate?.toISOString().split('T')[0],
        reviewedBy: user?.id || ''
      })

      toast({
        title: "Review Completed",
        description: "Project review has been recorded",
      })

      setReviewDialog({ open: false, project: null, notes: "", nextReviewDate: undefined })
      loadProjects()

    } catch (error) {
      console.error('Failed to submit review:', error)
      toast({
        title: "Review Failed",
        description: error instanceof Error ? error.message : "Failed to submit review",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleUnshelve = (project: ShelvedProjectSummary) => {
    setUnshelveDialog({
      open: true,
      project,
      newStatus: "AWAITING_FACES_APPROVAL",
      reason: ""
    })
  }

  const handleUnshelveSubmit = async () => {
    if (!unshelveDialog.project) return

    try {
      setIsLoading(true)

      await shelvedProjectsService.unshelveProject({
        shelvedProjectId: unshelveDialog.project.id,
        newStatus: unshelveDialog.newStatus,
        reason: unshelveDialog.reason,
        unshelvedBy: user?.id || ''
      })

      toast({
        title: "Project Unshelved",
        description: `Project has been reactivated with status: ${unshelveDialog.newStatus}`,
      })

      setUnshelveDialog({ open: false, project: null, newStatus: "", reason: "" })
      loadProjects()
      loadStats()

    } catch (error) {
      console.error('Failed to unshelve project:', error)
      toast({
        title: "Unshelve Failed",
        description: error instanceof Error ? error.message : "Failed to unshelve project",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleBulkUpdateCofunding = async (cofundingCandidate: boolean) => {
    if (selectedProjects.size === 0) return

    try {
      setIsLoading(true)

      const updates = Array.from(selectedProjects).map(id => ({
        shelvedProjectId: id,
        cofundingCandidate,
        cofundingPotential: cofundingCandidate ? 0.5 : 0 // Default potential
      }))

      const result = await shelvedProjectsService.bulkUpdateCofundingCandidacy(
        updates,
        "current_user_id" // From auth context
      )

      toast({
        title: "Bulk Update Completed",
        description: `${result.successful} projects updated, ${result.failed} failed`,
      })

      setSelectedProjects(new Set())
      loadProjects()

    } catch (error) {
      console.error('Failed to bulk update cofunding:', error)
      toast({
        title: "Bulk Update Failed",
        description: error instanceof Error ? error.message : "Failed to update projects",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const exportToCSV = () => {
    const headers = [
      'Project ID', 'Project Title', 'Council Tier', 'Faces Tier',
      'Shelved Days', 'Cofunding Candidate', 'Cofunding Potential',
      'Shelved Date', 'Last Reviewed', 'Next Review'
    ]

    const rows = projects.map(project => [
      project.projectId,
      project.projectTitle,
      project.councilTier,
      project.facesTier,
      project.daysShelved,
      project.cofundingCandidate,
      project.cofundingPotential,
      format(new Date(project.shelvedAt), 'yyyy-MM-dd'),
      project.lastReviewedAt ? format(new Date(project.lastReviewedAt), 'yyyy-MM-dd') : '',
      project.nextReviewDate ? format(new Date(project.nextReviewDate), 'yyyy-MM-dd') : ''
    ])

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `shelved_projects_${format(new Date(), 'yyyy-MM-dd')}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
  }

  const getTierBadgeVariant = (tier: number) => {
    if (tier <= 3) return "default"
    if (tier <= 6) return "secondary"
    return "outline"
  }

  const filteredProjects = projects.filter(project => {
    // Search filter
    if (searchTerm && !project.projectTitle.toLowerCase().includes(searchTerm.toLowerCase())) {
      return false
    }

    // Cofunding filter
    if (cofundingFilter === 'candidates' && !project.cofundingCandidate) return false
    if (cofundingFilter === 'non-candidates' && project.cofundingCandidate) return false

    // Tier filter
    if (tierFilter !== 'all') {
      const isHigh = project.facesTier <= 3
      const isMedium = project.facesTier >= 4 && project.facesTier <= 6
      const isLow = project.facesTier >= 7

      if (tierFilter === 'high' && !isHigh) return false
      if (tierFilter === 'medium' && !isMedium) return false
      if (tierFilter === 'low' && !isLow) return false
    }

    return true
  })

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Shelved Projects</h1>
            <p className="text-muted-foreground">
              Review projects shelved for potential future co-funding
            </p>
          </div>
          <div className="flex gap-2">
            <Button onClick={exportToCSV} variant="outline" className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
            <Button onClick={() => loadProjects()} disabled={isLoading} variant="outline">
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Shelved</CardTitle>
                <FolderOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.totalShelved}</div>
                <p className="text-xs text-muted-foreground">
                  Avg {stats.averageShelvedDays} days shelved
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Co-funding Candidates</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.cofundingCandidates}</div>
                <p className="text-xs text-muted-foreground">
                  {stats.totalShelved > 0 ? Math.round((stats.cofundingCandidates / stats.totalShelved) * 100) : 0}% of total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Tier Distribution</CardTitle>
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-sm space-y-1">
                  <div className="flex justify-between">
                    <span>High (1-3):</span>
                    <span className="font-medium">{stats.tierDistribution.highPriority}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Medium (4-6):</span>
                    <span className="font-medium">{stats.tierDistribution.mediumPriority}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Low (7-10):</span>
                    <span className="font-medium">{stats.tierDistribution.lowPriority}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Longest Shelved</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats.oldestShelved?.daysShelved || 0}</div>
                <p className="text-xs text-muted-foreground truncate">
                  {stats.oldestShelved?.projectTitle || 'None'}
                </p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters & Search
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {/* Search */}
              <div className="flex-1 min-w-[200px]">
                <Input
                  placeholder="Search projects..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>

              {/* Cofunding Filter */}
              <Select value={cofundingFilter} onValueChange={setCofundingFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Co-funding status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  <SelectItem value="candidates">Co-funding Candidates</SelectItem>
                  <SelectItem value="non-candidates">Not Candidates</SelectItem>
                </SelectContent>
              </Select>

              {/* Tier Filter */}
              <Select value={tierFilter} onValueChange={setTierFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Priority tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tiers</SelectItem>
                  <SelectItem value="high">High (1-3)</SelectItem>
                  <SelectItem value="medium">Medium (4-6)</SelectItem>
                  <SelectItem value="low">Low (7-10)</SelectItem>
                </SelectContent>
              </Select>

              {/* Sort */}
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="shelved_at">Shelved Date</SelectItem>
                  <SelectItem value="cofunding_potential">Co-funding Potential</SelectItem>
                  <SelectItem value="faces_tier">Faces Tier</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Bulk Operations */}
        {selectedProjects.size > 0 && (
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-blue-600" />
                  <span className="font-medium text-blue-900">
                    {selectedProjects.size} project{selectedProjects.size !== 1 ? 's' : ''} selected
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleBulkUpdateCofunding(true)}
                    className="flex items-center gap-2"
                  >
                    <TrendingUp className="h-4 w-4" />
                    Mark as Candidates
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleBulkUpdateCofunding(false)}
                    className="flex items-center gap-2"
                  >
                    <XCircle className="h-4 w-4" />
                    Remove Candidates
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setSelectedProjects(new Set())}
                  >
                    Clear Selection
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Projects List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>Shelved Projects ({filteredProjects.length})</span>
              {selectedProjects.size > 0 && (
                <Badge variant="secondary">
                  {selectedProjects.size} selected
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              Projects shelved for potential future co-funding evaluation
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading && projects.length === 0 ? (
              <div className="flex items-center justify-center py-8">
                <LoadingSpinner size="lg" />
                <span className="ml-2">Loading projects...</span>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FolderOpen className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No shelved projects match your filters</p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredProjects.map((project) => (
                  <div
                    key={project.id}
                    className={cn(
                      "border rounded-lg p-4 transition-colors",
                      selectedProjects.has(project.id) ? "bg-blue-50 border-blue-200" : "hover:bg-gray-50"
                    )}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        <Checkbox
                          checked={selectedProjects.has(project.id)}
                          onCheckedChange={(checked) => handleSelectProject(project.id, checked as boolean)}
                          className="mt-1"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div>
                              <h3 className="font-semibold">{project.projectTitle}</h3>
                              <p className="text-sm text-muted-foreground">{project.tenantName}</p>
                            </div>
                            <Badge variant={getTierBadgeVariant(project.councilTier)}>
                              Council: {project.councilTier}
                            </Badge>
                            <Badge variant={getTierBadgeVariant(project.facesTier)}>
                              Faces: {project.facesTier}
                            </Badge>
                            {project.cofundingCandidate && (
                              <Badge className="bg-green-500">
                                Co-funding Candidate
                              </Badge>
                            )}
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-muted-foreground">
                            <div>
                              <span className="font-medium">Shelved:</span> {project.daysShelved} days ago
                            </div>
                            <div>
                              <span className="font-medium">Reason:</span> {project.shelvedReason}
                            </div>
                            <div>
                              <span className="font-medium">Potential:</span> {(project.cofundingPotential * 100).toFixed(0)}%
                            </div>
                            <div>
                              <span className="font-medium">Next Review:</span>{' '}
                              {project.nextReviewDate
                                ? format(new Date(project.nextReviewDate), 'MMM dd, yyyy')
                                : 'Not scheduled'
                              }
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleReview(project)}
                          className="flex items-center gap-2"
                        >
                          <Eye className="h-4 w-4" />
                          Review
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleUnshelve(project)}
                          className="flex items-center gap-2"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Unshelve
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Load More */}
                {hasMore && (
                  <div className="text-center pt-4">
                    <Button
                      onClick={() => loadProjects(true)}
                      disabled={isLoading}
                      variant="outline"
                    >
                      {isLoading ? "Loading..." : "Load More Projects"}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Review Dialog */}
        <Dialog open={reviewDialog.open} onOpenChange={(open) => setReviewDialog(prev => ({ ...prev, open }))}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Review Shelved Project</DialogTitle>
              <DialogDescription>
                Record your review of {reviewDialog.project?.projectTitle}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="review-notes">Review Notes</Label>
                <Textarea
                  id="review-notes"
                  placeholder="Document your findings and recommendations..."
                  value={reviewDialog.notes}
                  onChange={(e) => setReviewDialog(prev => ({ ...prev, notes: e.target.value }))}
                  rows={4}
                />
              </div>

              <div className="space-y-2">
                <Label>Next Review Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !reviewDialog.nextReviewDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {reviewDialog.nextReviewDate
                        ? format(reviewDialog.nextReviewDate, "PPP")
                        : "Schedule next review"
                      }
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={reviewDialog.nextReviewDate}
                      onSelect={(date) => setReviewDialog(prev => ({ ...prev, nextReviewDate: date }))}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setReviewDialog({ open: false, project: null, notes: "", nextReviewDate: undefined })}
              >
                Cancel
              </Button>
              <Button onClick={handleReviewSubmit} disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Review"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Unshelve Dialog */}
        <AlertDialog open={unshelveDialog.open} onOpenChange={(open) => setUnshelveDialog(prev => ({ ...prev, open }))}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Unshelve Project</AlertDialogTitle>
              <AlertDialogDescription>
                Reactivate {unshelveDialog.project?.projectTitle} for continuation in the workflow.
                This will remove it from the shelved projects registry.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="unshelve-status">New Status</Label>
                <Select
                  value={unshelveDialog.newStatus}
                  onValueChange={(value) => setUnshelveDialog(prev => ({ ...prev, newStatus: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select new status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="AWAITING_FACES_APPROVAL">Awaiting Faces Approval</SelectItem>
                    <SelectItem value="ELIGIBILITY_REVIEW_REQUESTED">Eligibility Review Requested</SelectItem>
                    <SelectItem value="SURVEY_REQUESTED">Survey Requested</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="unshelve-reason">Reason for Unshelving</Label>
                <Textarea
                  id="unshelve-reason"
                  placeholder="Explain why this project is being reactivated..."
                  value={unshelveDialog.reason}
                  onChange={(e) => setUnshelveDialog(prev => ({ ...prev, reason: e.target.value }))}
                  rows={3}
                />
              </div>
            </div>

            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleUnshelveSubmit}
                disabled={!unshelveDialog.newStatus || !unshelveDialog.reason.trim() || isLoading}
                className="bg-green-600 hover:bg-green-700"
              >
                {isLoading ? "Unshelving..." : "Unshelve Project"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </PageLayout>
  )
}
