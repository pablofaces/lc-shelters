import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Download,
  Eye,
  MessageSquare,
  Loader2,
  User
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"

interface PADraftEvaluationCardProps {
  projectId: string
  architectInvitationId: string
  onEvaluationComplete?: () => void
  className?: string
}

interface ArchitectDraft {
  id: string
  title: string
  description?: string
  status: string
  submitted_at: string
  documents: Array<{
    id: string
    name: string
    category: string
    file_path: string
    file_size: number
  }>
}

interface PADraftReview {
  id: string
  draft_id: string
  reviewer_user_id: string
  decision: 'approved' | 'rejected' | 'changes_requested'
  comments?: string
  reviewed_at: string
}

export function PADraftEvaluationCard({
  projectId,
  architectInvitationId,
  onEvaluationComplete,
  className
}: PADraftEvaluationCardProps) {
  const [draft, setDraft] = useState<ArchitectDraft | null>(null)
  const [review, setReview] = useState<PADraftReview | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [decision, setDecision] = useState<'approve' | 'reject' | 'request_changes' | null>(null)
  const [comments, setComments] = useState('')
  const { toast } = useToast()

  useEffect(() => {
    loadDraft()
  }, [architectInvitationId])

  const loadDraft = async () => {
    try {
      setLoading(true)

      // Load the latest draft from architect_draft_reviews
      const { data: draftData, error: draftError } = await supabase
        .from('architect_draft_reviews')
        .select(`
          id,
          title,
          description,
          status,
          submitted_at:created_at,
          architect_draft_review_documents(
            documents(
              id,
              name,
              category,
              file_path,
              file_size
            )
          )
        `)
        .eq('architect_invitation_id', architectInvitationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (draftError && draftError.code !== 'PGRST116') {
        throw draftError
      }

      if (draftData) {
        // Transform the nested data
        const documents = draftData.architect_draft_review_documents
          ?.map((dd: any) => dd.documents)
          .filter(Boolean) || []

        setDraft({
          ...draftData,
          documents
        })

        // Check if already reviewed
        const { data: reviewData } = await supabase
          .from('pa_draft_reviews')
          .select('*')
          .eq('draft_id', draftData.id)
          .eq('reviewer_user_id', (await supabase.auth.getUser()).data.user?.id)
          .single()

        setReview(reviewData || null)
      }

    } catch (error: any) {
      console.error('Error loading PA draft:', error)
      toast({
        title: "Error",
        description: "Failed to load PA draft",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDecision = async () => {
    if (!draft || !decision) return

    setSubmitting(true)

    try {
      // Save the review
      const { error: reviewError } = await supabase
        .from('pa_draft_reviews')
        .insert({
          draft_id: draft.id,
          reviewer_user_id: (await supabase.auth.getUser()).data.user!.id,
          decision,
          comments,
          reviewed_at: new Date().toISOString()
        })

      if (reviewError) throw reviewError

      // Update draft status
      const newStatus = decision === 'approve' ? 'approved' :
                       decision === 'reject' ? 'rejected' : 'changes_requested'

      const { error: updateError } = await supabase
        .from('architect_draft_reviews')
        .update({ status: newStatus })
        .eq('id', draft.id)

      if (updateError) throw updateError

      toast({
        title: decision === 'approve' ? "PA Draft Approved" :
               decision === 'reject' ? "PA Draft Rejected" : "Changes Requested",
        description: decision === 'approve'
          ? "The architect can now submit the PA application to Malta."
          : decision === 'reject'
          ? "The PA draft has been rejected."
          : "Your feedback has been sent to the architect.",
      })

      onEvaluationComplete?.()
      await loadDraft() // Refresh the data

      // Reset form
      setDecision(null)
      setComments('')

    } catch (error: any) {
      console.error('Error submitting review:', error)
      toast({
        title: "Error",
        description: "Failed to submit your review",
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
    if (!draft?.documents.length) return

    try {
      toast({
        title: "Preparing Download",
        description: "Creating ZIP file with all documents...",
      })

      // For now, download individual files
      // In production, this would create a ZIP on the server
      for (const doc of draft.documents) {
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
      case 'architect_pa_application':
        return <FileText className="h-4 w-4" />
      case 'architect_drawings':
        return <Eye className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      architect_pa_application: 'PA Application',
      architect_drawings: 'PA Drawings',
      architect_supporting_docs: 'Supporting Documents'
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
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-8">
          <div className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading PA draft...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!draft) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <FileText className="h-4 w-4" />
            PA Draft Review
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No PA draft has been submitted by the architect yet.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  const isReviewed = review !== null
  const isApproved = review?.decision === 'approved'

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            PA Draft Review
          </div>
          <Badge
            variant={
              draft.status === 'approved' ? 'default' :
              draft.status === 'rejected' ? 'destructive' :
              draft.status === 'changes_requested' ? 'secondary' :
              'outline'
            }
          >
            {draft.status === 'draft_submitted' ? 'Pending Review' :
             draft.status === 'approved' ? 'Approved' :
             draft.status === 'rejected' ? 'Rejected' :
             draft.status === 'changes_requested' ? 'Changes Requested' :
             draft.status}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Draft Info */}
        <div className="space-y-2">
          <h4 className="font-medium">{draft.title}</h4>
          {draft.description && (
            <p className="text-sm text-muted-foreground">{draft.description}</p>
          )}
          <p className="text-xs text-muted-foreground">
            Submitted: {new Date(draft.submitted_at).toLocaleDateString()}
          </p>
        </div>

        <Separator />

        {/* Documents */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h5 className="text-sm font-medium">Documents ({draft.documents.length})</h5>
            {draft.documents.length > 0 && (
              <Button variant="outline" size="sm" onClick={downloadAllDocuments}>
                <Download className="h-4 w-4 mr-1" />
                Download All
              </Button>
            )}
          </div>

          {draft.documents.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>No documents attached to this draft.</AlertDescription>
            </Alert>
          ) : (
            <ScrollArea className="max-h-48">
              <div className="space-y-2">
                {draft.documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      {getCategoryIcon(doc.category)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{doc.name}</p>
                        <div className="flex items-center gap-2">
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
        </div>

        {/* Review Section */}
        {!isReviewed && (
          <>
            <Separator />
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <Label className="text-sm font-medium">Your Review</Label>
              </div>

              <div>
                <Label htmlFor="comments">Comments (optional)</Label>
                <Textarea
                  id="comments"
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  placeholder="Add any comments or feedback about the PA draft..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  variant={decision === 'approve' ? 'default' : 'outline'}
                  onClick={() => setDecision('approve')}
                  disabled={submitting}
                  className="flex-1"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Approve
                </Button>
                <Button
                  variant={decision === 'request_changes' ? 'secondary' : 'outline'}
                  onClick={() => setDecision('request_changes')}
                  disabled={submitting}
                  className="flex-1"
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Request Changes
                </Button>
                <Button
                  variant={decision === 'reject' ? 'destructive' : 'outline'}
                  onClick={() => setDecision('reject')}
                  disabled={submitting}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </div>

              {decision && (
                <Button
                  onClick={handleDecision}
                  disabled={submitting}
                  className="w-full"
                  variant={decision === 'approve' ? 'default' : decision === 'reject' ? 'destructive' : 'secondary'}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Submitting Review...
                    </>
                  ) : (
                    <>
                      {decision === 'approve' && <CheckCircle2 className="h-4 w-4 mr-2" />}
                      {decision === 'request_changes' && <Clock className="h-4 w-4 mr-2" />}
                      {decision === 'reject' && <XCircle className="h-4 w-4 mr-2" />}
                      Submit {decision === 'approve' ? 'Approval' :
                             decision === 'reject' ? 'Rejection' : 'Change Request'}
                    </>
                  )}
                </Button>
              )}
            </div>
          </>
        )}

        {/* Already Reviewed */}
        {isReviewed && (
          <>
            <Separator />
            <Alert>
              <CheckCircle2 className="h-4 w-4" />
              <AlertDescription>
                You {review.decision === 'approved' ? 'approved' :
                     review.decision === 'rejected' ? 'rejected' : 'requested changes for'} this PA draft on{' '}
                {new Date(review.reviewed_at).toLocaleDateString()}.
                {review.comments && (
                  <div className="mt-2">
                    <strong>Your comments:</strong> {review.comments}
                  </div>
                )}
              </AlertDescription>
            </Alert>
          </>
        )}
      </CardContent>
    </Card>
  )
}
