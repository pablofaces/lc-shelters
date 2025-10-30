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
import { Input } from "@/components/ui/input"
import { Checkbox } from "@/components/ui/checkbox"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle, FileText, Shield } from "lucide-react"
import { Separator } from "@/components/ui/separator"

interface LegalDisclaimerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (data: {
    legalDisclaimersAccepted: boolean
    rollingAgreementAcknowledged: boolean
    councilResolutionNumber?: string
    councilResolutionDate?: string
  }) => void
  councilName: string
  busStopLocation: string
  rollingAgreementRef?: string
  rollingAgreementDate?: string
  isSubmitting?: boolean
}

export function LegalDisclaimerDialog({
  open,
  onOpenChange,
  onConfirm,
  councilName,
  busStopLocation,
  rollingAgreementRef = "FACES-ALC-2024-001",
  rollingAgreementDate = "2024-01-15",
  isSubmitting = false
}: LegalDisclaimerDialogProps) {
  const [disclaimers, setDisclaimers] = React.useState({
    authority: false,
    legalImplications: false,
    rollingAgreement: false
  })
  const [councilResolutionNumber, setCouncilResolutionNumber] = React.useState("")
  const [councilResolutionDate, setCouncilResolutionDate] = React.useState("")

  const allDisclaimersAccepted = disclaimers.authority && 
                                  disclaimers.legalImplications && 
                                  disclaimers.rollingAgreement

  const handleConfirm = () => {
    if (!allDisclaimersAccepted) return

    onConfirm({
      legalDisclaimersAccepted: true,
      rollingAgreementAcknowledged: true,
      councilResolutionNumber: councilResolutionNumber || undefined,
      councilResolutionDate: councilResolutionDate || undefined
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Shield className="h-6 w-6 text-amber-600" />
            Legal Disclaimer - Application Submission
          </DialogTitle>
          <DialogDescription>
            Please review and accept the following legal disclaimers before submitting this application
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Warning Alert */}
          <Alert variant="default" className="border-amber-500 bg-amber-50">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-900">
              <strong>Important:</strong> This submission carries legal implications and requires authorization 
              by the Mayor of {councilName}.
            </AlertDescription>
          </Alert>

          {/* Application Details */}
          <div className="bg-muted p-4 rounded-lg space-y-2">
            <h4 className="font-semibold flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Application Details
            </h4>
            <div className="text-sm space-y-1">
              <p><strong>Council:</strong> {councilName}</p>
              <p><strong>Location:</strong> {busStopLocation}</p>
              <p><strong>Submitted by:</strong> Executive Secretary</p>
              <p><strong>Date:</strong> {new Date().toLocaleDateString()}</p>
            </div>
          </div>

          <Separator />

          {/* Rolling Agreement Notice */}
          <div className="space-y-3">
            <h4 className="font-semibold">Rolling Agreement Reference</h4>
            <p className="text-sm text-muted-foreground">
              By submitting this application, <strong>{councilName}</strong> requests Faces NGO 
              to add this specific site as part of the rolling agreement between Faces and the 
              Association of Local Councils, of which this council forms part.
            </p>
            <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm">
              <p><strong>Agreement Reference:</strong> {rollingAgreementRef}</p>
              <p><strong>Agreement Date:</strong> {new Date(rollingAgreementDate).toLocaleDateString()}</p>
            </div>
          </div>

          <Separator />

          {/* Legal Disclaimers */}
          <div className="space-y-4">
            <h4 className="font-semibold">Legal Acknowledgments (Required)</h4>
            
            <div className="space-y-4">
              {/* Authority Disclaimer */}
              <div className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                <Checkbox
                  id="authority"
                  checked={disclaimers.authority}
                  onCheckedChange={(checked) => 
                    setDisclaimers({...disclaimers, authority: checked as boolean})
                  }
                  className="mt-1"
                />
                <div className="flex-1">
                  <Label 
                    htmlFor="authority" 
                    className="text-sm font-medium cursor-pointer"
                  >
                    Authorization Confirmation
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    I confirm that I am authorized to submit this application on behalf of {councilName} 
                    in my capacity as Executive Secretary.
                  </p>
                </div>
              </div>

              {/* Legal Implications Disclaimer */}
              <div className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                <Checkbox
                  id="legalImplications"
                  checked={disclaimers.legalImplications}
                  onCheckedChange={(checked) => 
                    setDisclaimers({...disclaimers, legalImplications: checked as boolean})
                  }
                  className="mt-1"
                />
                <div className="flex-1">
                  <Label 
                    htmlFor="legalImplications" 
                    className="text-sm font-medium cursor-pointer"
                  >
                    Legal Implications Acknowledgment
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    I acknowledge the legal implications of this submission and understand that this 
                    application requires authorization by the Mayor before proceeding to Faces NGO.
                  </p>
                </div>
              </div>

              {/* Rolling Agreement Disclaimer */}
              <div className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                <Checkbox
                  id="rollingAgreement"
                  checked={disclaimers.rollingAgreement}
                  onCheckedChange={(checked) => 
                    setDisclaimers({...disclaimers, rollingAgreement: checked as boolean})
                  }
                  className="mt-1"
                />
                <div className="flex-1">
                  <Label 
                    htmlFor="rollingAgreement" 
                    className="text-sm font-medium cursor-pointer"
                  >
                    Rolling Agreement Scope
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    I confirm that this site falls within the scope of the rolling agreement between 
                    Faces NGO and the Association of Local Councils (Ref: {rollingAgreementRef}).
                  </p>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Optional Council Resolution */}
          <div className="space-y-3">
            <h4 className="font-semibold">Council Resolution (Optional)</h4>
            <p className="text-sm text-muted-foreground">
              If this application was approved by a council resolution, please provide the details below 
              for audit purposes.
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="resolution-number">Resolution Number</Label>
                <Input
                  id="resolution-number"
                  value={councilResolutionNumber}
                  onChange={(e) => setCouncilResolutionNumber(e.target.value)}
                  placeholder="e.g., RES-2024-042"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="resolution-date">Resolution Date</Label>
                <Input
                  id="resolution-date"
                  type="date"
                  value={councilResolutionDate}
                  onChange={(e) => setCouncilResolutionDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Next Steps Notice */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Next Steps:</strong> After submission, the Mayor will receive a task to review 
              and authorize this application. The application will remain pending until the Mayor's 
              authorization is received (within 7 days).
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button 
            variant="ghost" 
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!allDisclaimersAccepted || isSubmitting}
          >
            {isSubmitting ? "Submitting..." : "Submit for Mayor Authorization"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
