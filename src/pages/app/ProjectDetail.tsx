import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, FileText, Clock, Upload, RefreshCw, Download, MessageSquare, CheckCircle2, CheckSquare, Eye, EyeOff, ImageIcon, Zap } from "lucide-react"
import { useProject, useProjectTimeline, useTransitionProjectStatus, useDeleteProject, useSurveyorInvitation } from "@/hooks/useProjects"
import { useProjectDocuments } from "@/hooks/useDocuments"
import { useDocumentUpload, useDocumentDownload } from "@/hooks/useDocumentUpload"
import { useProjectActivityLog } from "@/hooks/useActivityLog"
import { useProjectComments } from "@/hooks/useComments"
import { useSiteIntelligence } from "@/hooks/useIntelligence"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"
import { StatusTransitionDialog } from "@/components/project/StatusTransitionDialog"
import { EligibilityReviewDialog } from "@/components/project/EligibilityReviewDialog"
import { SurveyorInviteDialog } from "@/components/project/SurveyorInviteDialog"
import { SurveyUploadDialog } from "@/components/project/SurveyUploadDialog"
import { SurveyInvitationStatus } from "@/components/project/SurveyInvitationStatus"
import { ExtensionRequestCard } from "@/components/project/ExtensionRequestCard"
import { TechnicalPackPrepareDialog } from "@/components/project/TechnicalPackPrepareDialog"
import { ArchitectInvitationStatus } from "@/components/project/ArchitectInvitationStatus"
import { PADraftEvaluationCard } from "@/components/project/PADraftEvaluationCard"
import { DNOApplicationDialog } from "@/components/project/DNOApplicationDialog"
import { InstallationScheduleDialog } from "@/components/project/InstallationScheduleDialog"
import { InstallationProgressCard } from "@/components/project/InstallationProgressCard"
import { CompletionChecklistDialog } from "@/components/project/CompletionChecklistDialog"
import { MilestoneProgressBar } from "@/components/project/MilestoneProgressBar"
import { DocumentUploadDialog } from "@/components/project/DocumentUploadDialog"
import { DocumentsSection } from "@/components/project/DocumentsSection"
import { AddCommentDialog } from "@/components/project/AddCommentDialog"
import { ActivityTimeline } from "@/components/project/ActivityTimeline"
import { TimelineHierarchy } from "@/components/project/TimelineHierarchy"
import { CommentsSection } from "@/components/project/CommentsSection"
import { ProjectReminders } from "@/components/project/ProjectReminders"
import { PAZoningInfo } from "@/components/project/PAZoningInfo"
import { SiteIntelligenceCard } from "@/components/intelligence"
import { useToast } from "@/hooks/use-toast"
import { ProjectStatus, DocumentCategory } from "@/domain/entities/types"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "@/hooks/useTenant"
import { useAuth } from "@/hooks/useAuth"
import { ProjectRepository } from "@/infra/repositories/ProjectRepository"

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const [statusDialogOpen, setStatusDialogOpen] = React.useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false)
  const [eligibilityReviewDialogOpen, setEligibilityReviewDialogOpen] = React.useState(false)
  const [surveyUploadDialogOpen, setSurveyUploadDialogOpen] = React.useState(false)
  const [surveyorInviteDialogOpen, setSurveyorInviteDialogOpen] = React.useState(false)
  const [technicalPackDialogOpen, setTechnicalPackDialogOpen] = React.useState(false)
  const [dnoApplicationDialogOpen, setDNOApplicationDialogOpen] = React.useState(false)
  const [installationScheduleDialogOpen, setInstallationScheduleDialogOpen] = React.useState(false)
  const [completionChecklistDialogOpen, setCompletionChecklistDialogOpen] = React.useState(false)
  const [commentDialogOpen, setCommentDialogOpen] = React.useState(false)
  const [replyToEntryId, setReplyToEntryId] = React.useState<string | undefined>()
  const [contextReferenceId, setContextReferenceId] = React.useState<string | undefined>()
  const [contextReferenceType, setContextReferenceType] = React.useState<'status_change' | 'activity' | 'document' | 'standalone'>('standalone')
  const [photoUrls, setPhotoUrls] = React.useState<Record<string, string>>({})
  const [useHierarchicalView, setUseHierarchicalView] = React.useState(true)
  
  const { data: project, isLoading, error, refetch } = useProject(id)
  const { data: timeline, isLoading: timelineLoading, error: timelineError } = useProjectTimeline(id)
  const { data: documents, refetch: refetchDocuments } = useProjectDocuments(id)
  const { data: activityLog, isLoading: activityLogLoading, error: activityLogError } = useProjectActivityLog(id)
  const { data: comments, isLoading: commentsLoading, error: commentsError } = useProjectComments(id)
  const { data: surveyorInvitation } = useSurveyorInvitation(id)
  const { data: intelligence, isLoading: intelligenceLoading } = useSiteIntelligence((project as any)?.bus_stop_id)
  const transitionStatus = useTransitionProjectStatus()
  const uploadDocument = useDocumentUpload()
  const downloadDocument = useDocumentDownload()
  const { currentTenant } = useTenant()
  const { user } = useAuth()
  const deleteProject = useDeleteProject()

  // Get available tenants for task assignment
  const [availableTenants, setAvailableTenants] = React.useState<Array<{ id: string; name: string; type: string }>>([])
  
  React.useEffect(() => {
    const fetchTenants = async () => {
      if (!project) return
      
      const tenants: Array<{ id: string; name: string; type: string }> = []
      
      // Add project's council tenant
      if (project.tenant_id) {
        const { data: councilTenant } = await supabase
          .from('tenants')
          .select('id, name, type')
          .eq('id', project.tenant_id)
          .single()
        
        if (councilTenant) {
          tenants.push(councilTenant)
        }
      }
      
      // Add Faces tenant
      const { data: facesTenant } = await supabase
        .from('tenants')
        .select('id, name, type')
        .eq('type', 'Faces')
        .limit(1)
        .single()
      
      if (facesTenant && facesTenant.id !== project.tenant_id) {
        tenants.push(facesTenant)
      }
      
      setAvailableTenants(tenants)
    }
    
    fetchTenants()
  }, [project])

  // Load photo URLs when documents change
  React.useEffect(() => {
    const loadPhotoUrls = async () => {
      if (documents) {
        const photos = documents.filter(doc => doc.category === 'photos')
        const urls: Record<string, string> = {}

        for (const photo of photos) {
          try {
            // Try signed URL first (works for private buckets)
            const signedUrlResult = await supabase.storage
              .from('project-documents')
              .createSignedUrl(photo.file_path, 3600) // 1 hour expiry

            if (signedUrlResult.data?.signedUrl) {
              urls[photo.id] = signedUrlResult.data.signedUrl
            } else {
              // Fallback to public URL
              const { data } = supabase.storage
                .from('project-documents')
                .getPublicUrl(photo.file_path)
              urls[photo.id] = data.publicUrl
            }
          } catch (error) {
            console.error('Failed to get photo URL for:', photo.file_name, error)
            // Fallback to manual URL construction
            urls[photo.id] = `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/project-documents/${photo.file_path}`
          }
        }

        setPhotoUrls(urls)
      }
    }

    loadPhotoUrls()
  }, [documents])

  const handleEligibilityReview = async (action: 'approve' | 'reject' | 'request_info', notes?: string, newPriority?: number) => {
    if (!id || !project || !user || !currentTenant) return

    // Update priority if changed
    if (newPriority !== undefined && project.eligibility && typeof project.eligibility === 'object') {
      try {
        const repo = new ProjectRepository({
          userId: user.id,
          tenantId: currentTenant.tenant_id,
          role: currentTenant.role as any,
        })

        // Update the eligibility data with new priority
        const updatedEligibility = {
          ...project.eligibility,
          priority: newPriority
        }

        await repo.update(id, { eligibility: updatedEligibility }, project.version)
        
        toast({
          title: "Priority updated",
          description: `Priority classification changed to ${newPriority}`,
        })
      } catch (error) {
        toast({
          title: "Failed to update priority",
          description: error instanceof Error ? error.message : "An error occurred",
          variant: "destructive",
        })
        return
      }
    }

    // Determine new status based on action
    let newStatus: ProjectStatus
    switch (action) {
      case 'approve':
        newStatus = 'FACES_APPROVED'
        break
      case 'reject':
        newStatus = 'FACES_REJECTED'
        break
      case 'request_info':
        newStatus = 'ELIGIBILITY_REVIEW_REQUESTED'
        break
    }

    await handleStatusTransition(newStatus, notes)
  }

  const handleStatusTransition = async (newStatus: ProjectStatus, notes?: string) => {
    if (!id) return
    
    try {
      await transitionStatus.mutateAsync({ projectId: id, newStatus, notes })
      toast({
        title: "Status updated",
        description: `Project status changed to ${newStatus.replace(/_/g, " ")}`,
      })
      refetch()
    } catch (error) {
      toast({
        title: "Failed to update status",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
    }
  }

  const handleSurveyorInvite = async (surveyorEmail: string, additionalNotes: string) => {
    if (!id || !user) return

    try {
      // Create surveyor invitation
      const { data, error } = await supabase.rpc('create_surveyor_invitation', {
        project_id: id,
        surveyor_email: surveyorEmail,
        additional_notes: additionalNotes,
        invited_by: user.id
      })

      if (error) throw error

      // Transition status to SURVEY_REQUESTED
      await handleStatusTransition('SURVEY_REQUESTED', `Survey request sent to ${surveyorEmail}`)

      toast({
        title: "Survey request sent",
        description: `Invitation sent to ${surveyorEmail} with secure upload link`,
      })

      // TODO: Send email to surveyor with invitation link
      // This would be handled by a Supabase Edge Function

    } catch (error) {
      toast({
        title: "Failed to send survey request",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
      throw error
    }
  }

  const handleSurveyUpload = async (files: {[key: string]: File}, photos: File[], notes: string) => {
    if (!id) return

    try {
      // Upload all CAD drawings
      for (const [category, file] of Object.entries(files)) {
        const docCategory = category === 'survey_report' ? 'survey_pdf' : 'survey_cad'
        await uploadDocument.mutateAsync({
          projectId: id,
          file: file,
          category: docCategory as any,
        })
      }

      // Upload all photos
      for (const photo of photos) {
        await uploadDocument.mutateAsync({
          projectId: id,
          file: photo,
          category: 'photos' as any,
        })
      }

      // Transition status to SURVEY_COMPLETED and submit to Faces
      await handleStatusTransition('SURVEY_COMPLETED', notes || 'Site survey completed and uploaded')

      toast({
        title: "Survey uploaded successfully",
        description: "Survey has been submitted to Faces for positioning",
      })

      refetchDocuments()
    } catch (error) {
      toast({
        title: "Failed to upload survey",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive",
      })
      throw error
    }
  }

  const handleDocumentUpload = async (file: File, category: DocumentCategory) => {
    if (!id) return
    
    try {
      await uploadDocument.mutateAsync({ file, projectId: id, category })
      toast({
        title: "Document uploaded",
        description: "Document has been uploaded successfully",
      })
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload document",
        variant: "destructive",
      })
      throw error
    }
  }

  const handleDocumentDownload = async (filePath: string, fileName: string) => {
    try {
      const blob = await downloadDocument.mutateAsync(filePath)
      
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      toast({
        title: "Download started",
        description: `Downloading ${fileName}`,
      })
    } catch (error) {
      toast({
        title: "Download failed",
        description: error instanceof Error ? error.message : "Failed to download file",
        variant: "destructive",
      })
    }
  }

  const handlePhotoUpload = async (file: File) => {
    if (!id) return

    console.log('📤 Starting photo upload from ProjectDetail:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
      projectId: id,
      userId: user?.id,
      tenantId: currentTenant?.tenant_id,
      tenantType: currentTenant?.tenant_type,
      userRole: currentTenant?.role
    });

    try {
      const result = await uploadDocument.mutateAsync({ file, projectId: id, category: 'photos' })
      
      // If this is the first photo and preliminary_photo_id is not set, set it
      if (result?.id && !project?.preliminary_photo_id) {
        await supabase
          .from('projects')
          .update({ preliminary_photo_id: result.id })
          .eq('id', id);
        console.log('✅ Set preliminary_photo_id:', result.id);
      }
      
      toast({
        title: "Photo uploaded",
        description: "Site photo has been uploaded successfully",
      })
      refetchDocuments() // Refresh documents list
      refetch() // Refresh project to get updated preliminary_photo_id
    } catch (error) {
      toast({
        title: "Upload failed",
        description: error instanceof Error ? error.message : "Failed to upload photo",
        variant: "destructive",
      })
      throw error
    }
  }

  const getPhotoUrl = async (filePath: string) => {
    const { data } = supabase.storage
      .from('project-documents')
      .getPublicUrl(filePath)
    return data.publicUrl
  }

  const handleDelete = async () => {
    if (!id) return

    try {
      await deleteProject.mutateAsync(id)
      toast({
        title: "Application deleted",
        description: "The application has been permanently deleted",
      })
      navigate("/app/projects")
    } catch (error) {
      toast({
        title: "Delete failed",
        description: error instanceof Error ? error.message : "Failed to delete application",
        variant: "destructive",
      })
    }
  }

  // Show loading state while data is being fetched or if prerequisites aren't met
  if (!id || !currentTenant || !user || isLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

  // Only show error after loading is complete and we have all prerequisites
  if (error || !project) {
    return (
      <PageLayout>
        <ErrorState
          title="Failed to load project"
          description={error?.message || "Project not found"}
          onRetry={() => navigate("/app/projects")}
          retryLabel="Back to Projects"
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/app/projects")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex-1">
              <h1 className="text-3xl font-bold">{(project as any).bus_stop?.street_name || `Application ${project.id.slice(0, 8)}`}</h1>
              <p className="text-muted-foreground mt-1">
                Bus Stop: {(project as any).bus_stop?.tm_ref || 'N/A'} - {(project as any).bus_stop?.locality || 'Unknown'}
              </p>
            </div>
            <Badge className="bg-gray-400 text-white">
              {project.status.replace(/_/g, " ")}
            </Badge>
          </div>

          {/* Milestone Progress Bar */}
          <Card className="bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardContent className="py-4">
              <MilestoneProgressBar
                status={project.status}
                showLabels={true}
                interactive={false}
                dates={{
                  applicationDate: project.created_at,
                  surveyCompletedDate: project.survey_requested_date,
                  paApprovedDate: project.planning_submitted_date,
                  completedDate: project.completed_at
                }}
              />
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Reminders */}
            <ProjectReminders project={project} />

            {/* Project Details */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Application Details</CardTitle>
                  {project.status === 'DRAFT' && (
                    <div className="flex gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => navigate(`/app/projects/${project.id}/edit`)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                        onClick={() => setDeleteDialogOpen(true)}
                      >
                        Delete
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <p className="font-medium">{project.status}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Created</p>
                    <p className="font-medium flex items-center gap-2">
                      <Clock className="h-4 w-4" />
                      {new Date(project.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <Separator />
                {project.eligibility && typeof project.eligibility === 'object' && 'latitude' in project.eligibility && (
                  <div>
                    <h4 className="font-semibold mb-3">Site Details</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Address Information */}
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Street Name</p>
                        <p className="font-medium">{(project.eligibility as any).street_name}</p>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Locality</p>
                        <p className="font-medium">{(project.eligibility as any).locality}</p>
                      </div>

                      {/* Coordinates with Google Maps link */}
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Latitude</p>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{(project.eligibility as any).latitude}°</p>
                          <a
                            href={`https://www.google.com/maps?q=${(project.eligibility as any).latitude},${(project.eligibility as any).longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:text-blue-800 text-sm underline"
                          >
                            View on Google Maps ↗
                          </a>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <p className="text-sm text-muted-foreground">Longitude</p>
                        <p className="font-medium">{(project.eligibility as any).longitude}°</p>
                      </div>

                      {/* Priority with explanation */}
                      <div className="space-y-2 md:col-span-2">
                        <p className="text-sm text-muted-foreground">Priority Classification</p>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">Priority {(project.eligibility as any).priority}</p>
                          <button
                            onClick={() => {
                              const priorityDescriptions = {
                                1: "Priority 1 - High: Critical location requiring immediate attention. High traffic areas, safety concerns, or locations with significant community impact.",
                                2: "Priority 2 - Medium-High: Important location with moderate traffic or community needs. Should be addressed within the next planning cycle.",
                                3: "Priority 3 - Medium: Standard priority location. Will be considered in regular planning processes.",
                                4: "Priority 4 - Medium-Low: Lower priority location. May be deferred or considered in future planning cycles.",
                                5: "Priority 5 - Low: Lowest priority location. Long-term consideration only."
                              };
                              const description = priorityDescriptions[(project.eligibility as any).priority as keyof typeof priorityDescriptions] || "Priority level description not available.";
                              toast({
                                title: `Priority ${(project.eligibility as any).priority} Explanation`,
                                description: description,
                                duration: 8000,
                              });
                            }}
                            className="text-blue-600 hover:text-blue-800 text-sm underline"
                          >
                            What does this mean?
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* PA Malta Zoning Information */}
                    {(project.eligibility as any).pa_zoning && (
                      <>
                        <Separator className="my-4" />
                        <PAZoningInfo zoningData={(project.eligibility as any).pa_zoning} showDetails={true} />
                      </>
                    )}
                  </div>
                )}

                {/* Show raw JSON for non-site-details eligibility data */}
                {project.eligibility && (typeof project.eligibility !== 'object' || !('latitude' in project.eligibility)) && (
                  <div>
                    <h4 className="font-semibold mb-2">Eligibility Data</h4>
                    <pre className="text-sm bg-muted p-3 rounded-md overflow-auto">
                      {JSON.stringify(project.eligibility, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Location Intelligence */}
            {intelligence && !intelligenceLoading && (
              <SiteIntelligenceCard 
                intelligence={intelligence}
                showDetails={true}
              />
            )}

            {/* Site Photo */}
            <Card>
              <CardHeader>
                <CardTitle>Site Photo</CardTitle>
                <CardDescription>
                  Upload a photo of the proposed site for preliminary evaluation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div>
                  <h4 className="font-semibold mb-3">Site Photo</h4>
                  {documents && documents.filter(doc => doc.category === 'photos').length > 0 ? (
                    <div className="space-y-3">
                      {(() => {
                        // Find the preliminary photo if reference exists, otherwise use the oldest photo
                        const photos = documents.filter(doc => doc.category === 'photos');
                        const preliminaryPhoto = project?.preliminary_photo_id
                          ? photos.find(p => p.id === project.preliminary_photo_id)
                          : photos.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())[0];
                        
                        if (!preliminaryPhoto) return null;
                        
                        return (
                          <div key={preliminaryPhoto.id} className="border rounded-lg p-4 bg-gray-50">
                            <div className="flex items-start gap-4">
                              {/* Image Preview */}
                              <div className="flex-shrink-0">
                                <img
                                  src={photoUrls[preliminaryPhoto.id] || `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/project-documents/${preliminaryPhoto.file_path}`}
                                  alt="Site photo preview"
                                  className="w-20 h-20 object-cover rounded-lg border bg-white"
                                  onError={(e) => {
                                    console.error('❌ Image failed to load:', {
                                      fileName: preliminaryPhoto.file_name,
                                      filePath: preliminaryPhoto.file_path,
                                      fullUrl: photoUrls[preliminaryPhoto.id] || `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/project-documents/${preliminaryPhoto.file_path}`,
                                      supabaseUrl: import.meta.env.VITE_SUPABASE_URL
                                    });
                                  }}
                                  onLoad={() => {
                                    console.log('✅ Image loaded successfully:', {
                                      fileName: preliminaryPhoto.file_name,
                                      filePath: preliminaryPhoto.file_path,
                                      fullUrl: photoUrls[preliminaryPhoto.id]
                                    });
                                  }}
                                />
                              </div>

                              {/* Photo Details */}
                              <div className="flex-1">
                                <p className="font-medium text-sm">{preliminaryPhoto.file_name}</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {(preliminaryPhoto.file_size_bytes / 1024).toFixed(1)} KB • 
                                  Uploaded {new Date(preliminaryPhoto.created_at).toLocaleDateString()}
                                  {project?.preliminary_photo_id === preliminaryPhoto.id && (
                                    <span className="ml-2 text-blue-600 font-medium">
                                      (Preliminary Photo)
                                    </span>
                                  )}
                                </p>
                              </div>

                              {/* View Full Size Button */}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  const url = photoUrls[preliminaryPhoto.id] || `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/project-documents/${preliminaryPhoto.file_path}`;
                                  window.open(url, '_blank');
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ) : (
                    <div
                      className="border rounded-lg p-4 bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => document.getElementById('photo-upload-input')?.click()}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                          <span className="text-gray-500 text-xs">📷</span>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-muted-foreground">No site photo uploaded</p>
                          <p className="text-xs text-muted-foreground">Click to upload photo for preliminary evaluation</p>
                        </div>
                        <Upload className="h-4 w-4 text-gray-400" />
                      </div>

                      {/* Hidden file input */}
                      <input
                        id="photo-upload-input"
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            // Validate file size (max 10MB)
                            if (file.size > 10 * 1024 * 1024) {
                              toast({
                                title: "File too large",
                                description: "Please select a photo smaller than 10MB",
                                variant: "destructive",
                              })
                              return
                            }
                            // Validate file type
                            if (!file.type.startsWith('image/')) {
                              toast({
                                title: "Invalid file type",
                                description: "Please select an image file",
                                variant: "destructive",
                              })
                              return
                            }

                            // Upload the photo
                            handlePhotoUpload(file)

                            // Reset input
                            e.target.value = ''
                          }
                        }}
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Submit for Evaluation - Only show when photo is uploaded and status is DRAFT */}
            {project.status === 'DRAFT' && documents && documents.some(doc => doc.category === 'photos') && (
              <Card>
                <CardHeader>
                  <CardTitle>Submit for Evaluation</CardTitle>
                  <CardDescription>
                    Submit your application to Faces for preliminary evaluation
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <h4 className="font-medium text-blue-900 mb-2">Ready for Submission</h4>
                      <ul className="text-sm text-blue-800 space-y-1">
                        <li>• Site photo uploaded ✅</li>
                        <li>• Site details confirmed ✅</li>
                        <li>• Application ready for Faces evaluation ✅</li>
                      </ul>
                    </div>
                    <Button
                      onClick={() => handleStatusTransition('AWAITING_FACES_APPROVAL', 'Application submitted for Faces preliminary evaluation')}
                      className="w-full"
                    >
                      Submit for Evaluation
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Upload Survey - Only show when Faces has approved */}
            {project.status === 'FACES_APPROVED' && currentTenant?.tenant_type !== 'Faces' && (
              <Card className="border-green-300 border-2">
                <CardHeader>
                  <CardTitle className="text-green-900">✅ Application Approved!</CardTitle>
                  <CardDescription>
                    Your preliminary application has been approved by Faces. Next step: Commission a site surveyor.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                      <h4 className="font-medium text-green-900 mb-2">Next Steps</h4>
                      <ol className="text-sm text-green-800 space-y-2">
                        <li>1. Commission a qualified site surveyor</li>
                        <li>2. Surveyor conducts site survey and measurements</li>
                        <li>3. Receive CAD file (.dwg, .dxf, or .dwf) and PDF report</li>
                        <li>4. Upload survey documents below</li>
                        <li>5. Survey will be submitted to Faces for positioning</li>
                      </ol>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="flex flex-col space-y-2">
                        <h4 className="font-medium text-gray-900">Option 1: Invite Surveyor</h4>
                        <p className="text-sm text-gray-600 flex-1">
                          Send an email invitation with secure upload link. Surveyor can upload directly to the platform.
                        </p>
                        <Button
                          onClick={() => setSurveyorInviteDialogOpen(true)}
                          className="w-full bg-blue-600 hover:bg-blue-700"
                        >
                          Invite Surveyor
                        </Button>
                      </div>

                      <div className="flex flex-col space-y-2">
                        <h4 className="font-medium text-gray-900">Option 2: Upload Survey</h4>
                        <p className="text-sm text-gray-600 flex-1">
                          If you already have the survey files, upload them directly.
                        </p>
                        <Button
                          onClick={() => setSurveyUploadDialogOpen(true)}
                          variant="secondary"
                          className="w-full border-green-600 text-green-700 hover:bg-green-50 bg-white"
                        >
                          Upload Survey
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Survey Invitation Status - Show when survey is requested or completed */}
            {(project.status === 'SURVEY_REQUESTED' || project.status === 'SURVEY_COMPLETED') && (
              <SurveyInvitationStatus
                invitation={surveyorInvitation ? {
                  id: surveyorInvitation.id,
                  status: surveyorInvitation.status as 'pending' | 'accessed' | 'submitted' | 'expired',
                  invited_at: surveyorInvitation.invited_at || surveyorInvitation.created_at,
                  expires_at: surveyorInvitation.expires_at,
                  accessed_at: surveyorInvitation.accessed_at,
                  submitted_at: surveyorInvitation.survey_submitted_at,
                  surveyor_email: surveyorInvitation.surveyor_email,
                } : null}
                projectId={project.id}
                onResendInvitation={() => setSurveyorInviteDialogOpen(true)}
                onCancelInvitation={() => {
                  // TODO: Implement cancel invitation
                  console.log('Cancel invitation')
                }}
                onViewSurvey={() => {
                  // TODO: Navigate to survey data view
                  console.log('View survey')
                }}
                onViewEvaluation={() => navigate(`/app/projects/${project.id}/survey-evaluation`)}
              />
            )}

            {/* Extension Requests - Show when there are pending extension requests */}
            {/* TODO: Add extension requests section */}

            {/* Architect Invitation Status - Show when architect is invited or working */}
            {project.architect_invitation_id && (
              <ArchitectInvitationStatus
                projectId={project.id}
                onResendInvitation={() => {
                  toast({
                    title: "Resend Invitation",
                    description: "Architect invitation resent successfully",
                  })
                }}
                onCancelInvitation={() => {
                  toast({
                    title: "Cancel Invitation",
                    description: "Architect invitation cancelled",
                  })
                }}
                onViewSubmission={() => {
                  toast({
                    title: "View Submission",
                    description: "Navigate to architect submission",
                  })
                }}
              />
            )}

            {/* PA Draft Evaluation - Show when architect has submitted draft */}
            {project.architect_invitation_id && project.status === 'ARCHITECT_DRAFT_SUBMITTED' && (
              <PADraftEvaluationCard
                projectId={project.id}
                architectInvitationId={project.architect_invitation_id}
                onEvaluationComplete={() => {
                  refetch()
                  toast({
                    title: "Evaluation Complete",
                    description: "PA draft evaluation has been submitted",
                  })
                }}
              />
            )}

            {/* Installation Progress - Show when installation is scheduled or in progress */}
            {(project.status === 'INSTALL_SCHEDULED' || 
              project.status === 'INSTALL_IN_PROGRESS' || 
              project.status === 'INSTALLED') && (
              <InstallationProgressCard
                projectId={project.id}
                onProgressUpdate={() => refetch()}
              />
            )}

            {/* Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
                <CardDescription>Update application status or upload documents</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-4">
                {currentTenant?.tenant_type === 'Faces' ? (
                  <>
                    <Button 
                      variant="secondary"
                      onClick={() => setEligibilityReviewDialogOpen(true)}
                      className="gap-2"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Review Application
                    </Button>
                    {project.status === 'SURVEY_COMPLETED' && (
                      <>
                        <Button
                          variant="default"
                          onClick={() => navigate(`/app/projects/${project.id}/survey-evaluation`)}
                          className="gap-2 bg-blue-600 hover:bg-blue-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Site Evaluation
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setTechnicalPackDialogOpen(true)}
                          className="gap-2"
                        >
                          <FileText className="h-4 w-4" />
                          Prepare Technical Pack
                        </Button>
                      </>
                    )}
                    {(project.status === 'PA_APPROVED' || project.status === 'PA_APPROVED_WITH_CONDITIONS') && (
                      <>
                        <Button
                          variant="secondary"
                          onClick={() => setDNOApplicationDialogOpen(true)}
                          className="gap-2"
                        >
                          <Zap className="h-4 w-4" />
                          DNO Application
                        </Button>
                        <Button
                          variant="secondary"
                          onClick={() => setInstallationScheduleDialogOpen(true)}
                          className="gap-2"
                        >
                          <Calendar className="h-4 w-4" />
                          Schedule Installation
                        </Button>
                      </>
                    )}
                    {project.status === 'INSTALLED' && (
                      <Button
                        variant="default"
                        onClick={() => setCompletionChecklistDialogOpen(true)}
                        className="gap-2 bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Complete Project
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <Button onClick={() => setStatusDialogOpen(true)} className="gap-2">
                      <RefreshCw className="h-4 w-4" />
                      Update Status
                    </Button>
                    <Button variant="secondary" onClick={() => setUploadDialogOpen(true)} className="gap-2">
                      <Upload className="h-4 w-4" />
                      Upload Document
                    </Button>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            {/* Upload Button */}
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setUploadDialogOpen(true)} className="gap-2">
                <Upload className="h-4 w-4" />
                Upload Document
              </Button>
            </div>

            {/* Organized Documents Section */}
            {documents && documents.length > 0 ? (
              <DocumentsSection
                documents={documents}
                onDownload={handleDocumentDownload}
                isDownloading={downloadDocument.isPending}
              />
            ) : (
              <Card>
                <CardContent className="py-12">
                  <div className="text-center">
                    <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No documents uploaded yet</p>
                    <Button 
                      size="sm" 
                      onClick={() => setUploadDialogOpen(true)} 
                      className="gap-2 mt-4"
                    >
                      <Upload className="h-4 w-4" />
                      Upload First Document
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Application History</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      Complete timeline of status changes, activities, and comments
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setUseHierarchicalView(!useHierarchicalView)}
                  >
                    {useHierarchicalView ? 'Flat View' : 'Grouped View'}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {timelineLoading || activityLogLoading || commentsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <LoadingSpinner size="md" />
                    <span className="ml-2 text-muted-foreground">Loading history...</span>
                  </div>
                ) : timelineError || activityLogError ? (
                  <div className="text-center py-8">
                    <p className="text-red-600">Error loading history</p>
                    <p className="text-sm text-muted-foreground mt-2">
                      {timelineError?.message || activityLogError?.message}
                    </p>
                  </div>
                ) : useHierarchicalView ? (
                  <TimelineHierarchy activities={activityLog || []} />
                ) : (() => {
                  // Merge timeline and activity log
                  const timelineEntries = (timeline || []).map(entry => ({
                    id: entry.id,
                    type: 'status' as const,
                    timestamp: new Date(entry.created_at),
                    title: entry.status_to.replace(/_/g, " "),
                    description: entry.notes || undefined,
                    icon: 'status' as const,
                    userEmail: (entry as any).user?.email || 'Unknown user',
                    tenantName: (entry as any).tenant?.name || 'Unknown tenant',
                    tenantType: (entry as any).tenant?.type || 'Unknown',
                  }));

                  const activityEntries = (activityLog || []).map(activity => ({
                    id: activity.id,
                    type: 'activity' as const,
                    timestamp: new Date(activity.created_at),
                    title: activity.action === 'created' && activity.entity_type === 'document' 
                      ? 'Document uploaded'
                      : activity.action === 'updated' && activity.entity_type === 'project'
                      ? 'Application updated'
                      : `${activity.action} ${activity.entity_type}`,
                    description: activity.changes && typeof activity.changes === 'object' && 'status' in activity.changes
                      ? `Status changed from ${(activity.changes as any).status.from?.replace(/_/g, " ") || "N/A"} to ${(activity.changes as any).status.to?.replace(/_/g, " ")}`
                      : undefined,
                    icon: activity.entity_type === 'document' ? 'document' : 'activity',
                    userEmail: (activity as any).user?.email || 'Unknown user',
                    tenantName: (activity as any).tenant?.name || 'Unknown tenant',
                    tenantType: (activity as any).tenant?.type || 'Unknown',
                  }));

                  // Recursive function to build reply tree
                  const buildReplyTree = (parentId: string): any[] => {
                    return (comments || [])
                      .filter(reply => reply.parent_comment_id === parentId)
                      .map(reply => ({
                        id: reply.id,
                        timestamp: new Date(reply.created_at),
                        description: reply.comment_text,
                        userEmail: (reply as any).user?.email || 'Unknown user',
                        tenantName: (reply as any).tenant?.name || 'Unknown tenant',
                        tenantType: (reply as any).tenant?.type || 'Unknown',
                        // Task information
                        isTask: reply.is_task,
                        taskStatus: reply.task_status,
                        commentType: reply.comment_type,
                        assignedTenant: (reply as any).assigned_tenant,
                        dueDate: reply.due_date,
                        visibility: reply.visibility,
                        replies: buildReplyTree(reply.id) // Recursively get replies to this reply
                      }));
                  };

                  // Group comments by what they're about
                  // For now, we'll show standalone comments/tasks as top-level entries
                  // Comments created via "Comment" button will appear nested under their entries
                  const commentEntries = (comments || [])
                    .filter(comment => !comment.parent_comment_id) // Only top-level comments
                    .map(comment => ({
                      id: comment.id,
                      type: comment.is_task ? 'task' as const : 'comment' as const,
                      timestamp: new Date(comment.created_at),
                      title: comment.is_task ? 'Task' : 'Comment',
                      description: comment.comment_text,
                      icon: comment.is_task ? 'task' : 'comment',
                      userEmail: (comment as any).user?.email || 'Unknown user',
                      tenantName: (comment as any).tenant?.name || 'Unknown tenant',
                      tenantType: (comment as any).tenant?.type || 'Unknown',
                      visibility: comment.visibility,
                      requiresResponse: comment.requires_response,
                      isTask: comment.is_task,
                      taskStatus: comment.task_status,
                      assignedTenant: (comment as any).assigned_tenant,
                      commentType: comment.comment_type,
                      contextReferenceId: comment.context_reference_id,
                      contextReferenceType: comment.context_reference_type,
                      dueDate: comment.due_date,
                      replies: buildReplyTree(comment.id) // Get all nested replies recursively
                    }));

                  // Combine timeline and activity entries
                  const baseEntries = [...timelineEntries, ...activityEntries];
                  
                  // Attach comments to their related entries based on context_reference_id
                  const entriesWithComments = baseEntries.map(entry => {
                    const relatedComments = commentEntries.filter(comment => {
                      return (comment as any).contextReferenceId === entry.id;
                    });
                    
                    return {
                      ...entry,
                      comments: relatedComments
                    };
                  });
                  
                  // Get standalone comments (not related to any entry)
                  const standaloneComments = commentEntries.filter(comment => {
                    return !(comment as any).contextReferenceId || (comment as any).contextReferenceType === 'standalone';
                  });

                  // Combine all entries and sort by timestamp (newest first)
                  const allEntries = [...entriesWithComments, ...standaloneComments]
                    .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

                  if (allEntries.length === 0) {
                    return (
                      <p className="text-center text-muted-foreground py-8">No history yet</p>
                    );
                  }

                  return (
                    <div className="space-y-4">
                      {allEntries.map((entry, index) => (
                        <div key={entry.id} className="flex gap-4">
                          <div className="flex flex-col items-center">
                            <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                              entry.type === 'status' 
                                ? 'bg-blue-100 text-blue-600' 
                                : entry.type === 'task'
                                ? 'bg-orange-100 text-orange-600'
                                : entry.type === 'comment'
                                ? 'bg-purple-100 text-purple-600'
                                : entry.icon === 'document'
                                ? 'bg-green-100 text-green-600'
                                : 'bg-gray-100 text-gray-600'
                            }`}>
                              {entry.type === 'status' ? (
                                <RefreshCw className="h-4 w-4" />
                              ) : entry.type === 'task' ? (
                                <CheckSquare className="h-4 w-4" />
                              ) : entry.type === 'comment' ? (
                                <MessageSquare className="h-4 w-4" />
                              ) : entry.icon === 'document' ? (
                                <Upload className="h-4 w-4" />
                              ) : (
                                <FileText className="h-4 w-4" />
                              )}
                            </div>
                            {index < allEntries.length - 1 && (
                              <div className="w-px flex-1 bg-gray-200 mt-2" />
                            )}
                          </div>
                          <div className="flex-1 pb-6">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className="font-medium">{entry.title}</p>
                                {entry.description && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {entry.description}
                                  </p>
                                )}
                                {/* User and Tenant Information */}
                                <div className="flex items-center gap-2 mt-2 flex-wrap">
                                  <Badge variant="outline" className="text-xs bg-gray-100">
                                    {entry.userEmail}
                                  </Badge>
                                  <span className="text-xs text-muted-foreground">•</span>
                                  <Badge 
                                    variant="outline" 
                                    className={`text-xs ${
                                      entry.tenantType === 'Faces' 
                                        ? 'border-purple-300 text-purple-700 bg-purple-50' 
                                        : entry.tenantType === 'LocalCouncil'
                                        ? 'border-blue-300 text-blue-700 bg-blue-50'
                                        : 'border-gray-300 text-gray-700 bg-gray-50'
                                    }`}
                                  >
                                    {entry.tenantName}
                                  </Badge>
                                  
                                  {/* Visibility Badge for Comments/Tasks */}
                                  {(entry.type === 'comment' || entry.type === 'task') && (entry as any).visibility && (
                                    <>
                                      <span className="text-xs text-muted-foreground">•</span>
                                      <Badge variant="outline" className="text-xs flex items-center gap-1">
                                        {(entry as any).visibility === 'internal' ? (
                                          <><EyeOff className="h-3 w-3" /> Internal</>
                                        ) : (
                                          <><Eye className="h-3 w-3" /> External</>
                                        )}
                                      </Badge>
                                    </>
                                  )}
                                  
                                  {/* Task Status Badge */}
                                  {entry.type === 'task' && (entry as any).taskStatus && (
                                    <>
                                      <span className="text-xs text-muted-foreground">•</span>
                                      <Badge 
                                        variant="outline" 
                                        className={`text-xs ${
                                          (entry as any).taskStatus === 'completed'
                                            ? 'border-green-300 text-green-700 bg-green-50'
                                            : (entry as any).taskStatus === 'in_progress'
                                            ? 'border-blue-300 text-blue-700 bg-blue-50'
                                            : (entry as any).taskStatus === 'cancelled'
                                            ? 'border-red-300 text-red-700 bg-red-50'
                                            : 'border-yellow-300 text-yellow-700 bg-yellow-50'
                                        }`}
                                      >
                                        {((entry as any).taskStatus || '').replace('_', ' ').toUpperCase()}
                                      </Badge>
                                    </>
                                  )}
                                  
                                  {/* Assigned Tenant for Tasks */}
                                  {entry.type === 'task' && (entry as any).assignedTenant && (
                                    <>
                                      <span className="text-xs text-muted-foreground">→ Assigned to:</span>
                                      <Badge variant="outline" className="text-xs">
                                        {(entry as any).assignedTenant.name}
                                      </Badge>
                                    </>
                                  )}
                                  
                                  {/* Requires Response Flag */}
                                  {(entry.type === 'comment' || entry.type === 'task') && (entry as any).requiresResponse && (
                                    <Badge variant="outline" className="text-xs border-red-300 text-red-700 bg-red-50">
                                      Requires Response
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              {entry.type === 'status' && (
                                <Badge variant="outline" className="ml-2">
                                  Status Change
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center justify-between mt-2">
                              <p className="text-xs text-muted-foreground">
                                {entry.timestamp.toLocaleDateString()} at {entry.timestamp.toLocaleTimeString()}
                              </p>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  // Set context reference for what this comment is about
                                  if (entry.type === 'comment' || entry.type === 'task') {
                                    // Replying to a comment
                                    setReplyToEntryId(entry.id)
                                    setContextReferenceId(undefined)
                                    setContextReferenceType('standalone')
                                  } else {
                                    // Commenting on a status/activity
                                    setReplyToEntryId(undefined)
                                    setContextReferenceId(entry.id)
                                    setContextReferenceType(entry.type === 'status' ? 'status_change' : 'activity')
                                  }
                                  setCommentDialogOpen(true)
                                }}
                                className="h-7 text-xs"
                              >
                                <MessageSquare className="h-3 w-3 mr-1" />
                                {entry.type === 'comment' || entry.type === 'task' ? 'Reply' : 'Comment'}
                              </Button>
                            </div>
                            
                            {/* Show comments related to this entry */}
                            {(entry as any).comments && (entry as any).comments.length > 0 && (
                              <div className="mt-3 ml-8 space-y-3 border-l-2 border-purple-200 pl-4">
                                {(entry as any).comments.map((comment: any) => (
                                  <div key={comment.id} className="text-sm bg-purple-50 p-3 rounded-md">
                                    <div className="flex items-start justify-between mb-2">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <Badge variant="outline" className="text-xs">
                                          {comment.commentType?.replace(/_/g, ' ') || (comment.isTask ? 'Task' : 'Comment')}
                                        </Badge>
                                        {comment.isTask && comment.taskStatus && (
                                          <Badge 
                                            variant="outline" 
                                            className={`text-xs ${
                                              comment.taskStatus === 'completed'
                                                ? 'border-green-300 text-green-700 bg-green-50'
                                                : comment.taskStatus === 'in_progress'
                                                ? 'border-blue-300 text-blue-700 bg-blue-50'
                                                : 'border-yellow-300 text-yellow-700 bg-yellow-50'
                                            }`}
                                          >
                                            {comment.taskStatus.replace('_', ' ').toUpperCase()}
                                          </Badge>
                                        )}
                                      </div>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          setReplyToEntryId(comment.id)
                                          setContextReferenceId(undefined)
                                          setContextReferenceType('standalone')
                                          setCommentDialogOpen(true)
                                        }}
                                        className="h-6 text-xs"
                                      >
                                        <MessageSquare className="h-3 w-3 mr-1" />
                                        Reply
                                      </Button>
                                    </div>
                                    <p className="text-gray-700 mb-2">{comment.description}</p>
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <Badge variant="outline" className="text-xs bg-white">
                                        {comment.userEmail}
                                      </Badge>
                                      <span className="text-xs text-muted-foreground">•</span>
                                      <Badge variant="outline" className="text-xs bg-white">
                                        {comment.tenantName}
                                      </Badge>
                                      <span className="text-xs text-muted-foreground">•</span>
                                      <span className="text-xs text-muted-foreground">
                                        {comment.timestamp.toLocaleDateString()} at {comment.timestamp.toLocaleTimeString()}
                                      </span>
                                      {comment.visibility && (
                                        <>
                                          <span className="text-xs text-muted-foreground">•</span>
                                          <Badge variant="outline" className="text-xs bg-white flex items-center gap-1">
                                            {comment.visibility === 'internal' ? (
                                              <><EyeOff className="h-3 w-3" /> Internal</>
                                            ) : (
                                              <><Eye className="h-3 w-3" /> External</>
                                            )}
                                          </Badge>
                                        </>
                                      )}
                                    </div>
                                    
                                    {/* Show task assignment info if this is a task */}
                                    {comment.isTask && comment.assignedTenant && (
                                      <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs">
                                        <div className="flex items-center gap-2">
                                          <CheckSquare className="h-3 w-3 text-blue-600" />
                                          <span className="font-medium text-blue-900">Task assigned to:</span>
                                          <Badge variant="outline" className="bg-white">
                                            {comment.assignedTenant.name}
                                          </Badge>
                                          {comment.isTask && (comment as any).dueDate && (
                                            <>
                                              <span className="text-blue-700">•</span>
                                              <span className="text-blue-700">
                                                Due: {new Date((comment as any).dueDate).toLocaleDateString()}
                                              </span>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    )}
                                    
                                    {/* Recursive function to render replies */}
                                    {(() => {
                                      const renderReplies = (replies: any[], depth: number = 0): any => {
                                        if (!replies || replies.length === 0) return null;
                                        
                                        return (
                                          <div className={`mt-3 space-y-2 border-l-2 border-gray-300 pl-3 ${depth > 0 ? 'ml-2' : 'ml-4'}`}>
                                            {replies.map((reply: any) => (
                                              <div key={reply.id}>
                                                <div className="text-xs bg-white p-2 rounded">
                                                  <div className="flex items-start justify-between mb-1">
                                                    <div className="flex-1">
                                                      {/* Show task badges if this reply is a task */}
                                                      {reply.isTask && (
                                                        <div className="flex items-center gap-2 mb-1">
                                                          <Badge variant="outline" className="text-xs">
                                                            {reply.commentType?.replace(/_/g, ' ') || 'Task'}
                                                          </Badge>
                                                          {reply.taskStatus && (
                                                            <Badge 
                                                              variant="outline" 
                                                              className={`text-xs ${
                                                                reply.taskStatus === 'completed'
                                                                  ? 'border-green-300 text-green-700 bg-green-50'
                                                                  : reply.taskStatus === 'in_progress'
                                                                  ? 'border-blue-300 text-blue-700 bg-blue-50'
                                                                  : 'border-yellow-300 text-yellow-700 bg-yellow-50'
                                                              }`}
                                                            >
                                                              {reply.taskStatus.replace('_', ' ').toUpperCase()}
                                                            </Badge>
                                                          )}
                                                        </div>
                                                      )}
                                                      <p className="text-gray-600">{reply.description}</p>
                                                    </div>
                                                    <Button
                                                      variant="ghost"
                                                      size="sm"
                                                      onClick={() => {
                                                        setReplyToEntryId(reply.id)
                                                        setContextReferenceId(undefined)
                                                        setContextReferenceType('standalone')
                                                        setCommentDialogOpen(true)
                                                      }}
                                                      className="h-5 text-xs ml-2 flex-shrink-0"
                                                    >
                                                      <MessageSquare className="h-2.5 w-2.5 mr-1" />
                                                      Reply
                                                    </Button>
                                                  </div>
                                                  <div className="flex items-center gap-2 flex-wrap">
                                                    <Badge variant="outline" className="text-xs">
                                                      {reply.userEmail}
                                                    </Badge>
                                                    <span className="text-muted-foreground">•</span>
                                                    <Badge variant="outline" className="text-xs">
                                                      {reply.tenantName}
                                                    </Badge>
                                                    <span className="text-muted-foreground">•</span>
                                                    <span className="text-muted-foreground">
                                                      {reply.timestamp.toLocaleDateString()} at {reply.timestamp.toLocaleTimeString()}
                                                    </span>
                                                    {reply.visibility && (
                                                      <>
                                                        <span className="text-muted-foreground">•</span>
                                                        <Badge variant="outline" className="text-xs flex items-center gap-1">
                                                          {reply.visibility === 'internal' ? (
                                                            <><EyeOff className="h-2.5 w-2.5" /> Internal</>
                                                          ) : (
                                                            <><Eye className="h-2.5 w-2.5" /> External</>
                                                          )}
                                                        </Badge>
                                                      </>
                                                    )}
                                                  </div>
                                                  
                                                  {/* Show task assignment info if this reply is a task */}
                                                  {reply.isTask && reply.assignedTenant && (
                                                    <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs">
                                                      <div className="flex items-center gap-2">
                                                        <CheckSquare className="h-3 w-3 text-blue-600" />
                                                        <span className="font-medium text-blue-900">Task assigned to:</span>
                                                        <Badge variant="outline" className="bg-white">
                                                          {reply.assignedTenant.name}
                                                        </Badge>
                                                        {reply.dueDate && (
                                                          <>
                                                            <span className="text-blue-700">•</span>
                                                            <span className="text-blue-700">
                                                              Due: {new Date(reply.dueDate).toLocaleDateString()}
                                                            </span>
                                                          </>
                                                        )}
                                                      </div>
                                                    </div>
                                                  )}
                                                </div>
                                                {/* Recursively render nested replies */}
                                                {renderReplies(reply.replies, depth + 1)}
                                              </div>
                                            ))}
                                          </div>
                                        );
                                      };
                                      
                                      return renderReplies(comment.replies);
                                    })()}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="comments" className="space-y-4">
            <CommentsSection projectId={id || ""} comments={comments || []} />
          </TabsContent>
        </Tabs>

        {/* Dialogs */}
        <EligibilityReviewDialog
          open={eligibilityReviewDialogOpen}
          onOpenChange={setEligibilityReviewDialogOpen}
          projectId={id || ""}
          currentStatus={project.status}
          currentPriority={project.eligibility && typeof project.eligibility === 'object' && 'priority' in project.eligibility ? (project.eligibility as any).priority : undefined}
          onReview={handleEligibilityReview}
        />
        
        <DocumentUploadDialog
          open={uploadDialogOpen}
          onOpenChange={setUploadDialogOpen}
          onUpload={handleDocumentUpload}
          loading={uploadDocument.isPending}
        />

        <SurveyUploadDialog
          open={surveyUploadDialogOpen}
          onOpenChange={setSurveyUploadDialogOpen}
          projectId={id || ""}
          onUpload={handleSurveyUpload}
          loading={uploadDocument.isPending}
        />

        <AddCommentDialog
          open={commentDialogOpen}
          onOpenChange={(open) => {
            setCommentDialogOpen(open)
            if (!open) {
              setReplyToEntryId(undefined)
              setContextReferenceId(undefined)
              setContextReferenceType('standalone')
            }
          }}
          projectId={id || ""}
          parentCommentId={replyToEntryId}
          contextReferenceId={contextReferenceId}
          contextReferenceType={contextReferenceType}
          availableTenants={availableTenants}
        />

        <SurveyorInviteDialog
          open={surveyorInviteDialogOpen}
          onOpenChange={setSurveyorInviteDialogOpen}
          projectId={id || ""}
          busStopId={project.bus_stop_id}
          siteAddress={project.bus_stop_id}
          preliminaryPhotoId={project.preliminary_photo_id}
          onInvite={handleSurveyorInvite}
          loading={false}
        />

        {/* Technical Pack Prepare Dialog */}
        <TechnicalPackPrepareDialog
          open={technicalPackDialogOpen}
          onOpenChange={setTechnicalPackDialogOpen}
          projectId={id || ""}
          onPackPrepared={() => {
            refetch()
            toast({
              title: "Technical Package Prepared",
              description: "The technical package has been sent to the tenant for review.",
            })
          }}
        />

        {/* DNO Application Dialog */}
        <DNOApplicationDialog
          open={dnoApplicationDialogOpen}
          onOpenChange={setDNOApplicationDialogOpen}
          projectId={id || ""}
          onDNOSubmitted={() => {
            refetch()
            toast({
              title: "DNO Application Submitted",
              description: "The DNO application has been submitted to Enemalta.",
            })
          }}
        />

        {/* Installation Schedule Dialog */}
        <InstallationScheduleDialog
          open={installationScheduleDialogOpen}
          onOpenChange={setInstallationScheduleDialogOpen}
          projectId={id || ""}
          onScheduled={() => {
            refetch()
            toast({
              title: "Installation Scheduled",
              description: "Installation has been scheduled successfully.",
            })
          }}
        />

        {/* Completion Checklist Dialog */}
        <CompletionChecklistDialog
          open={completionChecklistDialogOpen}
          onOpenChange={setCompletionChecklistDialogOpen}
          projectId={id || ""}
          onComplete={() => {
            refetch()
            toast({
              title: "Project Completed!",
              description: "The project has been marked as complete.",
            })
          }}
        />

        {/* Delete Confirmation Dialog */}
        {deleteDialogOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <Card className="w-full max-w-md">
              <CardHeader>
                <CardTitle>Delete Application</CardTitle>
                <CardDescription>
                  Are you sure you want to delete this application? This action cannot be undone.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-sm text-red-800">
                    <strong>Warning:</strong> This will permanently delete:
                  </p>
                  <ul className="text-sm text-red-800 mt-2 space-y-1">
                    <li>• Application details and site information</li>
                    <li>• All uploaded documents and photos</li>
                    <li>• Application history and timeline</li>
                    <li>• All comments and activity logs</li>
                  </ul>
                </div>
                <div className="flex gap-3 justify-end">
                  <Button
                    variant="secondary"
                    onClick={() => setDeleteDialogOpen(false)}
                    disabled={deleteProject.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="default"
                    className="bg-red-600 hover:bg-red-700 text-white"
                    onClick={() => {
                      handleDelete()
                      setDeleteDialogOpen(false)
                    }}
                    disabled={deleteProject.isPending}
                  >
                    {deleteProject.isPending ? "Deleting..." : "Delete Application"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </PageLayout>
  )
}
