import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { AlertCircle, CheckCircle2, Shield, FileText, XCircle } from "lucide-react"

interface MayorAuthorizationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAuthorize: (notes?: string) => void
  onReject: (reason: string) => void
  applicationDetails: {
    busStopId: string
    location: string
    submittedBy: string
    submittedAt: string
    councilResolution?: string
    councilResolutionDate?: string
  }
  rollingAgreementRef?: string
  rollingAgreementDate?: string
  isProcessing?: boolean
}

export function MayorAuthorizationDialog({
  open,
  onOpenChange,
  onAuthorize,
  onReject,
  applicationDetails,
  rollingAgreementRef = "FACES-ALC-2024-001",
  rollingAgreementDate = "2024-01-15",
  isProcessing = false
}: MayorAuthorizationDialogProps) {
  const [mode, setMode] = React.useState<'review' | 'authorize' | 'reject'>('review')
  const [disclaimers, setDisclaimers] = React.useState({
    rollingAgreement: false,
    legalAuthority: false,
    indemnity: false,
    liability: false,
    dataProcessing: false,
    accuracy: false
  })
  const [authorizationNotes, setAuthorizationNotes] = React.useState("")
  const [rejectionReason, setRejectionReason] = React.useState("")

  const allDisclaimersAccepted = Object.values(disclaimers).every(v => v)

  const handleAuthorize = () => {
    if (!allDisclaimersAccepted) return
    onAuthorize(authorizationNotes || undefined)
  }

  const handleReject = () => {
    if (!rejectionReason.trim()) return
    onReject(rejectionReason)
  }

  const resetState = () => {
    setMode('review')
    setDisclaimers({
      rollingAgreement: false,
      legalAuthority: false,
      indemnity: false,
      liability: false,
      dataProcessing: false,
      accuracy: false
    })
    setAuthorizationNotes("")
    setRejectionReason("")
  }

  React.useEffect(() => {
    if (!open) {
      resetState()
    }
  }, [open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="h-6 w-6 text-blue-600" />
            Mayor Authorization Required
          </DialogTitle>
          <DialogDescription>
            Review and authorize this bus shelter application
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Application Details */}
          <div className="bg-muted p-4 rounded-lg space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Application Details
            </h4>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <Label className="text-muted-foreground">Bus Stop ID</Label>
                <p className="font-medium">{applicationDetails.busStopId}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Location</Label>
                <p className="font-medium">{applicationDetails.location}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Submitted By</Label>
                <p className="font-medium">{applicationDetails.submittedBy}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Submitted On</Label>
                <p className="font-medium">
                  {new Date(applicationDetails.submittedAt).toLocaleString()}
                </p>
              </div>
              {applicationDetails.councilResolution && (
                <>
                  <div>
                    <Label className="text-muted-foreground">Council Resolution</Label>
                    <p className="font-medium">{applicationDetails.councilResolution}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Resolution Date</Label>
                    <p className="font-medium">
                      {applicationDetails.councilResolutionDate ? 
                        new Date(applicationDetails.councilResolutionDate).toLocaleDateString() : 
                        'N/A'}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Rolling Agreement Info */}
          <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-900 mb-2">Rolling Agreement Reference</h4>
            <p className="text-sm text-blue-800 mb-2">
              This application is submitted under the rolling agreement between Faces NGO and the 
              Association of Local Councils.
            </p>
            <div className="text-sm space-y-1">
              <p><strong>Agreement Reference:</strong> {rollingAgreementRef}</p>
              <p><strong>Agreement Date:</strong> {new Date(rollingAgreementDate).toLocaleDateString()}</p>
            </div>
          </div>

          <Separator />

          {/* Review Mode */}
          {mode === 'review' && (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  As Mayor, you are required to review and authorize this application before it can 
                  proceed to Faces NGO. You must accept all legal disclaimers when authorizing.
                </AlertDescription>
              </Alert>

              <div className="flex gap-3">
                <Button
                  onClick={() => setMode('authorize')}
                  className="flex-1"
                  disabled={isProcessing}
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Authorize Application
                </Button>
                <Button
                  onClick={() => setMode('reject')}
                  variant="destructive"
                  className="flex-1"
                  disabled={isProcessing}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Reject Application
                </Button>
              </div>
            </div>
          )}

          {/* Authorize Mode */}
          {mode === 'authorize' && (
            <div className="space-y-4">
              <Alert className="border-green-500 bg-green-50">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-900">
                  <strong>Authorizing Application:</strong> Please review and accept all legal 
                  disclaimers below.
                </AlertDescription>
              </Alert>

              {/* Legal Disclaimers */}
              <div className="space-y-3">
                <h4 className="font-semibold">Legal Disclaimers (All Required)</h4>
                
                <div className="space-y-3">
                  {/* Rolling Agreement */}
                  <div className="flex items-start gap-3 p-3 border rounded-lg">
                    <Checkbox
                      id="rolling-agreement"
                      checked={disclaimers.rollingAgreement}
                      onCheckedChange={(checked) => 
                        setDisclaimers({...disclaimers, rollingAgreement: checked as boolean})
                      }
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor="rolling-agreement" className="text-sm font-medium cursor-pointer">
                        Rolling Agreement Acknowledgment
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        I acknowledge that this application is submitted under the rolling agreement 
                        (Ref: {rollingAgreementRef}) between Faces NGO and the Association of Local Councils.
                      </p>
                    </div>
                  </div>

                  {/* Legal Authority */}
                  <div className="flex items-start gap-3 p-3 border rounded-lg">
                    <Checkbox
                      id="legal-authority"
                      checked={disclaimers.legalAuthority}
                      onCheckedChange={(checked) => 
                        setDisclaimers({...disclaimers, legalAuthority: checked as boolean})
                      }
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor="legal-authority" className="text-sm font-medium cursor-pointer">
                        Legal Authority
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        I have the legal authority to authorize this application on behalf of the council 
                        in my capacity as Mayor.
                      </p>
                    </div>
                  </div>

                  {/* Indemnity */}
                  <div className="flex items-start gap-3 p-3 border rounded-lg">
                    <Checkbox
                      id="indemnity"
                      checked={disclaimers.indemnity}
                      onCheckedChange={(checked) => 
                        setDisclaimers({...disclaimers, indemnity: checked as boolean})
                      }
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor="indemnity" className="text-sm font-medium cursor-pointer">
                        Indemnity Clause
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        The council indemnifies Faces NGO against claims arising from this installation, 
                        subject to the terms of the rolling agreement.
                      </p>
                    </div>
                  </div>

                  {/* Liability */}
                  <div className="flex items-start gap-3 p-3 border rounded-lg">
                    <Checkbox
                      id="liability"
                      checked={disclaimers.liability}
                      onCheckedChange={(checked) => 
                        setDisclaimers({...disclaimers, liability: checked as boolean})
                      }
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor="liability" className="text-sm font-medium cursor-pointer">
                        Limitation of Liability
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        I acknowledge Faces NGO's liability limitations as per the rolling agreement.
                      </p>
                    </div>
                  </div>

                  {/* Data Processing */}
                  <div className="flex items-start gap-3 p-3 border rounded-lg">
                    <Checkbox
                      id="data-processing"
                      checked={disclaimers.dataProcessing}
                      onCheckedChange={(checked) => 
                        setDisclaimers({...disclaimers, dataProcessing: checked as boolean})
                      }
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor="data-processing" className="text-sm font-medium cursor-pointer">
                        Data Processing Agreement
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        I confirm the council accepts the Data Processing Agreement for handling personal 
                        data related to this application.
                      </p>
                    </div>
                  </div>

                  {/* Accuracy */}
                  <div className="flex items-start gap-3 p-3 border rounded-lg">
                    <Checkbox
                      id="accuracy"
                      checked={disclaimers.accuracy}
                      onCheckedChange={(checked) => 
                        setDisclaimers({...disclaimers, accuracy: checked as boolean})
                      }
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <Label htmlFor="accuracy" className="text-sm font-medium cursor-pointer">
                        Accuracy Confirmation
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        I confirm that the information provided in this application is accurate and complete 
                        to the best of my knowledge.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Authorization Notes */}
              <div className="space-y-2">
                <Label htmlFor="auth-notes">Authorization Notes (Optional)</Label>
                <Textarea
                  id="auth-notes"
                  value={authorizationNotes}
                  onChange={(e) => setAuthorizationNotes(e.target.value)}
                  placeholder="Add any notes or comments about this authorization..."
                  rows={3}
                />
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => setMode('review')}
                  variant="outline"
                  className="flex-1"
                  disabled={isProcessing}
                >
                  Back
                </Button>
                <Button
                  onClick={handleAuthorize}
                  disabled={!allDisclaimersAccepted || isProcessing}
                  className="flex-1"
                >
                  {isProcessing ? "Processing..." : "Confirm Authorization"}
                </Button>
              </div>
            </div>
          )}

          {/* Reject Mode */}
          {mode === 'reject' && (
            <div className="space-y-4">
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Rejecting Application:</strong> Please provide a clear reason for rejection. 
                  The Executive Secretary will be notified.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="rejection-reason">Rejection Reason (Required)</Label>
                <Textarea
                  id="rejection-reason"
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why this application is being rejected..."
                  rows={5}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  Be specific about what needs to be corrected or why the application cannot proceed.
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  onClick={() => setMode('review')}
                  variant="outline"
                  className="flex-1"
                  disabled={isProcessing}
                >
                  Back
                </Button>
                <Button
                  onClick={handleReject}
                  variant="destructive"
                  disabled={!rejectionReason.trim() || isProcessing}
                  className="flex-1"
                >
                  {isProcessing ? "Processing..." : "Confirm Rejection"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
