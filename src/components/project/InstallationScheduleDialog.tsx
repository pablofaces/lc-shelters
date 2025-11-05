import * as React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Calendar, User, Mail, Phone, Clock, AlertCircle, Loader2 } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { InstallationScheduleFormData } from "@/domain/entities/milestone4"

interface InstallationScheduleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  onScheduled?: () => void
}

export function InstallationScheduleDialog({
  open,
  onOpenChange,
  projectId,
  onScheduled
}: InstallationScheduleDialogProps) {
  const [formData, setFormData] = useState<InstallationScheduleFormData>({
    contractor_name: '',
    contractor_contact: '',
    contractor_email: '',
    scheduled_date: '',
    estimated_duration_days: 7,
    notes: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleInputChange = (field: keyof InstallationScheduleFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const validateForm = () => {
    if (!formData.contractor_name.trim()) {
      setError('Contractor name is required')
      return false
    }

    if (!formData.scheduled_date) {
      setError('Scheduled date is required')
      return false
    }

    // Check if date is in the future
    const scheduledDate = new Date(formData.scheduled_date)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    if (scheduledDate < today) {
      setError('Scheduled date must be today or in the future')
      return false
    }

    return true
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    setLoading(true)
    setError(null)

    try {
      const { data, error: rpcError } = await supabase.rpc('schedule_installation', {
        p_project_id: projectId,
        p_contractor_name: formData.contractor_name,
        p_contractor_contact: formData.contractor_contact || null,
        p_contractor_email: formData.contractor_email || null,
        p_scheduled_date: formData.scheduled_date,
        p_estimated_duration_days: formData.estimated_duration_days || null,
        p_notes: formData.notes || null
      })

      if (rpcError) throw rpcError

      if (data && !data.success) {
        throw new Error(data.error || 'Failed to schedule installation')
      }

      toast({
        title: "Installation Scheduled",
        description: `Installation scheduled for ${new Date(formData.scheduled_date).toLocaleDateString()}`,
      })

      onScheduled?.()
      onOpenChange(false)

      // Reset form
      setFormData({
        contractor_name: '',
        contractor_contact: '',
        contractor_email: '',
        scheduled_date: '',
        estimated_duration_days: 7,
        notes: ''
      })

    } catch (err: any) {
      console.error('Error scheduling installation:', err)
      setError(err.message || 'Failed to schedule installation')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Schedule Installation
          </DialogTitle>
          <DialogDescription>
            Schedule the bus shelter installation with contractor details and timeline.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Contractor Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Contractor Information</h3>
            
            <div>
              <Label htmlFor="contractor-name">Contractor Name *</Label>
              <div className="relative mt-1">
                <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  id="contractor-name"
                  value={formData.contractor_name}
                  onChange={(e) => handleInputChange('contractor_name', e.target.value)}
                  placeholder="ABC Construction Ltd"
                  className="pl-10"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="contractor-contact">Contact Number</Label>
                <div className="relative mt-1">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="contractor-contact"
                    value={formData.contractor_contact}
                    onChange={(e) => handleInputChange('contractor_contact', e.target.value)}
                    placeholder="+356 1234 5678"
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="contractor-email">Email Address</Label>
                <div className="relative mt-1">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="contractor-email"
                    type="email"
                    value={formData.contractor_email}
                    onChange={(e) => handleInputChange('contractor_email', e.target.value)}
                    placeholder="contractor@example.com"
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Schedule Information */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Schedule Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="scheduled-date">Scheduled Date *</Label>
                <div className="relative mt-1">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="scheduled-date"
                    type="date"
                    value={formData.scheduled_date}
                    onChange={(e) => handleInputChange('scheduled_date', e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="pl-10"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="estimated-duration">Estimated Duration (days)</Label>
                <div className="relative mt-1">
                  <Clock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="estimated-duration"
                    type="number"
                    min="1"
                    max="90"
                    value={formData.estimated_duration_days}
                    onChange={(e) => handleInputChange('estimated_duration_days', parseInt(e.target.value) || 7)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              placeholder="Any special instructions or requirements..."
              rows={3}
              className="mt-1"
            />
          </div>

          {/* Info Alert */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Scheduling the installation will create default milestones: Civil Works, Shelter Delivery, 
              Installation, and Final Inspection. You can track progress and update each milestone status.
            </AlertDescription>
          </Alert>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Scheduling...
              </>
            ) : (
              <>
                <Calendar className="h-4 w-4 mr-2" />
                Schedule Installation
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
