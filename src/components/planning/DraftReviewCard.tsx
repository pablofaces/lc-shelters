import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { FileText, Download, CheckCircle2, XCircle, AlertCircle, Clock } from 'lucide-react'
import type { ArchitectInvitationWithDetails } from '@/domain/entities/architect'

interface DraftReviewCardProps {
  invitation: ArchitectInvitationWithDetails
  reviewerRole: 'Council' | 'Faces'
  onReviewComplete?: () => void
}

export function DraftReviewCard({ invitation, reviewerRole, onReviewComplete }: DraftReviewCardProps) {
  const { toast } = useToast()
  const [reviewNotes, setReviewNotes] = useState('')
  const [amendments, setAmendments] = useState<string[]>([])
  const [newAmendment, setNewAmendment] = useState('')
  const [reviewDecision, setReviewDecision] = useState<'approved' | 'amendments_requested' | null>(null)
  const [submitting, setSubmitting] = useState(false)

  // Check if already reviewed by this role
  const alreadyReviewed = reviewerRole === 'Council' 
    ? !!invitation.reviewed_by_council_user_id 
    : !!invitation.reviewed_by_faces_user_id

  const otherPartyReviewed = reviewerRole === 'Council'
    ? !!invitation.reviewed_by_faces_user_id
    : !!invitation.reviewed_by_council_user_id

  const bothApproved = invitation.draft_review_status === 'approved'

  const addAmendment = () => {
    if (newAmendment.trim()) {
      setAmendments(prev => [...prev, newAmendment.trim()])
      setNewAmendment('')
    }
  }

  const removeAmendment = (index: number) => {
    setAmendments(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmitReview = async () => {
    if (!reviewDecision) {
      toast({
        title: 'Decision required',
        description: 'Please select approve or request amendments',
        variant: 'destructive'
      })
      return
    }

    if (reviewDecision === 'amendments_requested' && amendments.length === 0) {
      toast({
        title: 'Amendments required',
        description: 'Please specify at least one required amendment',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data: tenantMember } = await supabase
        .from('tenant_members')
        .select('tenant_id')
        .eq('user_id', user.id)
        .eq('active', true)
        .single()

      if (!tenantMember) throw new Error('No active tenant membership')

      const { error } = await supabase.rpc('review_architect_draft', {
        p_invitation_id: invitation.id,
        p_reviewer_id: user.id,
        p_reviewer_tenant_id: tenantMember.tenant_id,
        p_reviewer_role: reviewerRole,
        p_review_status: reviewDecision,
        p_review_notes: reviewNotes || null,
        p_amendments_required: reviewDecision === 'amendments_requested' ? amendments : null
      })

      if (error) throw error

      toast({
        title: reviewDecision === 'approved' ? 'Draft Approved' : 'Amendments Requested',
        description: reviewDecision === 'approved' 
          ? `You have approved the draft. ${otherPartyReviewed ? 'Both parties have now reviewed.' : 'Waiting for other party to review.'}`
          : 'The architect will be notified of the required amendments.'
      })

      onReviewComplete?.()
    } catch (error: any) {
      console.error('Error submitting review:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit review',
        variant: 'destructive'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const downloadFile = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('documents')
        .download(filePath)

      if (error) throw error

      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error: any) {
      toast({
        title: 'Download failed',
        description: error.message,
        variant: 'destructive'
      })
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>PA Application Draft Review</CardTitle>
            <CardDescription>
              Review the architect's draft PA application
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Badge variant="outline">
              Revision {invitation.revision_number}
            </Badge>
            {bothApproved && (
              <Badge className="bg-green-600">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Both Approved
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Review Status */}
        <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
          <div>
            <p className="text-sm text-muted-foreground">Council Review</p>
            <div className="flex items-center gap-2 mt-1">
              {invitation.reviewed_by_council_user_id ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium">Reviewed</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Pending</span>
                </>
              )}
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Faces Review</p>
            <div className="flex items-center gap-2 mt-1">
              {invitation.reviewed_by_faces_user_id ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium">Reviewed</span>
                </>
              ) : (
                <>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Pending</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Already Reviewed Alert */}
        {alreadyReviewed && (
          <Alert>
            <CheckCircle2 className="h-4 w-4" />
            <AlertDescription>
              You have already reviewed this draft. 
              {bothApproved && ' Both parties have approved - ready for PA submission.'}
            </AlertDescription>
          </Alert>
        )}

        {/* Uploaded Documents */}
        <div className="space-y-2">
          <Label>Uploaded Documents</Label>
          <div className="border rounded-lg p-4 space-y-2">
            {/* Mock documents - in production, these would come from the invitation */}
            <DocumentItem 
              name="PA_Application_Form.pdf" 
              category="PA Application"
              onDownload={() => {}}
            />
            <DocumentItem 
              name="Site_Plan_1-500.pdf" 
              category="Site Plans"
              onDownload={() => {}}
            />
            <DocumentItem 
              name="Floor_Plans.pdf" 
              category="Floor Plans"
              onDownload={() => {}}
            />
            <DocumentItem 
              name="Elevations_All_Sides.pdf" 
              category="Elevations"
              onDownload={() => {}}
            />
          </div>
        </div>

        {/* Previous Reviews */}
        {invitation.reviews && invitation.reviews.length > 0 && (
          <div className="space-y-2">
            <Label>Previous Reviews</Label>
            <div className="space-y-2">
              {invitation.reviews.map((review, idx) => (
                <div key={idx} className="border rounded-lg p-3 text-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{review.reviewer_role}</span>
                    <Badge variant={review.review_status === 'approved' ? 'default' : 'destructive'}>
                      {review.review_status}
                    </Badge>
                  </div>
                  {review.review_notes && (
                    <p className="text-muted-foreground">{review.review_notes}</p>
                  )}
                  {review.amendments_required && review.amendments_required.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {review.amendments_required.map((amendment, i) => (
                        <li key={i} className="text-xs text-muted-foreground">• {amendment}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Review Form (only if not already reviewed) */}
        {!alreadyReviewed && (
          <>
            {/* Review Checklist */}
            <div className="space-y-3">
              <Label>Review Checklist</Label>
              <div className="space-y-2">
                <ChecklistItem label="PA application form completed" />
                <ChecklistItem label="Site plan at 1:500 with RED boundary" />
                <ChecklistItem label="Floor plans (all levels)" />
                <ChecklistItem label="Elevations (all sides)" />
                <ChecklistItem label="Sections (minimum 2)" />
                <ChecklistItem label="Shelter positioning matches Faces package" />
                <ChecklistItem label="Foundation details included" />
                <ChecklistItem label="Services containment shown" />
              </div>
            </div>

            {/* Review Decision */}
            <div className="space-y-3">
              <Label>Your Decision</Label>
              <div className="flex gap-2">
                <Button
                  variant={reviewDecision === 'approved' ? 'default' : 'outline'}
                  onClick={() => setReviewDecision('approved')}
                  className={reviewDecision === 'approved' ? 'bg-green-600 hover:bg-green-700' : ''}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Approve
                </Button>
                <Button
                  variant={reviewDecision === 'amendments_requested' ? 'default' : 'outline'}
                  onClick={() => setReviewDecision('amendments_requested')}
                  className={reviewDecision === 'amendments_requested' ? 'bg-orange-600 hover:bg-orange-700' : ''}
                >
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Request Amendments
                </Button>
              </div>
            </div>

            {/* Review Notes */}
            <div className="space-y-2">
              <Label>Review Notes</Label>
              <Textarea
                value={reviewNotes}
                onChange={(e) => setReviewNotes(e.target.value)}
                placeholder="Add any comments or feedback..."
                rows={4}
              />
            </div>

            {/* Amendments (if requesting changes) */}
            {reviewDecision === 'amendments_requested' && (
              <div className="space-y-2">
                <Label>Required Amendments *</Label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newAmendment}
                    onChange={(e) => setNewAmendment(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addAmendment()}
                    placeholder="e.g., Add north arrow to site plan"
                    className="flex-1 px-3 py-2 border rounded-md"
                  />
                  <Button onClick={addAmendment} type="button">
                    Add
                  </Button>
                </div>
                {amendments.length > 0 && (
                  <ul className="space-y-2 mt-2">
                    {amendments.map((amendment, idx) => (
                      <li key={idx} className="flex items-center justify-between p-2 border rounded">
                        <span className="text-sm">{amendment}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeAmendment(idx)}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Submit Button */}
            <div className="pt-4">
              {reviewDecision === 'approved' && !otherPartyReviewed && (
                <Alert className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Both Council and Faces must approve before the application can be submitted to PA Malta.
                  </AlertDescription>
                </Alert>
              )}
              
              <Button
                onClick={handleSubmitReview}
                disabled={!reviewDecision || submitting}
                className="w-full"
                size="lg"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function DocumentItem({ 
  name, 
  category, 
  onDownload 
}: { 
  name: string
  category: string
  onDownload: () => void 
}) {
  return (
    <div className="flex items-center justify-between p-2 hover:bg-muted/50 rounded">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium">{name}</p>
          <p className="text-xs text-muted-foreground">{category}</p>
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={onDownload}>
        <Download className="h-4 w-4" />
      </Button>
    </div>
  )
}

function ChecklistItem({ label }: { label: string }) {
  const [checked, setChecked] = useState(false)
  
  return (
    <div className="flex items-center space-x-2">
      <Checkbox 
        id={label} 
        checked={checked}
        onCheckedChange={(checked) => setChecked(checked as boolean)}
      />
      <label
        htmlFor={label}
        className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
      >
        {label}
      </label>
    </div>
  )
}
