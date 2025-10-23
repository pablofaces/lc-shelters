import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, FileText, Clock, Upload, RefreshCw, Download } from "lucide-react"
import { useProject, useProjectTimeline, useTransitionProjectStatus } from "@/hooks/useProjects"
import { useProjectDocuments } from "@/hooks/useDocuments"
import { useDocumentUpload, useDocumentDownload } from "@/hooks/useDocumentUpload"
import { useProjectActivityLog } from "@/hooks/useActivityLog"
import { useProjectComments } from "@/hooks/useComments"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"
import { StatusTransitionDialog } from "@/components/project/StatusTransitionDialog"
import { DocumentUploadDialog } from "@/components/project/DocumentUploadDialog"
import { ActivityTimeline } from "@/components/project/ActivityTimeline"
import { CommentsSection } from "@/components/project/CommentsSection"
import { ProjectReminders } from "@/components/project/ProjectReminders"
import { useToast } from "@/hooks/use-toast"
import { ProjectStatus, DocumentCategory } from "@/domain/entities/types"

export default function ProjectDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const [statusDialogOpen, setStatusDialogOpen] = React.useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false)
  
  const { data: project, isLoading, error, refetch } = useProject(id)
  const { data: timeline } = useProjectTimeline(id)
  const { data: documents, refetch: refetchDocuments } = useProjectDocuments(id)
  const { data: activityLog } = useProjectActivityLog(id)
  const { data: comments } = useProjectComments(id)
  const transitionStatus = useTransitionProjectStatus()
  const uploadDocument = useDocumentUpload()
  const downloadDocument = useDocumentDownload()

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

  if (isLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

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
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/app/projects")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">Project {project.id.slice(0, 8)}</h1>
            <p className="text-muted-foreground mt-1">
              Bus Stop: {project.bus_stop_id}
            </p>
          </div>
          <Badge className="bg-gray-400 text-white">
            {project.status.replace(/_/g, " ")}
          </Badge>
        </div>

        <Tabs defaultValue="overview" className="w-full">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="comments">Comments</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Reminders */}
            <ProjectReminders project={project} />

            {/* Project Details */}
            <Card>
              <CardHeader>
                <CardTitle>Project Details</CardTitle>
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
                {project.eligibility && (
                  <div>
                    <h4 className="font-semibold mb-2">Eligibility Data</h4>
                    <pre className="text-sm bg-muted p-3 rounded-md overflow-auto">
                      {JSON.stringify(project.eligibility, null, 2)}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
                <CardDescription>Update project status or upload documents</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-4">
                <Button onClick={() => setStatusDialogOpen(true)} className="gap-2">
                  <RefreshCw className="h-4 w-4" />
                  Update Status
                </Button>
                <Button variant="secondary" onClick={() => setUploadDialogOpen(true)} className="gap-2">
                  <Upload className="h-4 w-4" />
                  Upload Document
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Documents</CardTitle>
                  <Button size="sm" onClick={() => setUploadDialogOpen(true)} className="gap-2">
                    <Upload className="h-4 w-4" />
                    Upload
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {documents && documents.length > 0 ? (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{doc.file_name}</p>
                            <p className="text-sm text-muted-foreground capitalize">{doc.category}</p>
                          </div>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="gap-2"
                          onClick={() => handleDocumentDownload(doc.file_path, doc.file_name)}
                          disabled={downloadDocument.isPending}
                        >
                          <Download className="h-4 w-4" />
                          Download
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">No documents uploaded yet</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="timeline" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Project Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                {timeline && timeline.length > 0 ? (
                  <div className="space-y-4">
                    {timeline.map((entry, index) => (
                      <div key={entry.id} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className="h-3 w-3 rounded-full bg-black" />
                          {index < timeline.length - 1 && (
                            <div className="w-px h-12 bg-gray-200" />
                          )}
                        </div>
                        <div className="flex-1 pb-8">
                          <p className="font-medium">{entry.status_to.replace(/_/g, " ")}</p>
                          {entry.notes && (
                            <p className="text-sm text-muted-foreground">{entry.notes}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(entry.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">No timeline entries yet</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="activity" className="space-y-4">
            <ActivityTimeline activities={activityLog || []} />
          </TabsContent>

          <TabsContent value="comments" className="space-y-4">
            <CommentsSection projectId={id || ""} comments={comments || []} />
          </TabsContent>
        </Tabs>

        {/* Dialogs */}
        <StatusTransitionDialog
          open={statusDialogOpen}
          onOpenChange={setStatusDialogOpen}
          currentStatus={project.status}
          onTransition={handleStatusTransition}
        />
        
        <DocumentUploadDialog
          open={uploadDialogOpen}
          onOpenChange={setUploadDialogOpen}
          onUpload={handleDocumentUpload}
          loading={uploadDocument.isPending}
        />
      </div>
    </PageLayout>
  )
}
