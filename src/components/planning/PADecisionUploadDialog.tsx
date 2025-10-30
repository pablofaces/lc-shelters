import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { Upload, FileText, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import type { PADecisionType } from '@/domain/entities/planning'

interface PADecisionUploadDialogProps {
  applicationId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function PADecisionUploadDialog({
  applicationId,
  open,
  onOpenChange,
  onSuccess
}: PADecisionUploadDialogProps) {
  const { toast } = useToast()
  const [uploading, setUploading] = useState(false)
  const [decisionType, setDecisionType] = useState<PADecisionType | ''>('')
  const [decisionNotes, setDecisionNotes] = useState('')
  const [conditions, setConditions] = useState<string[]>([])
  const [newCondition, setNewCondition] = useState('')
  const [decisionNotice, setDecisionNotice] = useState<File | null>(null)

  const addCondition = () => {
    if (newCondition.trim()) {
      setConditions(prev => [...prev, newCondition.trim()])
      setNewCondition('')
    }
  }

  const removeCondition = (index: number) => {
    setConditions(prev => prev.filter((_, i) => i !== index))
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setDecisionNotice(file)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!decisionType) {
      toast({
        title: 'Decision type required',
        description: 'Please select the decision type',
        variant: 'destructive'
      })
      return
    }

    if (!decisionNotice) {
      toast({
        title: 'Decision notice required',
        description: 'Please upload the PA decision notice',
        variant: 'destructive'
      })
      return
    }

    if (decisionType === 'approved_with_conditions' && conditions.length === 0) {
      toast({
        title: 'Conditions required',
        description: 'Please specify at least one condition',
        variant: 'destructive'
      })
      return
    }

    setUploading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Upload decision notice to storage
      const filePath = `planning/decisions/${applicationId}/${Date.now()}_${decisionNotice.name}`
      
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filePath, decisionNotice)

      if (uploadError) throw uploadError

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('documents')
        .getPublicUrl(filePath)

      // Upload decision
      const { error: decisionError } = await supabase.rpc('upload_pa_decision_notice', {
        p_application_id: applicationId,
        p_decision_type: decisionType,
        p_decision_notice_url: publicUrl,
        p_decision_notes: decisionNotes || null,
        p_conditions: decisionType === 'approved_with_conditions' ? conditions : null,
        p_user_id: user.id
      })

      if (decisionError) throw decisionError

      toast({
        title: 'Decision Uploaded',
        description: `PA decision (${decisionType}) has been recorded`
      })

      // Reset form
      setDecisionType('')
      setDecisionNotes('')
      setConditions([])
      setDecisionNotice(null)
      
      onOpenChange(false)
      onSuccess?.()
    } catch (error: any) {
      console.error('Error uploading decision:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to upload decision notice',
        variant: 'destructive'
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Upload PA Decision Notice</DialogTitle>
          <DialogDescription>
            Upload the official decision notice from PA Malta
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Decision Type */}
          <div className="space-y-3">
            <Label>Decision Type *</Label>
            <RadioGroup value={decisionType} onValueChange={(value) => setDecisionType(value as PADecisionType)}>
              <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/50">
                <RadioGroupItem value="approved" id="approved" />
                <Label htmlFor="approved" className="flex items-center gap-2 cursor-pointer flex-1">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="font-medium">Approved</p>
                    <p className="text-xs text-muted-foreground">Application approved without conditions</p>
                  </div>
                </Label>
              </div>

              <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/50">
                <RadioGroupItem value="approved_with_conditions" id="approved_conditions" />
                <Label htmlFor="approved_conditions" className="flex items-center gap-2 cursor-pointer flex-1">
                  <AlertCircle className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="font-medium">Approved with Conditions</p>
                    <p className="text-xs text-muted-foreground">Application approved subject to conditions</p>
                  </div>
                </Label>
              </div>

              <div className="flex items-center space-x-2 p-3 border rounded-lg hover:bg-muted/50">
                <RadioGroupItem value="refused" id="refused" />
                <Label htmlFor="refused" className="flex items-center gap-2 cursor-pointer flex-1">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <div>
                    <p className="font-medium">Refused</p>
                    <p className="text-xs text-muted-foreground">Application refused</p>
                  </div>
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* Conditions (if approved with conditions) */}
          {decisionType === 'approved_with_conditions' && (
            <div className="space-y-2">
              <Label>Conditions *</Label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCondition}
                  onChange={(e) => setNewCondition(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addCondition())}
                  placeholder="Enter a condition..."
                  className="flex-1 px-3 py-2 border rounded-md"
                />
                <Button type="button" onClick={addCondition}>
                  Add
                </Button>
              </div>
              {conditions.length > 0 && (
                <ul className="space-y-2 mt-2">
                  {conditions.map((condition, idx) => (
                    <li key={idx} className="flex items-center justify-between p-2 border rounded">
                      <span className="text-sm">{condition}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeCondition(idx)}
                      >
                        <XCircle className="h-4 w-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Decision Notes */}
          <div className="space-y-2">
            <Label>Decision Notes</Label>
            <Textarea
              value={decisionNotes}
              onChange={(e) => setDecisionNotes(e.target.value)}
              placeholder="Add any notes about the decision..."
              rows={4}
            />
          </div>

          {/* Decision Notice Upload */}
          <div className="space-y-2">
            <Label>Decision Notice Document *</Label>
            <div className="border-2 border-dashed rounded-lg p-4">
              <input
                type="file"
                onChange={handleFileSelect}
                className="hidden"
                id="decision-notice"
                accept=".pdf"
              />
              <label htmlFor="decision-notice" className="cursor-pointer">
                <div className="flex flex-col items-center gap-2">
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Click to upload decision notice
                  </p>
                  <p className="text-xs text-muted-foreground">
                    PDF only (max 50MB)
                  </p>
                </div>
              </label>
            </div>

            {decisionNotice && (
              <div className="flex items-center justify-between p-3 border rounded mt-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{decisionNotice.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(decisionNotice.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setDecisionNotice(null)}
                >
                  Remove
                </Button>
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className={`p-4 rounded-md border-2 ${
            decisionType === 'approved' || decisionType === 'approved_with_conditions'
              ? 'bg-green-50 border-green-300'
              : decisionType === 'refused'
              ? 'bg-red-50 border-red-300'
              : 'bg-blue-50 border-blue-300'
          }`}>
            <h4 className="font-medium text-sm mb-2">What happens next?</h4>
            <ul className="text-sm space-y-1">
              {decisionType === 'approved' && (
                <>
                  <li>• Project status will be updated to "PA Approved"</li>
                  <li>• Faces NGO will be notified</li>
                  <li>• Installation can be scheduled</li>
                </>
              )}
              {decisionType === 'approved_with_conditions' && (
                <>
                  <li>• Project status will be updated to "PA Approved with Conditions"</li>
                  <li>• Conditions must be satisfied before installation</li>
                  <li>• Faces NGO will be notified</li>
                </>
              )}
              {decisionType === 'refused' && (
                <>
                  <li>• Project status will be updated to "PA Refused"</li>
                  <li>• Faces NGO will be notified</li>
                  <li>• Project may need to be revised or cancelled</li>
                </>
              )}
            </ul>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={uploading || !decisionType || !decisionNotice}>
              {uploading ? 'Uploading...' : 'Upload Decision'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
