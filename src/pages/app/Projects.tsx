import * as React from "react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Calendar, X, Filter, AlertCircle, ArrowRight, CheckCircle2, Edit, Trash2 } from "lucide-react"
import { useTenant } from "@/hooks/useTenant"
import { useProjects, useDeleteProject } from "@/hooks/useProjects"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"
import { ProjectStatus } from "@/domain/entities/types"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-radix"

export default function Projects() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all")
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null)
  
  const { data: projects, isLoading, error, refetch } = useProjects(
    statusFilter !== "all" ? { status: statusFilter } : undefined
  )
  const deleteProject = useDeleteProject()
  
  const isFacesAdmin = currentTenant?.tenant_type === 'Faces'

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      DRAFT: "bg-gray-200 text-gray-800",
      ELIGIBILITY_SUBMITTED: "bg-gray-300 text-gray-900",
      SURVEY_RECEIVED: "bg-gray-400 text-white",
      COMPLETE: "bg-black text-white",
    }
    return colors[status] || "bg-gray-200 text-gray-800"
  }

  const filteredProjects = projects?.filter(project => {
    const busStopName = (project as any).bus_stop?.street_name || ''
    const busStopRef = (project as any).bus_stop?.tm_ref || ''
    const matchesSearch = searchQuery === "" || 
      busStopName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      busStopRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.id.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesSearch
  }) || []

  // Find projects that need action after Faces approval
  const facesApprovedProjects = projects?.filter(p => p.status === 'FACES_APPROVED') || []
  const needsInfoProjects = projects?.filter(p => p.status === 'ELIGIBILITY_REVIEW_REQUESTED') || []

  const handleClearFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
  }

  const hasActiveFilters = searchQuery !== "" || statusFilter !== "all"

  const handleDeleteClick = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation() // Prevent card click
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

  const handleEditClick = (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation() // Prevent card click
    navigate(`/app/projects/${projectId}/edit`)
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

  if (error) {
    return (
      <PageLayout>
        <ErrorState
          title="Failed to load projects"
          description={error.message}
          onRetry={() => refetch()}
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Action Required Alerts */}
        {facesApprovedProjects.length > 0 && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <AlertTitle className="text-green-900 font-semibold">
              {facesApprovedProjects.length} Application{facesApprovedProjects.length > 1 ? 's' : ''} Approved by Faces!
            </AlertTitle>
            <AlertDescription className="text-green-800">
              <div className="mt-2 space-y-2">
                <p className="font-medium">Next Step: Engage a surveyor to proceed with the application.</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {facesApprovedProjects.slice(0, 3).map((project) => (
                    <Button
                      key={project.id}
                      size="sm"
                      variant="secondary"
                      className="border-green-600 text-green-700 hover:bg-green-100 bg-white"
                      onClick={() => navigate(`/app/projects/${project.id}`)}
                    >
                      {(project as any).bus_stop?.street_name || `Bus Stop ${project.bus_stop_id.slice(0, 8)}`}
                      <ArrowRight className="h-3 w-3 ml-2" />
                    </Button>
                  ))}
                  {facesApprovedProjects.length > 3 && (
                    <span className="text-sm text-green-700 self-center">
                      +{facesApprovedProjects.length - 3} more
                    </span>
                  )}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {needsInfoProjects.length > 0 && (
          <Alert className="border-amber-200 bg-amber-50">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <AlertTitle className="text-amber-900 font-semibold">
              {needsInfoProjects.length} Application{needsInfoProjects.length > 1 ? 's' : ''} Require Additional Information
            </AlertTitle>
            <AlertDescription className="text-amber-800">
              <div className="mt-2 space-y-2">
                <p className="font-medium">Faces has requested more information for these applications.</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {needsInfoProjects.slice(0, 3).map((project) => (
                    <Button
                      key={project.id}
                      size="sm"
                      variant="secondary"
                      className="border-amber-600 text-amber-700 hover:bg-amber-100 bg-white"
                      onClick={() => navigate(`/app/projects/${project.id}`)}
                    >
                      {(project as any).bus_stop?.street_name || `Bus Stop ${project.bus_stop_id.slice(0, 8)}`}
                      <ArrowRight className="h-3 w-3 ml-2" />
                    </Button>
                  ))}
                  {needsInfoProjects.length > 3 && (
                    <span className="text-sm text-amber-700 self-center">
                      +{needsInfoProjects.length - 3} more
                    </span>
                  )}
                </div>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Applications</h1>
            <p className="text-muted-foreground mt-1">
              Manage bus shelter applications for {currentTenant?.tenant_name}
            </p>
          </div>
          <Button onClick={() => navigate("/app/projects/new")} className="gap-2">
            <Plus className="h-4 w-4" />
            New Application
          </Button>
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by bus stop ID or project ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as ProjectStatus | "all")}>
              <SelectTrigger className="w-[200px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="DRAFT">Draft</SelectItem>
                <SelectItem value="ELIGIBILITY_SUBMITTED">Eligibility Submitted</SelectItem>
                <SelectItem value="SURVEY_SCHEDULED">Survey Scheduled</SelectItem>
                <SelectItem value="SURVEY_RECEIVED">Survey Received</SelectItem>
                <SelectItem value="TM_PRECHECK">TM Precheck</SelectItem>
                <SelectItem value="IM_PRECHECK">IM Precheck</SelectItem>
                <SelectItem value="ENEMALTA_PRECHECK">Enemalta Precheck</SelectItem>
                <SelectItem value="DESIGN_IN_PROGRESS">Design in Progress</SelectItem>
                <SelectItem value="DNO_APPLICATION">DNO Application</SelectItem>
                <SelectItem value="DNO_APPROVAL">DNO Approval</SelectItem>
                <SelectItem value="INSTALLATION">Installation</SelectItem>
                <SelectItem value="COMPLETE">Complete</SelectItem>
                <SelectItem value="ON_HOLD">On Hold</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button variant="secondary" size="icon" onClick={handleClearFilters}>
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Projects Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => {
            const needsAction = project.status === 'FACES_APPROVED' || project.status === 'ELIGIBILITY_REVIEW_REQUESTED'
            const isApproved = project.status === 'FACES_APPROVED'
            
            return (
              <Card
                key={project.id}
                className={`cursor-pointer hover:shadow-lg transition-shadow ${
                  needsAction ? (isApproved ? 'border-green-300 border-2' : 'border-amber-300 border-2') : ''
                }`}
                onClick={() => navigate(`/app/projects/${project.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="text-lg">
                      {(project as any).bus_stop?.street_name || `Bus Stop ${project.bus_stop_id.slice(0, 8)}`}
                    </CardTitle>
                    <div className="flex items-center gap-2">
                      <Badge className={getStatusColor(project.status)}>
                        {project.status.replace(/_/g, " ")}
                      </Badge>
                      {isFacesAdmin && (
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={(e) => handleEditClick(e, project.id)}
                            title="Edit application"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={(e) => handleDeleteClick(e, project.id)}
                            title="Delete application"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">Bus Stop:</span>
                      {(project as any).bus_stop?.tm_ref || 'N/A'} - {(project as any).bus_stop?.locality || 'Unknown'}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">ID:</span>
                      <span className="text-xs font-mono">{project.id}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3 w-3" />
                      Created {new Date(project.created_at).toLocaleDateString()}
                    </div>
                    
                    {/* PA Malta Zoning Badges */}
                    {project.eligibility && typeof project.eligibility === 'object' && (project.eligibility as any).pa_zoning && (
                      <div className="flex flex-wrap gap-1 pt-2 border-t">
                        {(project.eligibility as any).pa_zoning.in_uca && (
                          <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                            UCA
                          </Badge>
                        )}
                        {(project.eligibility as any).pa_zoning.in_aca && (
                          <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                            ACA
                          </Badge>
                        )}
                        {(project.eligibility as any).pa_zoning.near_scheduled_property && (
                          <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">
                            Near Scheduled
                          </Badge>
                        )}
                        {(project.eligibility as any).pa_zoning.development_zone && 
                         (project.eligibility as any).pa_zoning.development_zone !== 'Unknown' && (
                          <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                            {(project.eligibility as any).pa_zoning.development_zone}
                          </Badge>
                        )}
                      </div>
                    )}
                    
                    {isApproved && (
                      <div className="flex items-center gap-2 text-green-700 font-medium mt-3 pt-3 border-t border-green-200">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="text-xs">Action Required: Engage Surveyor</span>
                      </div>
                    )}
                    {project.status === 'ELIGIBILITY_REVIEW_REQUESTED' && (
                      <div className="flex items-center gap-2 text-amber-700 font-medium mt-3 pt-3 border-t border-amber-200">
                        <AlertCircle className="h-4 w-4" />
                        <span className="text-xs">Action Required: Provide Info</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {filteredProjects.length === 0 && (
          <Card className="p-12">
            <div className="text-center">
              <p className="text-muted-foreground">No applications found</p>
            </div>
          </Card>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Application?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the application
              and all associated data including:
              <ul className="mt-2 ml-4 list-disc text-sm">
                <li>Application details and site information</li>
                <li>All uploaded documents</li>
                <li>Survey data and invitations</li>
                <li>Comments and activity history</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Application
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageLayout>
  )
}
