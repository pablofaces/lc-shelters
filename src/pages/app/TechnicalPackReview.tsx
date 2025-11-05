import * as React from "react"
import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  ArrowLeft,
  Package,
  FileText,
  MapPin,
  Building,
  Zap,
  Download,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Eye,
  Calendar,
  User,
  MessageSquare,
  Loader2
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { TechnicalPackWithDocuments } from "@/domain/entities/milestone3"

export default function TechnicalPackReview() {
  const { id: projectId, packId: technicalPackId } = useParams()
  const navigate = useNavigate()
  const { toast } = useToast()

  const [pack, setPack] = useState<TechnicalPackWithDocuments | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [decision, setDecision] = useState<'approve' | 'reject' | 'request_changes' | null>(null)

  useEffect(() => {
    loadTechnicalPack()
  }, [projectId, technicalPackId])

  const loadTechnicalPack = async () => {
    if (!projectId || !technicalPackId) return

    try {
      setLoading(true)

      // Load technical pack with documents
      const { data: packData, error: packError } = await supabase
        .from('technical_packs')
        .select(`
          *,
          technical_pack_documents(
            document_order,
            documents(
              id,
              name,
              category,
              file_path,
              file_size,
              created_at
            )
          )
        `)
        .eq('id', technicalPackId)
        .eq('project_id', projectId)
        .single()

      if (packError) throw packError

      // Transform the nested data structure
      const documents = packData.technical_pack_documents
        ?.map((tpd: any) => tpd.documents)
        .filter(Boolean)
        .sort((a: any, b: any) => a.created_at - b.created_at) || []

      setPack({
        ...packData,
        documents
      })

    } catch (error: any) {
      console.error('Error loading technical pack:', error)
      toast({
        title: "Error",
        description: "Failed to load technical package",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDecision = async (action: 'approve' | 'reject' | 'request_changes') => {
    if (!pack) return

    setSubmitting(true)

    try {
      const now = new Date().toISOString()
      const updateData: any = {
        status: action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'changes_requested',
        reviewed_at: now,
        review_notes: feedback
      }

      const { error } = await supabase
        .from('technical_packs')
        .update(updateData)
        .eq('id', technicalPackId)

      if (error) throw error

      toast({
        title: action === 'approve' ? "Package Approved" : action === 'reject' ? "Package Rejected" : "Changes Requested",
        description: action === 'approve'
          ? "You can now invite an architect to prepare the PA application."
          : action === 'reject'
          ? "The technical package has been rejected."
          : "Your feedback has been sent to Faces for review.",
      })

      // Navigate back to project
      navigate(`/app/projects/${projectId}`)

    } catch (error: any) {
      console.error('Error submitting decision:', error)
      toast({
        title: "Error",
        description: "Failed to submit your decision",
        variant: "destructive",
      })
    } finally {
      setSubmitting(false)
    }
  }

  const downloadDocument = async (document: any) => {
    try {
      const { data, error } = await supabase.storage
        .from('project-documents')
        .download(document.file_path)

      if (error) throw error

      // Create download link
      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = document.name
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

    } catch (error) {
      console.error('Error downloading document:', error)
      toast({
        title: "Download Failed",
        description: "Failed to download the document",
        variant: "destructive",
      })
    }
  }

  const downloadAllDocuments = async () => {
    if (!pack?.documents.length) return

    try {
      toast({
        title: "Preparing Download",
        description: "Creating ZIP file with all documents...",
      })

      // For now, download individual files
      // In production, this would create a ZIP on the server
      for (const doc of pack.documents) {
        await downloadDocument(doc)
        // Small delay between downloads
        await new Promise(resolve => setTimeout(resolve, 500))
      }

    } catch (error) {
      console.error('Error downloading documents:', error)
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'survey_cad':
      case 'positioning_drawings_cad':
      case 'faces_positioning_drawings':
        return <MapPin className="h-4 w-4" />
      case 'faces_positioning_cad':
        return <Building className="h-4 w-4" />
      case 'faces_info_package':
        return <Zap className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      survey_cad: 'Survey CAD',
      survey_pdf: 'Survey PDF',
      positioning_drawings_cad: 'Positioning CAD',
      positioning_drawings_pdf: 'Positioning PDF',
      faces_positioning_drawings: 'Faces Positioning',
      faces_positioning_cad: 'Faces CAD',
      faces_info_package: 'Technical Info',
      photos: 'Site Photos'
    }
    return labels[category] || category.replace('_', ' ').toUpperCase()
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading technical package...</span>
        </div>
      </div>
    )
  }

  if (!pack) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <AlertCircle className="h-12 w-12 text-red-500 mb-4" />
            <h2 className="text-lg font-semibold mb-2">Package Not Found</h2>
            <p className="text-muted-foreground text-center mb-4">
              The technical package you're looking for doesn't exist or has expired.
            </p>
            <Button onClick={() => navigate('/app')}>
              Return to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isExpired = pack.review_deadline && new Date(pack.review_deadline) < new Date()
  const isCompleted = ['approved', 'rejected', 'changes_requested'].includes(pack.status)

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/app/projects/${projectId}`)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Project
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{pack.title}</h1>
            <p className="text-muted-foreground">
              Technical Package Review
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Package Info */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Package Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <div className="mt-1">
                    <Badge
                      variant={
                        pack.status === 'approved' ? 'default' :
                        pack.status === 'rejected' ? 'destructive' :
                        pack.status === 'changes_requested' ? 'secondary' :
                        'outline'
                      }
                    >
                      {pack.status === 'pending_review' ? 'Pending Review' :
                       pack.status === 'approved' ? 'Approved' :
                       pack.status === 'rejected' ? 'Rejected' :
                       pack.status === 'changes_requested' ? 'Changes Requested' :
                       pack.status}
                    </Badge>
                  </div>
                </div>

                {pack.description && (
                  <div>
                    <Label className="text-sm font-medium">Description</Label>
                    <p className="text-sm text-muted-foreground mt-1">{pack.description}</p>
                  </div>
                )}

                {pack.review_deadline && (
                  <div>
                    <Label className="text-sm font-medium">Review Deadline</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Calendar className="h-4 w-4" />
                      <span className={`text-sm ${isExpired ? 'text-red-600' : 'text-muted-foreground'}`}>
                        {new Date(pack.review_deadline).toLocaleDateString()}
                        {isExpired && ' (Expired)'}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <Label className="text-sm font-medium">Prepared</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {new Date(pack.created_at).toLocaleDateString()}
                  </p>
                </div>
              </CardContent>
            </Card>

            {pack.instructions_for_tenant && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Instructions</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {pack.instructions_for_tenant}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Columns - Documents and Actions */}
          <div className="lg:col-span-2 space-y-6">
            {/* Documents */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    Documents ({pack.documents.length})
                  </CardTitle>
                  {pack.documents.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={downloadAllDocuments}
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download All
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {pack.documents.length === 0 ? (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>No documents in this package.</AlertDescription>
                  </Alert>
                ) : (
                  <ScrollArea className="max-h-96">
                    <div className="space-y-3">
                      {pack.documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center gap-3 flex-1">
                            {getCategoryIcon(doc.category)}
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{doc.name}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <Badge variant="secondary" className="text-xs">
                                  {getCategoryLabel(doc.category)}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {formatFileSize(doc.file_size)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => downloadDocument(doc)}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>

            {/* Review Actions */}
            {!isCompleted && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" />
                    Your Review
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="feedback">Comments/Feedback (optional)</Label>
                    <Textarea
                      id="feedback"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Any comments or questions about the technical package..."
                      rows={3}
                      className="mt-1"
                    />
                  </div>

                  <div className="flex gap-3">
                    <Button
                      onClick={() => handleDecision('approve')}
                      disabled={submitting}
                      className="flex-1"
                    >
                      {submitting && decision === 'approve' ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                      )}
                      Approve Package
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleDecision('request_changes')}
                      disabled={submitting}
                      className="flex-1"
                    >
                      {submitting && decision === 'request_changes' ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Clock className="h-4 w-4 mr-2" />
                      )}
                      Request Changes
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => handleDecision('reject')}
                      disabled={submitting}
                    >
                      {submitting && decision === 'reject' ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <XCircle className="h-4 w-4 mr-2" />
                      )}
                      Reject
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Completed Status */}
            {isCompleted && (
              <Card>
                <CardHeader>
                  <CardTitle>Review Completed</CardTitle>
                </CardHeader>
                <CardContent>
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      You {pack.status === 'approved' ? 'approved' : pack.status === 'rejected' ? 'rejected' : 'requested changes for'} this technical package on {new Date(pack.reviewed_at!).toLocaleDateString()}.
                      {pack.review_notes && (
                        <div className="mt-2">
                          <strong>Your feedback:</strong> {pack.review_notes}
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>

                  {pack.status === 'approved' && (
                    <div className="mt-4">
                      <Button
                        onClick={() => navigate(`/app/projects/${projectId}`)}
                        className="w-full"
                      >
                        Invite Architect
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
