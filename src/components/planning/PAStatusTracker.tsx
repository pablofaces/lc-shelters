import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  FileText, 
  ExternalLink,
  Calendar,
  Building2
} from 'lucide-react'
import type { PlanningApplicationWithDetails } from '@/domain/entities/planning'

interface PAStatusTrackerProps {
  planningApplication: PlanningApplicationWithDetails
  onUpdateStatus?: () => void
  onUploadDecision?: () => void
}

export function PAStatusTracker({ 
  planningApplication, 
  onUpdateStatus,
  onUploadDecision 
}: PAStatusTrackerProps) {
  const getStatusBadge = () => {
    const status = planningApplication.current_status
    
    switch (status) {
      case 'submitted':
        return <Badge className="bg-blue-600"><Clock className="h-3 w-3 mr-1" />Submitted</Badge>
      case 'under_review':
        return <Badge className="bg-purple-600"><FileText className="h-3 w-3 mr-1" />Under Review</Badge>
      case 'additional_info_requested':
        return <Badge className="bg-orange-600"><AlertCircle className="h-3 w-3 mr-1" />Info Requested</Badge>
      case 'pending_decision':
        return <Badge className="bg-yellow-600"><Clock className="h-3 w-3 mr-1" />Pending Decision</Badge>
      case 'approved':
        return <Badge className="bg-green-600"><CheckCircle2 className="h-3 w-3 mr-1" />Approved</Badge>
      case 'approved_with_conditions':
        return <Badge className="bg-green-600"><CheckCircle2 className="h-3 w-3 mr-1" />Approved (Conditions)</Badge>
      case 'refused':
        return <Badge variant="destructive">Refused</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const getStatusColor = () => {
    const status = planningApplication.current_status
    if (['approved', 'approved_with_conditions'].includes(status)) return 'bg-green-100 border-green-300'
    if (status === 'refused') return 'bg-red-100 border-red-300'
    if (status === 'additional_info_requested') return 'bg-orange-100 border-orange-300'
    return 'bg-blue-100 border-blue-300'
  }

  const daysSinceSubmission = planningApplication.pa_submitted_date
    ? Math.floor((Date.now() - new Date(planningApplication.pa_submitted_date).getTime()) / (1000 * 60 * 60 * 24))
    : null

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>PA Malta Application Status</CardTitle>
            <CardDescription>
              Reference: {planningApplication.pa_reference_number || 'Not assigned'}
            </CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status Overview */}
        <div className={`p-4 rounded-lg border-2 ${getStatusColor()}`}>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Submitted</p>
              <p className="font-medium">
                {planningApplication.pa_submitted_date 
                  ? new Date(planningApplication.pa_submitted_date).toLocaleDateString()
                  : 'Not submitted'
                }
              </p>
              {daysSinceSubmission !== null && (
                <p className="text-xs text-muted-foreground">{daysSinceSubmission} days ago</p>
              )}
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Current Status</p>
              <p className="font-medium capitalize">
                {planningApplication.current_status.replace(/_/g, ' ')}
              </p>
            </div>
          </div>
        </div>

        {/* PA Portal Link */}
        {planningApplication.pa_portal_link && (
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-2">
              <ExternalLink className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">PA Malta Portal</span>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.open(planningApplication.pa_portal_link, '_blank')}
            >
              View Application
            </Button>
          </div>
        )}

        {/* Consultations */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Consultations</h4>
          
          {/* Transport Malta */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Transport Malta</p>
                {planningApplication.tm_consultation_requested && (
                  <p className="text-xs text-muted-foreground">
                    {planningApplication.tm_consultation_status || 'Consultation requested'}
                  </p>
                )}
              </div>
            </div>
            {planningApplication.tm_consultation_requested ? (
              planningApplication.tm_consultation_response_date ? (
                <Badge className="bg-green-600">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Responded
                </Badge>
              ) : (
                <Badge variant="outline">
                  <Clock className="h-3 w-3 mr-1" />
                  Pending
                </Badge>
              )
            ) : (
              <Badge variant="outline">Not Required</Badge>
            )}
          </div>

          {/* Infrastructure Malta */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Infrastructure Malta</p>
                {planningApplication.im_consultation_requested && (
                  <p className="text-xs text-muted-foreground">
                    {planningApplication.im_consultation_status || 'Consultation requested'}
                  </p>
                )}
              </div>
            </div>
            {planningApplication.im_consultation_requested ? (
              planningApplication.im_consultation_response_date ? (
                <Badge className="bg-green-600">
                  <CheckCircle2 className="h-3 w-3 mr-1" />
                  Responded
                </Badge>
              ) : (
                <Badge variant="outline">
                  <Clock className="h-3 w-3 mr-1" />
                  Pending
                </Badge>
              )
            ) : (
              <Badge variant="outline">Not Required</Badge>
            )}
          </div>
        </div>

        {/* Additional Information */}
        {planningApplication.additional_info_requested_date && (
          <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <div className="flex items-start gap-2 mb-2">
              <AlertCircle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-medium text-sm text-orange-900">Additional Information Requested</h4>
                <p className="text-sm text-orange-800 mt-1">
                  Requested: {new Date(planningApplication.additional_info_requested_date).toLocaleDateString()}
                </p>
                {planningApplication.additional_info_due_date && (
                  <p className="text-sm text-orange-800">
                    Due: {new Date(planningApplication.additional_info_due_date).toLocaleDateString()}
                  </p>
                )}
                {planningApplication.additional_info_notes && (
                  <p className="text-sm text-orange-800 mt-2">
                    {planningApplication.additional_info_notes}
                  </p>
                )}
              </div>
            </div>
            {planningApplication.additional_info_submitted_date ? (
              <Badge className="bg-green-600 mt-2">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Submitted {new Date(planningApplication.additional_info_submitted_date).toLocaleDateString()}
              </Badge>
            ) : (
              <Badge variant="outline" className="mt-2">
                <Clock className="h-3 w-3 mr-1" />
                Pending Submission
              </Badge>
            )}
          </div>
        )}

        {/* Decision */}
        {planningApplication.pa_decision_date && (
          <div className={`p-4 rounded-lg border-2 ${
            planningApplication.decision_type === 'approved' || planningApplication.decision_type === 'approved_with_conditions'
              ? 'bg-green-50 border-green-300'
              : 'bg-red-50 border-red-300'
          }`}>
            <div className="flex items-start gap-2">
              {planningApplication.decision_type === 'approved' || planningApplication.decision_type === 'approved_with_conditions' ? (
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
              )}
              <div className="flex-1">
                <h4 className="font-medium text-sm">
                  Decision: {planningApplication.decision_type === 'approved_with_conditions' 
                    ? 'Approved with Conditions' 
                    : planningApplication.decision_type?.charAt(0).toUpperCase() + planningApplication.decision_type?.slice(1)
                  }
                </h4>
                <p className="text-sm text-muted-foreground mt-1">
                  <Calendar className="inline h-3 w-3 mr-1" />
                  {new Date(planningApplication.pa_decision_date).toLocaleDateString()}
                </p>
                {planningApplication.decision_notes && (
                  <p className="text-sm mt-2">{planningApplication.decision_notes}</p>
                )}
                {planningApplication.conditions && planningApplication.conditions.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium mb-1">Conditions:</p>
                    <ul className="space-y-1">
                      {planningApplication.conditions.map((condition, idx) => (
                        <li key={idx} className="text-sm">• {condition}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {!planningApplication.pa_decision_date && (
            <Button onClick={onUpdateStatus} variant="outline" className="flex-1">
              Update Status
            </Button>
          )}
          {planningApplication.current_status === 'pending_decision' && !planningApplication.decision_notice_uploaded && (
            <Button onClick={onUploadDecision} className="flex-1">
              Upload Decision Notice
            </Button>
          )}
        </div>

        {/* Status History */}
        {planningApplication.status_history && planningApplication.status_history.length > 0 && (
          <div className="space-y-2">
            <h4 className="font-medium text-sm">Status History</h4>
            <div className="space-y-2">
              {planningApplication.status_history.map((history, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm p-2 border rounded">
                  <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <p className="font-medium">
                      {history.from_status && `${history.from_status} → `}
                      {history.to_status}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(history.changed_at).toLocaleString()}
                    </p>
                    {history.notes && (
                      <p className="text-xs mt-1">{history.notes}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
