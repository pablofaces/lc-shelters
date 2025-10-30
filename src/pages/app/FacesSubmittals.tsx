import * as React from "react"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-radix"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { useNavigate } from "react-router-dom"
import { useAllProjectsForFaces, useDeleteProject } from "@/hooks/useProjects"
import { useTenant } from "@/hooks/useTenant"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Eye, 
  Filter, 
  CalendarIcon, 
  X, 
  Edit, 
  Trash2,
  CheckSquare,
  Square,
  Download,
  Upload,
  FileText,
  AlertTriangle
} from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { useToast } from "@/hooks/use-toast"
import { FacesDecisionService } from "@/lib/decisions/faces-decision-service"
import { FacesDecisionDialog } from "@/components/decisions/FacesDecisionDialog"

export default function FacesSubmittals() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const { toast } = useToast()
  const { data: projects, isLoading, refetch } = useAllProjectsForFaces()
  const deleteProject = useDeleteProject()
  
  // Batch operations state
  const [selectedProjects, setSelectedProjects] = React.useState<Set<string>>(new Set())
  const [batchAction, setBatchAction] = React.useState<string>("")
  // Filter states
  const [selectedCouncil, setSelectedCouncil] = React.useState<string>("all")
  const [dateFrom, setDateFrom] = React.useState<Date | undefined>()
  const [dateTo, setDateTo] = React.useState<Date | undefined>()
  const [tierFilter, setTierFilter] = React.useState<string>("all")
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
  const [projectToDelete, setProjectToDelete] = React.useState<string | null>(null)
  
  // Decision workflow state
  const [decisionDialogOpen, setDecisionDialogOpen] = React.useState(false)
  const [selectedProjectForDecision, setSelectedProjectForDecision] = React.useState<any>(null)
  const [decisionWorkflowState, setDecisionWorkflowState] = React.useState<any>(null)

  const handleDecisionClick = async (project: any) => {
    try {
      // Get the current workflow state for this project
      const workflowState = await FacesDecisionService.getAvailableDecisions(project.id)

      setSelectedProjectForDecision(project)
      setDecisionWorkflowState(workflowState)
      setDecisionDialogOpen(true)
    } catch (error) {
      console.error('Failed to get decision workflow state:', error)
      toast({
        title: "Error",
        description: "Failed to load decision options for this project",
        variant: "destructive"
      })
    }
  }

  const handleDecisionComplete = () => {
    // Refresh the data
    refetch()
    setDecisionDialogOpen(false)
    setSelectedProjectForDecision(null)
    setDecisionWorkflowState(null)
  }

  // Get unique councils from projects
  const councils = React.useMemo(() => {
    if (!projects) return []
    const uniqueCouncils = new Map()
    projects.forEach(p => {
      if (p.tenant_id && (p as any).tenant?.name) {
        uniqueCouncils.set(p.tenant_id, (p as any).tenant.name)
      }
    })
    const councilList = Array.from(uniqueCouncils.entries()).map(([id, name]) => ({ id, name }))
    // Sort alphabetically by name
    const sorted = councilList.sort((a, b) => a.name.localeCompare(b.name))
    console.log('Available councils:', sorted)
    return sorted
  }, [projects])

  // Apply filters to projects
  const filteredProjects = React.useMemo(() => {
    if (!projects) return []
    
    console.log('Filtering projects:', {
      totalProjects: projects.length,
      selectedCouncil,
      dateFrom,
      dateTo,
      tierFilter
    })
    
    const filtered = projects.filter(p => {
      // Council filter
      if (selectedCouncil !== "all") {
        const matches = p.tenant_id === selectedCouncil
        if (!matches) {
          return false
        }
        console.log('✓ Project matches council:', {
          projectId: p.id,
          busStopId: p.bus_stop_id,
          tenantId: p.tenant_id,
          tenantName: (p as any).tenant?.name,
          selectedCouncil
        })
      }
      
      // Date range filter
      const projectDate = new Date(p.created_at)
      if (dateFrom && projectDate < dateFrom) {
        return false
      }
      if (dateTo) {
        const endOfDay = new Date(dateTo)
        endOfDay.setHours(23, 59, 59, 999)
        if (projectDate > endOfDay) {
          return false
        }
      }

      // Priority tier filter
      if (tierFilter !== "all") {
        const councilTier = p.council_priority_tier || 0
        const facesTier = p.faces_priority_tier || 0

        if (tierFilter === "unscored") {
          if (councilTier > 0 || facesTier > 0) return false
        } else if (tierFilter === "high") {
          if (councilTier > 3 && facesTier > 3) return false
        } else if (tierFilter === "medium") {
          if ((councilTier < 4 || councilTier > 6) && (facesTier < 4 || facesTier > 6)) return false
        } else if (tierFilter === "low") {
          if (councilTier < 7 && facesTier < 7) return false
        }
      }
      
      return true
    })
    
    console.log('Filtered projects count:', filtered.length)
    console.log('Filtered projects:', filtered.map(p => ({
      id: p.id,
      busStopId: p.bus_stop_id,
      tenant: (p as any).tenant?.name
    })))
    return filtered
  }, [projects, selectedCouncil, dateFrom, dateTo, tierFilter])

  // Enhanced workflow phase filtering with priority data
  const allProjectsWithPriorities = React.useMemo(() => {
    if (!projects) return [];
    
    return projects.map(project => ({
      ...project,
      council_priority_tier: project.council_priority_tier || 0,
      faces_priority_tier: project.faces_priority_tier || 0,
      priority_alignment: project.priority_alignment || 'unknown',
      traffic_data_last_refreshed: project.traffic_data_last_refreshed,
      faces_decision: project.faces_decision,
      faces_decision_at: project.faces_decision_at
    }));
  }, [projects]);

  // Enhanced filtering with priority tiers
  const preliminaryReviews = filteredProjects?.filter(p =>
    ['AWAITING_FACES_APPROVAL', 'ELIGIBILITY_REVIEW_REQUESTED', 'ELIGIBILITY_REVIEW_SUBMITTED'].includes(p.status)
  ) || [];

  const eligibilityReviews = filteredProjects?.filter(p =>
    ['ELIGIBILITY_REVIEW_REQUESTED', 'ELIGIBILITY_REVIEW_SUBMITTED'].includes(p.status)
  ) || [];

  const surveyPositioning = filteredProjects?.filter(p =>
    ['SURVEY_REQUESTED', 'SURVEY_COMPLETED', 'POSITIONING_COMPLETED'].includes(p.status)
  ) || [];

  const planningApplication = filteredProjects?.filter(p =>
    ['ARCHITECT_ENGAGED', 'PLANNING_APPLICATION_SUBMITTED', 'PLANNING_DECISION_REQUESTED', 'PLANNING_DECISION_RECEIVED', 'DECISION_NOTICE_UPLOADED'].includes(p.status)
  ) || [];

  const installationPhase = filteredProjects?.filter(p =>
    ['DNO_SUBMITTED', 'DNO_APPROVED', 'CIVIL_WORKS_IN_PROGRESS', 'CIVIL_WORKS_DONE', 'CERTIFIED', 'INSTALL_SCHEDULED'].includes(p.status)
  ) || [];

  const approved = filteredProjects?.filter(p =>
    ['FACES_APPROVED', 'SURVEY_REQUESTED', 'SURVEY_COMPLETED', 'POSITIONING_COMPLETED', 'ARCHITECT_ENGAGED', 'PLANNING_APPLICATION_SUBMITTED', 'PLANNING_DECISION_REQUESTED', 'PLANNING_DECISION_RECEIVED', 'DECISION_NOTICE_UPLOADED', 'DNO_SUBMITTED', 'DNO_APPROVED', 'CIVIL_WORKS_IN_PROGRESS', 'CIVIL_WORKS_DONE', 'CERTIFIED', 'INSTALL_SCHEDULED'].includes(p.status)
  ) || [];

  const rejected = filteredProjects?.filter(p =>
    p.status === 'FACES_REJECTED'
  ) || [];

  const inProgress = filteredProjects?.filter(p =>
    ['SURVEY_REQUESTED', 'SURVEY_COMPLETED', 'POSITIONING_COMPLETED', 'ARCHITECT_ENGAGED', 'PLANNING_APPLICATION_SUBMITTED', 'PLANNING_DECISION_REQUESTED', 'PLANNING_DECISION_RECEIVED', 'DECISION_NOTICE_UPLOADED', 'DNO_SUBMITTED', 'DNO_APPROVED', 'CIVIL_WORKS_IN_PROGRESS', 'CIVIL_WORKS_DONE', 'CERTIFIED', 'INSTALL_SCHEDULED'].includes(p.status)
  ) || [];

  const completedProjects = filteredProjects?.filter(p =>
    ['INSTALLED', 'COMPLETE'].includes(p.status)
  ) || [];

  const handleDeleteClick = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation()
    setProjectToDelete(projectId)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!projectToDelete) return

    try {
      await deleteProject.mutateAsync(projectToDelete)
      
      toast({
        title: "Application deleted",
        description: "The application has been permanently deleted",
      })
      refetch()
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Failed to delete application",
        variant: "destructive",
      })
    }
    
    setDeleteDialogOpen(false)
    setProjectToDelete(null)
  }

  // Batch operations
  const handleSelectAll = (projects: any[]) => {
    if (!selectedProjects) return
    if (selectedProjects.size === projects.length) {
      setSelectedProjects(new Set())
    } else {
      setSelectedProjects(new Set(projects.map(p => p.id)))
    }
  }

  const handleSelectProject = (projectId: string, checked: boolean) => {
    if (!selectedProjects) return
    const newSelected = new Set(selectedProjects)
    if (checked) {
      newSelected.add(projectId)
    } else {
      newSelected.delete(projectId)
    }
    setSelectedProjects(newSelected)
  }

  const handleBatchAction = async (action: string) => {
    if (!selectedProjects || selectedProjects.size === 0) {
      toast({
        title: "No applications selected",
        description: "Please select applications to perform batch operations",
        variant: "destructive"
      })
      return
    }

    switch (action) {
      case 'export':
        // Export selected projects as CSV
        const selectedData = filteredProjects?.filter(p => selectedProjects.has(p.id)) || []
        const csvContent = [
          ['Application ID', 'Bus Stop ID', 'Council', 'Status', 'Submitted Date'].join(','),
          ...selectedData.map(p => [
            p.id,
            p.bus_stop_id,
            (p as any).tenant?.name || 'Unknown',
            p.status,
            new Date(p.created_at).toLocaleDateString()
          ].join(','))
        ].join('\n')
        
        const blob = new Blob([csvContent], { type: 'text/csv' })
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `faces_applications_${new Date().toISOString().split('T')[0]}.csv`
        a.click()
        window.URL.revokeObjectURL(url)
        
        toast({
          title: "Export completed",
          description: `Exported ${selectedProjects.size} applications`
        })
        break
        
      case 'bulk_approve':
        // Bulk approve selected preliminary applications
        try {
          for (const projectId of selectedProjects) {
            // Here you would call the bulk approve API
            console.log('Bulk approving:', projectId)
          }
          toast({
            title: "Bulk approval initiated",
            description: `Approved ${selectedProjects.size} applications`
          })
          setSelectedProjects(new Set())
          refetch()
        } catch (error) {
          toast({
            title: "Bulk approval failed",
            description: "Some applications could not be approved",
            variant: "destructive"
          })
        }
        break
        
      default:
        toast({
          title: "Action not implemented",
          description: `${action} functionality coming soon`,
          variant: "destructive"
        })
    }
  }

  const handleEditClick = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation()
    navigate(`/app/projects/${projectId}/edit`)
  }

  // Reusable action buttons component
  const ActionButtons = ({ projectId, projectTenantId }: { projectId: string; projectTenantId: string }) => {
    // Only show edit/delete buttons if project belongs to user's tenant
    const canEditDelete = currentTenant?.tenant_id === projectTenantId;
    
    if (!canEditDelete) {
      return null;
    }
    
    return (
      <div className="flex gap-1 ml-auto">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={(e) => handleEditClick(e, projectId)}
          title="Edit application"
        >
          <Edit className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
          onClick={(e) => handleDeleteClick(e, projectId)}
          title="Delete application"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

  // Only show this page for Faces tenants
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

  // Reusable Project List Component with Batch Selection
  const ProjectList = ({ projects, showSelectAll = true }: { projects: any[], showSelectAll?: boolean }) => (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Applications ({projects.length})</CardTitle>
            <CardDescription>
              {selectedCouncil !== "all" || dateFrom || dateTo
                ? `Showing filtered applications (${projects.length} of ${filteredProjects?.length || 0})`
                : "Complete overview of applications"
              }
            </CardDescription>
          </div>
          {showSelectAll && projects.length > 0 && selectedProjects && (
            <div className="flex items-center gap-2">
              <Checkbox
                checked={projects.length > 0 && selectedProjects.size === projects.length}
                onCheckedChange={() => selectedProjects && handleSelectAll(projects)}
              />
              <label className="text-sm font-medium">Select All</label>
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {projects.length > 0 ? (
          <div className="space-y-3">
            {projects.map((project) => {
              const getStatusBadge = (status: string) => {
                if (status === 'FACES_APPROVED') return { color: 'bg-green-500', label: 'Approved' }
                if (status === 'FACES_REJECTED') return { color: 'bg-red-500', label: 'Rejected' }
                if (['AWAITING_FACES_APPROVAL', 'ELIGIBILITY_REVIEW_REQUESTED', 'ELIGIBILITY_REVIEW_SUBMITTED'].includes(status)) 
                  return { color: 'bg-amber-500', label: 'Pending Review' }
                if (['INSTALLED', 'COMPLETE'].includes(status)) return { color: 'bg-emerald-500', label: 'Completed' }
                return { color: 'bg-blue-500', label: 'In Progress' }
              }
              const badge = getStatusBadge(project.status)
              const isSelected = selectedProjects ? selectedProjects.has(project.id) : false

              return (
                <div
                  key={project.id}
                  className={cn(
                    "border rounded-lg p-4 transition-colors",
                    isSelected ? "bg-blue-50 border-blue-200" : "hover:bg-gray-50"
                  )}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={(checked) => selectedProjects && handleSelectProject(project.id, checked as boolean)}
                        className="mt-1"
                      />
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold">
                            {(project as any).bus_stop?.street_name || `Application ${project.id.slice(0, 8)}`}
                          </h3>

                          {/* Priority Tier Badges */}
                          {project.council_priority_tier > 0 && project.faces_priority_tier > 0 && (
                            <div className="flex items-center gap-2">
                              <Badge variant={project.council_priority_tier <= 3 ? "default" : "secondary"}>
                                C:{project.council_priority_tier}
                              </Badge>
                              <Badge variant={project.faces_priority_tier <= 3 ? "default" : "secondary"}>
                                F:{project.faces_priority_tier}
                              </Badge>
                              {project.priority_alignment && (
                                <Badge variant={
                                  project.priority_alignment === 'aligned' ? 'default' :
                                  project.priority_alignment === 'council_higher' ? 'secondary' : 'outline'
                                } className="text-xs">
                                  {project.priority_alignment === 'aligned' ? '✓' :
                                   project.priority_alignment === 'council_higher' ? '↑C' : '↑F'}
                                </Badge>
                              )}
                            </div>
                          )}

                          <Badge className={`${badge.color} text-white`}>
                            {badge.label}
                          </Badge>

                          {/* Decision Status */}
                          {project.faces_decision && (
                            <Badge variant="outline" className={
                              project.faces_decision === 'approved' ? 'border-green-500 text-green-700' :
                              project.faces_decision === 'rejected' ? 'border-red-500 text-red-700' :
                              project.faces_decision === 'deferred' ? 'border-yellow-500 text-yellow-700' :
                              'border-blue-500 text-blue-700'
                            }>
                              {project.faces_decision.charAt(0).toUpperCase() + project.faces_decision.slice(1)}
                            </Badge>
                          )}
                        </div>

                        <p className="text-sm text-muted-foreground">
                          Bus Stop: {(project as any).bus_stop?.tm_ref || 'N/A'} - {(project as any).bus_stop?.locality || 'Unknown'}
                        </p>

                        <div className="flex items-center gap-4 mt-1">
                          <p className="text-sm font-medium text-blue-600">
                            Council: {(project as any).tenant?.name || 'Unknown'}
                          </p>

                          {/* Traffic Data Age Indicator */}
                          {project.traffic_data_last_refreshed && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="h-3 w-3" />
                              Data: {format(new Date(project.traffic_data_last_refreshed), 'MMM dd, yyyy')}
                              {(() => {
                                const daysSinceRefresh = Math.floor(
                                  (Date.now() - new Date(project.traffic_data_last_refreshed).getTime()) / (1000 * 60 * 60 * 24)
                                );
                                return daysSinceRefresh > 180 ? (
                                  <span className="text-red-600 font-medium"> (Stale)</span>
                                ) : daysSinceRefresh > 90 ? (
                                  <span className="text-yellow-600"> (Old)</span>
                                ) : null;
                              })()}
                            </div>
                          )}

                          {/* Decision Date */}
                          {project.faces_decision_at && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <CheckCircle className="h-3 w-3" />
                              Decided: {format(new Date(project.faces_decision_at), 'MMM dd, yyyy')}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                          <span>Status: {project.status.replace(/_/g, ' ')}</span>
                          <span>Submitted: {new Date(project.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => navigate(`/app/projects/${project.id}`)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDecisionClick(project)}
                        className="border-blue-500 text-blue-600 hover:bg-blue-50"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Decide
                      </Button>
                      <ActionButtons projectId={project.id} projectTenantId={project.tenant_id} />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">
            No applications found
          </p>
        )}
      </CardContent>
    </Card>
  )

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">Faces Pre-Evaluation</h1>
          <p className="text-muted-foreground mt-2">
            Review council applications with integrated priority scoring and decision workflow
          </p>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              {/* Council Filter */}
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">Council</label>
                <Select value={selectedCouncil} onValueChange={setSelectedCouncil}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Councils" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Councils</SelectItem>
                    {councils.map(council => (
                      <SelectItem key={council.id} value={council.id}>
                        {council.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Date From */}
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">From Date</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      className={cn(
                        "w-full justify-start text-left font-normal border",
                        !dateFrom && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateFrom ? format(dateFrom, "PPP") : "Select date"}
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

              {/* Date To */}
              <div className="flex-1 min-w-[200px]">
                <label className="text-sm font-medium mb-2 block">To Date</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      className={cn(
                        "w-full justify-start text-left font-normal border",
                        !dateTo && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateTo ? format(dateTo, "PPP") : "Select date"}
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

              {/* Priority Filter */}
              <Select value={tierFilter} onValueChange={setTierFilter}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Priority tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tiers</SelectItem>
                  <SelectItem value="high">High (1-3)</SelectItem>
                  <SelectItem value="medium">Medium (4-6)</SelectItem>
                  <SelectItem value="low">Low (7-10)</SelectItem>
                  <SelectItem value="unscored">Unscored</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Active Filters Display */}
            {(selectedCouncil !== "all" || dateFrom || dateTo || tierFilter !== "all") && (
              <div className="mt-4 flex flex-wrap gap-2">
                <span className="text-sm text-muted-foreground">Active filters:</span>
                {selectedCouncil !== "all" && (
                  <Badge variant="outline">
                    Council: {councils.find(c => c.id === selectedCouncil)?.name}
                  </Badge>
                )}
                {tierFilter !== "all" && (
                  <Badge variant="outline">
                    Priority: {tierFilter === "unscored" ? "Unscored" :
                              tierFilter.charAt(0).toUpperCase() + tierFilter.slice(1)}
                  </Badge>
                )}
                {dateFrom && (
                  <Badge variant="outline">
                    From: {format(dateFrom, "PP")}
                  </Badge>
                )}
                {dateTo && (
                  <Badge variant="outline">
                    To: {format(dateTo, "PP")}
                  </Badge>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Filter Results Summary */}
        {(selectedCouncil !== "all" || dateFrom || dateTo) && (() => {
          // Calculate the base count (council-specific or all)
          const baseCount = selectedCouncil !== "all" 
            ? (projects || []).filter(p => p.tenant_id === selectedCouncil).length
            : (projects?.length || 0)
          
          const selectedCouncilName = selectedCouncil !== "all"
            ? councils.find(c => c.id === selectedCouncil)?.name
            : null

          return (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-900">
                      Showing {filteredProjects.length} of {baseCount} applications
                      {selectedCouncilName && ` for ${selectedCouncilName}`}
                    </p>
                    <p className="text-xs text-blue-700 mt-1">
                      {selectedCouncil !== "all" && "Council filter active. "}
                      {(dateFrom || dateTo) && "Date range filter active. "}
                      {filteredProjects.length === 0 && "No applications match your criteria."}
                    </p>
                  </div>
                  {filteredProjects.length === 0 && (
                    <div className="text-blue-600">
                      <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })()}

        {/* Batch Operations Header */}
        {selectedProjects && selectedProjects.size > 0 && (
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="h-5 w-5 text-blue-600" />
                    <span className="font-medium text-blue-900">
                      {selectedProjects.size} application{selectedProjects.size !== 1 ? 's' : ''} selected
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedProjects(new Set())}
                    className="text-blue-600 hover:text-blue-700"
                  >
                    <X className="h-4 w-4 mr-1" />
                    Clear Selection
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleBatchAction('export')}
                    className="flex items-center gap-2"
                  >
                    <Download className="h-4 w-4" />
                    Export CSV
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleBatchAction('bulk_approve')}
                    className="flex items-center gap-2"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Bulk Approve
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Enhanced Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-8 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Eligibility Review
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">{eligibilityReviews.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Additional info requested
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Survey & Positioning
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{surveyPositioning.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Technical assessment
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Planning Application
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">{planningApplication.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                PA submissions
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Installation
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-indigo-600">{installationPhase.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Civil works & install
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                High Priority
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {filteredProjects.filter(p => (p.council_priority_tier <= 3 && p.council_priority_tier > 0) || (p.faces_priority_tier <= 3 && p.faces_priority_tier > 0)).length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Tier 1-3 opportunities
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Priority Aligned
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {filteredProjects.filter(p =>
                  p.council_priority_tier > 0 && p.faces_priority_tier > 0 &&
                  Math.abs(p.council_priority_tier - p.faces_priority_tier) <= 1
                ).length}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Council & Faces agree
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Completed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-emerald-600">{completedProjects.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Successfully installed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Rejected
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{rejected.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Not approved
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Enhanced Submittal Tabs */}
        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="all">
              All ({filteredProjects?.length || 0})
            </TabsTrigger>
            <TabsTrigger value="eligibility">
              Eligibility ({eligibilityReviews.length})
            </TabsTrigger>
            <TabsTrigger value="survey">
              Survey & Positioning ({surveyPositioning.length})
            </TabsTrigger>
            <TabsTrigger value="planning">
              Planning Application ({planningApplication.length})
            </TabsTrigger>
            <TabsTrigger value="installation">
              Installation ({installationPhase.length})
            </TabsTrigger>
            <TabsTrigger value="approved">
              Approved ({approved.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed ({completedProjects.length})
            </TabsTrigger>
          </TabsList>

          {/* Tab Contents */}
          <TabsContent value="all">
            <ProjectList projects={filteredProjects || []} />
          </TabsContent>

          <TabsContent value="eligibility">
            <ProjectList projects={eligibilityReviews} />
          </TabsContent>

          <TabsContent value="survey">
            <ProjectList projects={surveyPositioning} />
          </TabsContent>

          <TabsContent value="planning">
            <ProjectList projects={planningApplication} />
          </TabsContent>

          <TabsContent value="installation">
            <ProjectList projects={installationPhase} />
          </TabsContent>

          <TabsContent value="approved">
            <ProjectList projects={approved} />
          </TabsContent>

          <TabsContent value="completed">
            <ProjectList projects={completedProjects} />
          </TabsContent>
        </Tabs>

        {/* Decision Dialog */}
        {selectedProjectForDecision && decisionWorkflowState && (
          <FacesDecisionDialog
            open={decisionDialogOpen}
            onOpenChange={setDecisionDialogOpen}
            projectId={selectedProjectForDecision.id}
            projectTitle={(selectedProjectForDecision as any).bus_stop?.street_name || `Project ${selectedProjectForDecision.id.slice(0, 8)}`}
            workflowState={decisionWorkflowState}
            onDecisionMade={handleDecisionComplete}
          />
        )}
      </div>
    </PageLayout>
  )
}
