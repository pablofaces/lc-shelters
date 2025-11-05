import * as React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Clock, AlertCircle, Loader2 } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"

interface ArchitectExtensionRequestDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  invitationToken: string
  onExtensionRequested?: () => void
}

export function ArchitectExtensionRequestDialog({
  open,
  onOpenChange,
  invitationToken,
  onExtensionRequested
}: ArchitectExtensionRequestDialogProps) {
  const [reason, setReason] = useState('')
  const [requestedDays, setRequestedDays] = useState('14')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleSubmit = async () => {
    if (!reason.trim()) {
      setError('Please provide a reason for the extension request')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Call RPC function
      const { data, error: rpcError } = await supabase.rpc('request_architect_extension', {
        p_invitation_token: invitationToken,
        p_reason: reason,
        p_requested_days: parseInt(requestedDays)
      })

      if (rpcError) throw rpcError

      if (!data?.success) {
        throw new Error(data?.error || 'Failed to submit extension request')
      }

      toast({
        title: "Extension Requested",
        description: "Your extension request has been submitted for review.",
      })

      onExtensionRequested?.()
      onOpenChange(false)

      // Reset form
      setReason('')
      setRequestedDays('14')

    } catch (err: any) {
      console.error('Error requesting extension:', err)
      setError(err.message || 'Failed to submit extension request')
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    setReason('')
    setRequestedDays('14')
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Request Extension
          </DialogTitle>
          <DialogDescription>
            Your invitation has expired. Request additional time to complete the PA application.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label htmlFor="requested-days">Extension Period</Label>
            <Select value={requestedDays} onValueChange={setRequestedDays}>
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="14">14 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="reason">Reason for Extension *</Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please explain why you need additional time..."
              rows={3}
              className="mt-1"
            />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleCancel} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading || !reason.trim()}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Clock className="h-4 w-4 mr-2" />
                Request Extension
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
