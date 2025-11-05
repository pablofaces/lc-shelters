import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  User,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Mail,
  RefreshCw,
  Eye,
  X,
  MoreHorizontal
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"

interface ArchitectInvitationStatusProps {
  projectId: string
  onResendInvitation?: () => void
  onCancelInvitation?: () => void
  onViewSubmission?: () => void
  className?: string
}

interface ArchitectInvitation {
  id: string
  architect_email: string
  status: string
  invited_at: string
  expires_at: string
  accessed_at?: string
  created_at: string
}

export function ArchitectInvitationStatus({
  projectId,
  onResendInvitation,
  onCancelInvitation,
  onViewSubmission,
  className
}: ArchitectInvitationStatusProps) {
  const [invitation, setInvitation] = useState<ArchitectInvitation | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasExtensionRequest, setHasExtensionRequest] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadInvitation()
  }, [projectId])

  const loadInvitation = async () => {
    try {
      setLoading(true)

      const { data, error } = await supabase
        .from('architect_invitations')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      if (error && error.code !== 'PGRST116') { // Not found is ok
        throw error
      }

      setInvitation(data || null)

      // Check for extension requests
      if (data) {
        const { count } = await supabase
          .from('architect_extension_requests')
          .select('*', { count: 'exact', head: true })
          .eq('architect_invitation_id', data.id)
          .eq('status', 'pending')

        setHasExtensionRequest(count ? count > 0 : false)
      }

    } catch (error) {
      console.error('Error loading architect invitation:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'invited':
        return <Badge variant="outline" className="text-blue-600">Invited</Badge>
      case 'accessed':
        return <Badge variant="secondary" className="text-green-600">Accessed</Badge>
      case 'draft_submitted':
        return <Badge variant="default" className="bg-orange-100 text-orange-800">Draft Submitted</Badge>
      case 'draft_approved':
        return <Badge variant="default" className="bg-blue-100 text-blue-800">Draft Approved</Badge>
      case 'completed':
        return <Badge variant="default" className="bg-green-100 text-green-800">Completed</Badge>
      case 'expired':
        return <Badge variant="destructive">Expired</Badge>
      case 'cancelled':
        return <Badge variant="secondary">Cancelled</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'invited':
        return <Mail className="h-4 w-4" />
      case 'accessed':
        return <Eye className="h-4 w-4" />
      case 'draft_submitted':
      case 'draft_approved':
        return <CheckCircle2 className="h-4 w-4" />
      case 'expired':
        return <AlertCircle className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const calculateProgress = () => {
    if (!invitation) return 0

    const invitedDate = new Date(invitation.invited_at)
    const expiryDate = new Date(invitation.expires_at)
    const now = new Date()

    const totalDuration = expiryDate.getTime() - invitedDate.getTime()
    const elapsed = now.getTime() - invitedDate.getTime()

    const progress = Math.min(100, Math.max(0, (elapsed / totalDuration) * 100))
    return progress
  }

  const getDaysRemaining = () => {
    if (!invitation) return 0

    const expiryDate = new Date(invitation.expires_at)
    const now = new Date()
    const diffTime = expiryDate.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    return Math.max(0, diffDays)
  }

  const getUrgencyColor = () => {
    const days = getDaysRemaining()
    if (days <= 3) return 'text-red-600'
    if (days <= 7) return 'text-orange-600'
    return 'text-green-600'
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  if (loading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-6">
          <div className="flex items-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
            <span className="text-sm text-muted-foreground">Loading architect status...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!invitation) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4" />
            Architect Invitation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No architect has been invited for this project yet.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  const progress = calculateProgress()
  const daysRemaining = getDaysRemaining()
  const isExpired = daysRemaining === 0 && new Date(invitation.expires_at) < new Date()
  const isUrgent = daysRemaining <= 7

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Architect Invitation
          </div>
          {getStatusBadge(invitation.status)}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Architect Info */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">{invitation.architect_email}</span>
          </div>
          {getStatusIcon(invitation.status)}
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <span className="text-muted-foreground">Invited:</span>
            <div className="font-medium">{formatDate(invitation.invited_at)}</div>
          </div>
          <div>
            <span className="text-muted-foreground">Expires:</span>
            <div className={`font-medium ${isExpired ? 'text-red-600' : ''}`}>
              {formatDate(invitation.expires_at)}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        {!isExpired && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <span className={`font-medium ${getUrgencyColor()}`}>
                {daysRemaining} days remaining
              </span>
            </div>
            <Progress value={progress} className="h-2" />
          </div>
        )}

        {/* Access Status */}
        {invitation.accessed_at && (
          <div className="text-xs text-muted-foreground">
            Last accessed: {formatDate(invitation.accessed_at)}
          </div>
        )}

        {/* Extension Request Alert */}
        {hasExtensionRequest && (
          <Alert className="border-orange-200 bg-orange-50">
            <Clock className="h-4 w-4" />
            <AlertDescription className="text-orange-800">
              Architect has requested an extension. Please review and approve/deny.
            </AlertDescription>
          </Alert>
        )}

        {/* Expiry Alert */}
        {isExpired && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This invitation has expired. The architect can no longer access it.
            </AlertDescription>
          </Alert>
        )}

        {/* Urgent Alert */}
        {isUrgent && !isExpired && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertCircle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              This invitation expires soon. Consider following up with the architect.
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 pt-2">
          {onViewSubmission && ['draft_submitted', 'draft_approved', 'completed'].includes(invitation.status) && (
            <Button variant="outline" size="sm" onClick={onViewSubmission}>
              <Eye className="h-4 w-4 mr-1" />
              View
            </Button>
          )}

          {onResendInvitation && !isExpired && invitation.status === 'invited' && (
            <Button variant="outline" size="sm" onClick={onResendInvitation}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Resend
            </Button>
          )}

          {onCancelInvitation && !['completed', 'cancelled'].includes(invitation.status) && (
            <Button variant="outline" size="sm" onClick={onCancelInvitation}>
              <X className="h-4 w-4 mr-1" />
              Cancel
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
