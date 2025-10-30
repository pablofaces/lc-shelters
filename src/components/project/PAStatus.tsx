import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle, CheckCircle, Clock, FileText, Upload, Eye } from 'lucide-react'
import { PADecisionUploadDialog } from './PADecisionUploadDialog'
import { useState } from 'react'
import type { PAPhase, PADecisionType } from '@/domain/entities/pa'

interface PAStatusProps {
  projectId: string
  busStopId: string
  paStatus?: {
    phase: PAPhase
    decision_type?: PADecisionType
    pa_reference_number?: string
    decision_date?: string
    decision_notes?: string
    conditions_count?: number
  }
  onDecisionUploaded?: () => void
}

export function PAStatus({
  projectId,
  busStopId,
  paStatus,
  onDecisionUploaded
}: PAStatusProps) {
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)

  const getStatusConfig = (phase: PAPhase) => {
    switch (phase) {
      case 'draft':
        return {
          icon: Clock,
          color: 'bg-yellow-100 text-yellow-800',
          label: 'PA Draft in Progress'
        }
      case 'submitted':
        return {
          icon: FileText,
          color: 'bg-blue-100 text-blue-800',
          label: 'PA Submitted'
        }
      case 'under_review':
        return {
          icon: Eye,
          color: 'bg-purple-100 text-purple-800',
          label: 'Under PA Review'
        }
      case 'decision_pending':
        return {
          icon: Clock,
          color: 'bg-orange-100 text-orange-800',
          label: 'Decision Pending'
        }
      case 'approved':
        return {
          icon: CheckCircle,
          color: 'bg-green-100 text-green-800',
          label: 'PA Approved'
        }
      case 'conditional_approval':
        return {
          icon: AlertCircle,
          color: 'bg-yellow-100 text-yellow-800',
          label: 'Conditional Approval'
        }
      case 'rejected':
        return {
          icon: AlertCircle,
          color: 'bg-red-100 text-red-800',
          label: 'PA Rejected'
        }
      default:
        return {
          icon: Clock,
          color: 'bg-gray-100 text-gray-800',
          label: 'Unknown Status'
        }
    }
  }

  const statusConfig = paStatus ? getStatusConfig(paStatus.phase) : null

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            PA Application Status
          </span>
          {paStatus?.phase === 'decision_pending' && (
            <Button
              size="sm"
              onClick={() => setUploadDialogOpen(true)}
              className="flex items-center gap-2"
            >
              <Upload className="h-4 w-4" />
              Upload Decision
            </Button>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent>
        {paStatus ? (
          <div className="space-y-4">
            {/* Status Badge */}
            <div className="flex items-center gap-2">
              {statusConfig && (
                <>
                  <statusConfig.icon className="h-4 w-4" />
                  <Badge className={statusConfig.color}>
                    {statusConfig.label}
                  </Badge>
                </>
              )}
            </div>

            {/* PA Reference */}
            {paStatus.pa_reference_number && (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="font-medium text-gray-600">PA Reference:</span>
                  <div className="font-mono">{paStatus.pa_reference_number}</div>
                </div>
              </div>
            )}

            {/* Decision Details */}
            {paStatus.decision_date && paStatus.decision_type && (
              <div className="border-t pt-3 space-y-2">
                <div className="text-sm">
                  <span className="font-medium text-gray-600">Decision:</span>{' '}
                  <span className={`font-medium ${
                    paStatus.decision_type === 'approved' ? 'text-green-600' :
                    paStatus.decision_type === 'conditional' ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {paStatus.decision_type.charAt(0).toUpperCase() + paStatus.decision_type.slice(1)}
                  </span>
                </div>

                <div className="text-sm">
                  <span className="font-medium text-gray-600">Decision Date:</span>{' '}
                  {new Date(paStatus.decision_date).toLocaleDateString()}
                </div>

                {paStatus.decision_notes && (
                  <div className="text-sm">
                    <span className="font-medium text-gray-600">Notes:</span>
                    <div className="mt-1 text-gray-700">{paStatus.decision_notes}</div>
                  </div>
                )}

                {/* Conditions for conditional approvals */}
                {paStatus.phase === 'conditional_approval' && paStatus.conditions_count && (
                  <div className="text-sm">
                    <span className="font-medium text-gray-600">Conditions:</span>{' '}
                    {paStatus.conditions_count} condition{paStatus.conditions_count !== 1 ? 's' : ''} to fulfill
                  </div>
                )}
              </div>
            )}

            {/* Action Required Message */}
            {paStatus.phase === 'decision_pending' && (
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-orange-800">
                  <AlertCircle className="h-4 w-4" />
                  <span className="font-medium">Action Required</span>
                </div>
                <p className="text-sm text-orange-700 mt-1">
                  PA decision received. Please upload the decision notice document.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-6">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 mb-3">No PA application submitted yet</p>
            <p className="text-sm text-gray-500">
              PA application will be tracked here once submitted by the architect.
            </p>
          </div>
        )}
      </CardContent>

      {/* Upload Dialog */}
      <PADecisionUploadDialog
        projectId={projectId}
        projectBusStopId={busStopId}
        open={uploadDialogOpen}
        onOpenChange={setUploadDialogOpen}
        onSuccess={onDecisionUploaded}
      />
    </Card>
  )
}
