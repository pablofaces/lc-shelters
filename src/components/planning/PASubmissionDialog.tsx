import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { FileText, ExternalLink, Upload } from 'lucide-react'

interface PASubmissionDialogProps {
  projectId: string
  architectInvitationId?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function PASubmissionDialog({
  projectId,
  architectInvitationId,
  open,
  onOpenChange,
  onSuccess
}: PASubmissionDialogProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    pa_reference_number: '',
    pa_portal_link: ''
  })
  const [documents, setDocuments] = useState<File[]>([])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setDocuments(prev => [...prev, ...files])
  }

  const removeDocument = (index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.pa_reference_number) {
      toast({
        title: 'PA Reference Required',
        description: 'Please enter the PA Malta reference number',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Upload documents to storage
      const uploadPromises = documents.map(async (file) => {
        const filePath = `planning/${projectId}/${Date.now()}_${file.name}`
        
        const { error } = await supabase.storage
          .from('documents')
          .upload(filePath, file)

        if (error) throw error

        // Create document record
        await supabase.from('documents').insert({
          project_id: projectId,
          file_name: file.name,
          file_path: filePath,
          file_size: file.size,
          mime_type: file.type,
          category: 'planning_application',
          uploaded_by: user.id
        })
      })

      await Promise.all(uploadPromises)

      // Submit PA application
      const { error: submitError } = await supabase.rpc('submit_pa_application', {
        p_project_id: projectId,
        p_architect_invitation_id: architectInvitationId || null,
        p_pa_reference_number: formData.pa_reference_number,
        p_pa_portal_link: formData.pa_portal_link || null,
        p_submitted_by: user.id
      })

      if (submitError) throw submitError

      toast({
        title: 'PA Application Submitted',
        description: `Application ${formData.pa_reference_number} has been submitted to PA Malta`
      })

      // Reset form
      setFormData({ pa_reference_number: '', pa_portal_link: '' })
      setDocuments([])
      
      onOpenChange(false)
      onSuccess?.()
    } catch (error: any) {
      console.error('Error submitting PA application:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit PA application',
        variant: 'destructive'
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Submit PA Malta Application</DialogTitle>
          <DialogDescription>
            Submit the planning application to PA Malta and track its progress
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* PA Reference Number */}
          <div className="space-y-2">
            <Label htmlFor="pa_reference">
              PA Malta Reference Number *
            </Label>
            <Input
              id="pa_reference"
              value={formData.pa_reference_number}
              onChange={(e) => setFormData(prev => ({ ...prev, pa_reference_number: e.target.value }))}
              placeholder="e.g., PA/12345/24"
              required
            />
            <p className="text-xs text-muted-foreground">
              The reference number assigned by PA Malta
            </p>
          </div>

          {/* PA Portal Link */}
          <div className="space-y-2">
            <Label htmlFor="pa_portal_link">
              <ExternalLink className="inline h-4 w-4 mr-1" />
              PA Malta Portal Link
            </Label>
            <Input
              id="pa_portal_link"
              type="url"
              value={formData.pa_portal_link}
              onChange={(e) => setFormData(prev => ({ ...prev, pa_portal_link: e.target.value }))}
              placeholder="https://pa.org.mt/..."
            />
            <p className="text-xs text-muted-foreground">
              Link to the application on PA Malta's portal (optional)
            </p>
          </div>

          {/* Document Upload */}
          <div className="space-y-2">
            <Label>Supporting Documents</Label>
            <div className="border-2 border-dashed rounded-lg p-4">
              <input
                type="file"
                multiple
                onChange={handleFileSelect}
                className="hidden"
                id="pa-documents"
                accept=".pdf,.doc,.docx"
              />
              <label htmlFor="pa-documents" className="cursor-pointer">
                <div className="flex flex-col items-center gap-2">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Click to upload PA application documents
                  </p>
                  <p className="text-xs text-muted-foreground">
                    PDF, DOC, DOCX (max 50MB each)
                  </p>
                </div>
              </label>
            </div>

            {documents.length > 0 && (
              <div className="space-y-2 mt-3">
                <p className="text-sm font-medium">{documents.length} file(s) selected:</p>
                {documents.map((file, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{file.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(file.size / 1024 / 1024).toFixed(2)} MB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeDocument(idx)}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
            <h4 className="font-medium text-sm text-blue-900 mb-2">What happens next?</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Application status will be tracked in the system</li>
              <li>• You'll be notified of consultations (Transport Malta, etc.)</li>
              <li>• Track additional information requests</li>
              <li>• Upload the decision notice when received</li>
              <li>• Faces NGO will be kept informed of progress</li>
            </ul>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit to PA Malta'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
