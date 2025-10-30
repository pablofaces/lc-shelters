import * as React from "react"
import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import {
  Clock,
  Mail,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Eye,
  RefreshCw,
  Send,
  Calendar,
  User
} from "lucide-react"
import { format, differenceInDays, addDays } from "date-fns"

interface SurveyInvitation {
  id: string
  status: 'pending' | 'accessed' | 'submitted' | 'expired'
  invited_at: string
  expires_at: string
  accessed_at?: string
  submitted_at?: string
  surveyor_email?: string
  surveyor_name?: string
}

interface SurveyInvitationStatusProps {
  invitation?: SurveyInvitation | null
  projectId: string
  onResendInvitation?: () => void
  onCancelInvitation?: () => void
  onViewSurvey?: () => void
  onViewEvaluation?: () => void
  loading?: boolean
}

export function SurveyInvitationStatus({
  invitation,
  projectId,
  onResendInvitation,
  onCancelInvitation,
  onViewSurvey,
  onViewEvaluation,
  loading = false
}: SurveyInvitationStatusProps) {
  if (!invitation) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-muted-foreground">No Survey Invitation</CardTitle>
          <CardDescription>
            Invite a surveyor to conduct a site survey for this project.
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const now = new Date()
  const invitedDate = new Date(invitation.invited_at)
  const expiryDate = new Date(invitation.expires_at)
  const daysRemaining = differenceInDays(expiryDate, now)
  const totalDays = 30 // Standard 30-day survey period
  const daysElapsed = totalDays - daysRemaining
  const progressPercentage = Math.max(0, Math.min(100, (daysElapsed / totalDays) * 100))

  const getStatusInfo = () => {
    switch (invitation.status) {
      case 'pending':
        return {
          label: 'Invitation Sent',
          color: 'bg-blue-100 text-blue-800 border-blue-200',
          icon: <Mail className="h-4 w-4" />,
          description: 'Surveyor has not yet accessed the link'
        }
      case 'accessed':
        return {
          label: 'Link Accessed',
          color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
          icon: <Eye className="h-4 w-4" />,
          description: 'Surveyor has opened the survey link'
        }
      case 'submitted':
        return {
          label: 'Survey Submitted',
          color: 'bg-green-100 text-green-800 border-green-200',
          icon: <CheckCircle2 className="h-4 w-4" />,
          description: 'Survey has been completed and submitted'
        }
      case 'expired':
        return {
          label: 'Expired',
          color: 'bg-red-100 text-red-800 border-red-200',
          icon: <XCircle className="h-4 w-4" />,
          description: 'Survey link has expired'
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
  const isExpired = invitation.status === 'expired' || daysRemaining < 0
  const isUrgent = daysRemaining <= 3 && invitation.status !== 'submitted'

  return (
    <Card className={isUrgent ? "border-orange-300 border-2" : ""}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CardTitle className="text-lg">Survey Status</CardTitle>
            <Badge className={statusInfo.color}>
              {statusInfo.icon}
              <span className="ml-1">{statusInfo.label}</span>
            </Badge>
          </div>
          {isUrgent && (
            <Badge className="bg-orange-100 text-orange-800 border-orange-200 animate-pulse">
              <Clock className="h-3 w-3 mr-1" />
              Urgent
            </Badge>
          )}
        </div>
        <CardDescription>{statusInfo.description}</CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Surveyor Info */}
        {(invitation.surveyor_email || invitation.surveyor_name) && (
          <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
            <User className="h-4 w-4 text-gray-500" />
            <div className="text-sm">
              <div className="font-medium">
                {invitation.surveyor_name || 'Surveyor'}
              </div>
              <div className="text-gray-600">{invitation.surveyor_email}</div>
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              Invited: {format(invitedDate, 'MMM d, yyyy')}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              Expires: {format(expiryDate, 'MMM d, yyyy')}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-600">
              <span>Progress</span>
              <span>{daysRemaining} days remaining</span>
            </div>
            <Progress
              value={progressPercentage}
              className={`h-2 ${isExpired ? 'bg-red-100' : isUrgent ? 'bg-orange-100' : 'bg-blue-100'}`}
            />
          </div>
        </div>

        {/* Status-specific alerts */}
        {isExpired && invitation.status !== 'submitted' && (
          <Alert className="border-red-200 bg-red-50">
            <XCircle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              This survey invitation has expired. You can resend a new invitation or upload survey data directly.
            </AlertDescription>
          </Alert>
        )}

        {isUrgent && invitation.status !== 'submitted' && (
          <Alert className="border-orange-200 bg-orange-50">
            <AlertTriangle className="h-4 w-4 text-orange-600" />
            <AlertDescription className="text-orange-800">
              Only {daysRemaining} day{daysRemaining !== 1 ? 's' : ''} remaining before this survey expires.
            </AlertDescription>
          </Alert>
        )}

        {invitation.status === 'submitted' && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Survey submitted on {invitation.submitted_at ? format(new Date(invitation.submitted_at), 'MMM d, yyyy') : 'recently'}.
              Faces can now evaluate the site suitability.
            </AlertDescription>
          </Alert>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2 pt-2">
          {invitation.status === 'submitted' && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={onViewSurvey}
                disabled={loading}
                className="gap-2"
              >
                <Eye className="h-4 w-4" />
                View Survey
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={onViewEvaluation}
                disabled={loading}
                className="gap-2 bg-blue-600 hover:bg-blue-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Site Evaluation
              </Button>
            </>
          )}

          {invitation.status !== 'submitted' && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={onResendInvitation}
                disabled={loading}
                className="gap-2"
              >
                <Send className="h-4 w-4" />
                Resend Invite
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={onCancelInvitation}
                disabled={loading}
                className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <XCircle className="h-4 w-4" />
                Cancel
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
