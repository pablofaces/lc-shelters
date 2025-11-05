import * as React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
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
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Clock, CheckCircle2, XCircle, AlertCircle, Loader2, User, Calendar } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"

interface ExtensionRequest {
  id: string
  architect_invitation_id: string
  reason: string
  requested_days: number
  status: string
  created_at: string
  invitation?: {
    architect_email: string
    project_id: string
    expires_at: string
  }
}

interface ArchitectExtensionApprovalDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  extensionRequest: ExtensionRequest | null
  onDecisionMade?: () => void
}

export function ArchitectExtensionApprovalDialog({
  open,
  onOpenChange,
  extensionRequest,
  onDecisionMade
}: ArchitectExtensionApprovalDialogProps) {
  const [decision, setDecision] = useState<'approve' | 'deny' | null>(null)
  const [adminNotes, setAdminNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleDecision = async (action: 'approve' | 'deny') => {
    if (!extensionRequest) return

    setLoading(true)
    setError(null)

    try {
      const rpcFunction = action === 'approve' ? 'approve_architect_extension' : 'deny_architect_extension'

      const { data, error: rpcError } = await supabase.rpc(rpcFunction, {
        p_extension_request_id: extensionRequest.id,
        p_admin_notes: adminNotes
      })

      if (rpcError) throw rpcError

      if (!data?.success) {
        throw new Error(data?.error || `Failed to ${action} extension`)
      }

      toast({
        title: action === 'approve' ? "Extension Approved" : "Extension Denied",
        description: action === 'approve'
          ? `The architect now has ${extensionRequest.requested_days} additional days.`
          : "The extension request has been denied.",
      })

      onDecisionMade?.()
      onOpenChange(false)

      // Reset form
      setDecision(null)
      setAdminNotes('')

    } catch (err: any) {
      console.error(`Error ${action}ing extension:`, err)
      setError(err.message || `Failed to ${action} extension`)
    } finally {
      setLoading(false)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (!extensionRequest) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Extension Request Review
          </DialogTitle>
          <DialogDescription>
            Review and decide on the architect's extension request.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Request Details */}
          <Card>
            <CardContent className="pt-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">
                      {extensionRequest.invitation?.architect_email}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-orange-600">
                    Extension Requested
                  </Badge>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Requested:</span>
                    <div className="font-medium">{extensionRequest.requested_days} days</div>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Date:</span>
                    <div className="font-medium">{formatDate(extensionRequest.created_at)}</div>
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">Reason</Label>
                  <p className="text-sm text-muted-foreground mt-1 bg-gray-50 p-3 rounded">
                    {extensionRequest.reason}
                  </p>
                </div>

                {extensionRequest.invitation && (
                  <div className="text-xs text-muted-foreground">
                    Current invitation expires: {formatDate(extensionRequest.invitation.expires_at)}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Decision */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Your Decision</Label>
            <div className="flex gap-2">
              <Button
                variant={decision === 'approve' ? 'default' : 'outline'}
                onClick={() => setDecision('approve')}
                className="flex-1"
                disabled={loading}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Approve
              </Button>
              <Button
                variant={decision === 'deny' ? 'destructive' : 'outline'}
                onClick={() => setDecision('deny')}
                className="flex-1"
                disabled={loading}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Deny
              </Button>
            </div>
          </div>

          {/* Admin Notes */}
          <div>
            <Label htmlFor="admin-notes">Notes (optional)</Label>
            <Textarea
              id="admin-notes"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder="Add any notes about your decision..."
              rows={2}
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
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          {decision && (
            <Button
              onClick={() => handleDecision(decision)}
              disabled={loading}
              variant={decision === 'approve' ? 'default' : 'destructive'}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : decision === 'approve' ? (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Approve Extension
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 mr-2" />
                  Deny Extension
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
