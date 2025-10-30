import { useState } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { EmailService } from '@/services/EmailService'
import { Mail, Building2, User, Phone, FileText } from 'lucide-react'

interface ArchitectInviteDialogProps {
  projectId: string
  tenantId: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

export function ArchitectInviteDialog({
  projectId,
  tenantId,
  open,
  onOpenChange,
  onSuccess
}: ArchitectInviteDialogProps) {
  const { toast } = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    architect_firm_name: '',
    architect_name: '',
    architect_email: '',
    architect_phone: '',
    architect_license_number: '',
    invitation_notes: ''
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.architect_firm_name || !formData.architect_name || !formData.architect_email) {
      toast({
        title: 'Required fields missing',
        description: 'Please fill in firm name, architect name, and email',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Create architect invitation
      const { data: result, error } = await supabase.rpc('create_architect_invitation', {
        p_project_id: projectId,
        p_architect_email: formData.architect_email,
        p_architect_name: formData.architect_name,
        p_architect_firm_name: formData.architect_firm_name || null,
        p_architect_license_number: formData.architect_license_number || null,
        p_architect_phone: formData.architect_phone || null,
        p_invitation_notes: formData.invitation_notes || null,
        p_invited_by: user.id
      })

      if (error) throw error

      // Get project details for email
      const { data: project } = await supabase
        .from('projects')
        .select('bus_stop_id, street_name, locality')
        .eq('id', projectId)
        .single()

      // Send email notification
      if (project && result) {
        const portalUrl = `${window.location.origin}/architect/${result.invitation_token}`
        const expiresAt = new Date(result.expires_at).toLocaleDateString()
        
        await EmailService.sendArchitectInvitation({
          architectEmail: formData.architect_email,
          architectName: formData.architect_name,
          architectFirmName: formData.architect_firm_name,
          busStopId: project.bus_stop_id,
          streetName: project.street_name,
          locality: project.locality,
          councilName: tenantId, // Will be enriched from tenant
          invitedByName: user.email || 'Council',
          expiresAt,
          architectPortalUrl: portalUrl,
          architectLicenseNumber: formData.architect_license_number || 'N/A',
          projectId
        })
      }

      toast({
        title: 'Architect Invited',
        description: `Invitation sent to ${formData.architect_name}. They have 60 days to submit the PA application draft.`
      })

      // Reset form
      setFormData({
        architect_firm_name: '',
        architect_name: '',
        architect_email: '',
        architect_phone: '',
        architect_license_number: '',
        invitation_notes: ''
      })

      onOpenChange(false)
      onSuccess?.()
    } catch (error: any) {
      console.error('Error inviting architect:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to invite architect',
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
          <DialogTitle>Invite Architect</DialogTitle>
          <DialogDescription>
            Send a secure invitation to an architect to prepare the PA Malta application.
            They will have 60 days to submit a draft for your review.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Firm Name */}
          <div className="space-y-2">
            <Label htmlFor="firm_name">
              <Building2 className="inline h-4 w-4 mr-1" />
              Architectural Firm Name *
            </Label>
            <Input
              id="firm_name"
              value={formData.architect_firm_name}
              onChange={(e) => setFormData(prev => ({ ...prev, architect_firm_name: e.target.value }))}
              placeholder="e.g., Smith & Partners Architects"
              required
            />
          </div>

          {/* Architect Name */}
          <div className="space-y-2">
            <Label htmlFor="architect_name">
              <User className="inline h-4 w-4 mr-1" />
              Architect Name *
            </Label>
            <Input
              id="architect_name"
              value={formData.architect_name}
              onChange={(e) => setFormData(prev => ({ ...prev, architect_name: e.target.value }))}
              placeholder="e.g., John Smith"
              required
            />
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="architect_email">
              <Mail className="inline h-4 w-4 mr-1" />
              Email Address *
            </Label>
            <Input
              id="architect_email"
              type="email"
              value={formData.architect_email}
              onChange={(e) => setFormData(prev => ({ ...prev, architect_email: e.target.value }))}
              placeholder="e.g., john@smitharch.com"
              required
            />
            <p className="text-xs text-muted-foreground">
              A secure magic link will be sent to this email
            </p>
          </div>

          {/* Phone (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="architect_phone">
              <Phone className="inline h-4 w-4 mr-1" />
              Phone Number
            </Label>
            <Input
              id="architect_phone"
              type="tel"
              value={formData.architect_phone}
              onChange={(e) => setFormData(prev => ({ ...prev, architect_phone: e.target.value }))}
              placeholder="e.g., +356 1234 5678"
            />
          </div>

          {/* License Number (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="license_number">
              <FileText className="inline h-4 w-4 mr-1" />
              Architect License Number
            </Label>
            <Input
              id="license_number"
              value={formData.architect_license_number}
              onChange={(e) => setFormData(prev => ({ ...prev, architect_license_number: e.target.value }))}
              placeholder="e.g., ARCH/2024/001"
            />
          </div>

          {/* Info Box */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
            <h4 className="font-medium text-sm text-blue-900 mb-2">What happens next?</h4>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Architect receives secure magic link via email</li>
              <li>• They can download Faces positioning package</li>
              <li>• They prepare PA application draft</li>
              <li>• Draft is submitted for your review (and Faces review)</li>
              <li>• Both you and Faces must approve before PA submission</li>
              <li>• Link expires after 90 days</li>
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
              {submitting ? 'Sending Invitation...' : 'Send Invitation'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
