import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { Upload, FileText, Calendar, AlertCircle } from 'lucide-react'
import type { PADecisionType } from '@/domain/entities/pa'

interface PADecisionUploadDialogProps {
  projectId: string
  projectBusStopId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function PADecisionUploadDialog({
  projectId,
  projectBusStopId,
  open,
  onOpenChange,
  onSuccess
}: PADecisionUploadDialogProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [formData, setFormData] = useState({
    decision_type: '' as PADecisionType,
    decision_date: '',
    decision_notes: '',
    conditions: [] as Array<{number: number, text: string, type: string}>
  })

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      if (!['application/pdf', 'image/jpeg', 'image/png'].includes(file.type)) {
        toast({
          title: 'Invalid file type',
          description: 'Please upload a PDF or image file',
          variant: 'destructive'
        })
        return
      }

      // Validate file size (10MB max)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'File too large',
          description: 'Please upload a file smaller than 10MB',
          variant: 'destructive'
        })
        return
      }

      setUploadedFile(file)
    }
  }

  const addCondition = () => {
    setFormData(prev => ({
      ...prev,
      conditions: [...prev.conditions, { number: prev.conditions.length + 1, text: '', type: 'technical' }]
    }))
  }

  const updateCondition = (index: number, field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.map((cond, i) =>
        i === index ? { ...cond, [field]: value } : cond
      )
    }))
  }

  const removeCondition = (index: number) => {
    setFormData(prev => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.decision_type || !formData.decision_date) {
      toast({
        title: 'Required fields missing',
        description: 'Please select decision type and date',
        variant: 'destructive'
      })
      return
    }

    if (!uploadedFile) {
      toast({
        title: 'Decision notice required',
        description: 'Please upload the PA decision notice document',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    try {
      // Upload document
      const fileName = `pa_decision_${projectBusStopId}_${Date.now()}.${uploadedFile.name.split('.').pop()}`
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, uploadedFile)

      if (uploadError) throw uploadError

      // Create document record
      const { data: docData, error: docError } = await supabase
        .from('documents')
        .insert({
          project_id: projectId,
          filename: uploadedFile.name,
          file_path: uploadData.path,
          file_size: uploadedFile.size,
          mime_type: uploadedFile.type,
          category: 'planning_decision_notice'
        })
        .select()
        .single()

      if (docError) throw docError

      // Record PA decision
      const conditions = formData.decision_type === 'conditional' && formData.conditions.length > 0
        ? formData.conditions
        : null

      const { error: decisionError } = await supabase.rpc('record_pa_decision', {
        p_project_id: projectId,
        p_decision_type: formData.decision_type,
        p_decision_date: formData.decision_date,
        p_decision_notes: formData.decision_notes || null,
        p_decision_document_id: docData.id,
        p_conditions: conditions ? JSON.stringify(conditions) : null
      })

      if (decisionError) throw decisionError

      toast({
        title: 'PA Decision Recorded',
        description: `Decision recorded for project ${projectBusStopId}. Status updated to ${formData.decision_type}.`
      })

      // Reset form
      setFormData({
        decision_type: '' as PADecisionType,
        decision_date: '',
        decision_notes: '',
        conditions: []
      })
      setUploadedFile(null)

      onOpenChange(false)
      onSuccess?.()
    } catch (error: any) {
      console.error('Error recording PA decision:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to record PA decision',
        variant: 'destructive'
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record PA Decision</DialogTitle>
          <DialogDescription>
            Upload the Planning Authority decision notice and record the outcome for project {projectBusStopId}.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Decision Type */}
          <div className="space-y-2">
            <Label htmlFor="decision_type">
              <AlertCircle className="inline h-4 w-4 mr-1" />
              Decision Type *
            </Label>
            <Select value={formData.decision_type} onValueChange={(value: PADecisionType) =>
              setFormData(prev => ({ ...prev, decision_type: value }))
            }>
              <SelectTrigger>
                <SelectValue placeholder="Select decision type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="conditional">Conditional Approval</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="withdrawn">Withdrawn</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Decision Date */}
          <div className="space-y-2">
            <Label htmlFor="decision_date">
              <Calendar className="inline h-4 w-4 mr-1" />
              Decision Date *
            </Label>
            <Input
              id="decision_date"
              type="date"
              value={formData.decision_date}
              onChange={(e) => setFormData(prev => ({ ...prev, decision_date: e.target.value }))}
              required
            />
          </div>

          {/* Decision Notes */}
          <div className="space-y-2">
            <Label htmlFor="decision_notes">
              <FileText className="inline h-4 w-4 mr-1" />
              Decision Notes
            </Label>
            <Textarea
              id="decision_notes"
              value={formData.decision_notes}
              onChange={(e) => setFormData(prev => ({ ...prev, decision_notes: e.target.value }))}
              placeholder="Additional notes about the decision..."
              rows={3}
            />
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <Label htmlFor="decision_file">
              <Upload className="inline h-4 w-4 mr-1" />
              Decision Notice Document *
            </Label>
            <Input
              id="decision_file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileUpload}
              required
            />
            {uploadedFile && (
              <p className="text-sm text-green-600">
                ✓ {uploadedFile.name} ({(uploadedFile.size / 1024 / 1024).toFixed(1)}MB)
              </p>
            )}
            <p className="text-xs text-gray-500">
              Upload the PA decision notice (PDF, JPG, or PNG, max 10MB)
            </p>
          </div>

          {/* Conditions for Conditional Approvals */}
          {formData.decision_type === 'conditional' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-medium">Conditions</Label>
                <Button type="button" variant="outline" size="sm" onClick={addCondition}>
                  Add Condition
                </Button>
              </div>

              {formData.conditions.map((condition, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">Condition {condition.number}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeCondition(index)}
                      className="text-red-600 hover:text-red-700"
                    >
                      Remove
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <Label>Type</Label>
                      <Select
                        value={condition.type}
                        onValueChange={(value) => updateCondition(index, 'type', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="design">Design</SelectItem>
                          <SelectItem value="technical">Technical</SelectItem>
                          <SelectItem value="environmental">Environmental</SelectItem>
                          <SelectItem value="legal">Legal</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label>Condition Text</Label>
                    <Textarea
                      value={condition.text}
                      onChange={(e) => updateCondition(index, 'text', e.target.value)}
                      placeholder="Describe the condition..."
                      rows={2}
                    />
                  </div>
                </div>
              ))}

              {formData.conditions.length === 0 && (
                <p className="text-sm text-gray-500 italic">
                  Add conditions that must be met for this approval
                </p>
              )}
            </div>
          )}

          {/* Submit Button */}
          <div className="flex justify-end space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Recording...' : 'Record Decision'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
