import * as React from "react"
import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Clock,
  User,
  MessageSquare,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Calendar
} from "lucide-react"
import { format } from "date-fns"

interface ExtensionRequest {
  id: string
  project_id: string
  surveyor_email: string
  surveyor_name?: string
  requested_days: number
  reason: string
  status: 'pending' | 'approved' | 'denied'
  requested_at: string
  reviewed_at?: string
  reviewed_by?: string
  admin_notes?: string
}

interface ExtensionRequestCardProps {
  request: ExtensionRequest
  onApprove: (requestId: string, notes?: string) => Promise<void>
  onDeny: (requestId: string, notes?: string) => Promise<void>
  loading?: boolean
}

export function ExtensionRequestCard({
  request,
  onApprove,
  onDeny,
  loading = false
}: ExtensionRequestCardProps) {
  const [adminNotes, setAdminNotes] = useState('')
  const [showResponseForm, setShowResponseForm] = useState(false)

  const getStatusInfo = () => {
    switch (request.status) {
      case 'pending':
        return {
          label: 'Pending Review',
          color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          icon: <Clock className="h-4 w-4" />,
          description: 'Awaiting your approval decision'
        }
      case 'approved':
        return {
          label: 'Approved',
          color: 'bg-green-100 text-green-800 border-green-200',
          icon: <CheckCircle2 className="h-4 w-4" />,
          description: 'Extension request has been approved'
        }
      case 'denied':
        return {
          label: 'Denied',
          color: 'bg-red-100 text-red-800 border-red-200',
          icon: <XCircle className="h-4 w-4" />,
          description: 'Extension request has been denied'
        }
      default:
        return {
          label: 'Unknown',
          color: 'bg-gray-100 text-gray-800 border-gray-200',
          icon: <AlertTriangle className="h-4 w-4" />,
          description: 'Status unknown'
        }
    }
  }

  const statusInfo = getStatusInfo()
  const isPending = request.status === 'pending'

  const handleApprove = async () => {
    try {
      await onApprove(request.id, adminNotes.trim() || undefined)
      setShowResponseForm(false)
      setAdminNotes('')
    } catch (error) {
      console.error('Failed to approve extension:', error)
    }
  }

  const handleDeny = async () => {
    try {
      await onDeny(request.id, adminNotes.trim() || undefined)
      setShowResponseForm(false)
      setAdminNotes('')
    } catch (error) {
      console.error('Failed to deny extension:', error)
    }
  }

  return (
    <Card className={isPending ? "border-yellow-300 border-2" : ""}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg">Extension Request</CardTitle>
            <Badge className={statusInfo.color}>
              {statusInfo.icon}
              <span className="ml-1">{statusInfo.label}</span>
            </Badge>
          </div>
          {isPending && (
            <Badge className="bg-orange-100 text-orange-800 border-orange-200 animate-pulse">
              <Clock className="h-3 w-3 mr-1" />
              Action Required
            </Badge>
          )}
        </div>
        <CardDescription>{statusInfo.description}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Surveyor Info */}
        <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
          <User className="h-4 w-4 text-gray-500" />
          <div className="text-sm">
            <div className="font-medium">
              {request.surveyor_name || 'Surveyor'}
            </div>
            <div className="text-gray-600">{request.surveyor_email}</div>
          </div>
        </div>

        {/* Request Details */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-gray-500" />
            <div>
              <div className="font-medium">Requested</div>
              <div className="text-gray-600">{format(new Date(request.requested_at), 'MMM d, yyyy')}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-gray-500" />
            <div>
              <div className="font-medium">Extension</div>
              <div className="text-gray-600">{request.requested_days} days</div>
            </div>
          </div>
        </div>

        {/* Request Reason */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-gray-500" />
            <span className="font-medium text-sm">Reason for Extension</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg text-sm">
            {request.reason}
          </div>
        </div>

        {/* Review Information */}
        {request.reviewed_at && (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-500" />
              <span className="font-medium text-sm">Reviewed by {request.reviewed_by}</span>
            </div>
            <div className="text-xs text-gray-600">
              {format(new Date(request.reviewed_at), 'MMM d, yyyy \'at\' h:mm a')}
            </div>
            {request.admin_notes && (
              <div className="p-3 bg-blue-50 rounded-lg text-sm">
                <strong>Admin Notes:</strong> {request.admin_notes}
              </div>
            )}
          </div>
        )}

        {/* Action Required Alert */}
        {isPending && (
          <Alert className="border-yellow-200 bg-yellow-50">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              This extension request requires your immediate attention. The surveyor needs {request.requested_days} additional days to complete their survey.
            </AlertDescription>
          </Alert>
        )}

        {/* Response Form */}
        {isPending && showResponseForm && (
          <div className="space-y-4 p-4 border border-gray-200 rounded-lg bg-gray-50">
            <div className="space-y-2">
              <label className="text-sm font-medium">Admin Notes (Optional)</label>
              <Textarea
                placeholder="Add any notes for the surveyor..."
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                rows={3}
                className="resize-none"
                disabled={loading}
              />
            </div>
            <div className="flex gap-2">
              <Button
                onClick={handleApprove}
                disabled={loading}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? "Approving..." : "Approve Extension"}
              </Button>
              <Button
                variant="secondary"
                onClick={handleDeny}
                disabled={loading}
                className="bg-red-600 text-white hover:bg-red-700"
              >
                {loading ? "Denying..." : "Deny Extension"}
              </Button>
              <Button
                variant="secondary"
                onClick={() => {
                  setShowResponseForm(false)
                  setAdminNotes('')
                }}
                disabled={loading}
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        {isPending && !showResponseForm && (
          <div className="flex gap-2 pt-2">
            <Button
              onClick={() => setShowResponseForm(true)}
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Review Request
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
