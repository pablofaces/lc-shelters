// Traffic Priority Scoring System - Faces Decision Dialog
// Phase 4: Decision Authority (Week 6)
// File: src/components/decisions/FacesDecisionDialog.tsx

import * as React from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { CalendarIcon, AlertTriangle, Info } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { FacesDecisionService, DecisionType, DecisionWorkflowState } from "@/lib/decisions/faces-decision-service"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/domain/contexts/AuthContext"

interface FacesDecisionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  projectTitle: string
  workflowState: DecisionWorkflowState
  onDecisionMade?: () => void
}

export function FacesDecisionDialog({
  open,
  onOpenChange,
  projectId,
  projectTitle,
  workflowState,
  onDecisionMade
}: FacesDecisionDialogProps) {
  const { toast } = useToast()
  const { user } = useAuth()

  // Form state
  const [selectedDecision, setSelectedDecision] = React.useState<DecisionType | null>(null)
  const [reason, setReason] = React.useState("")
  const [deferralDate, setDeferralDate] = React.useState<Date | undefined>()
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Reset form when dialog opens/closes
  React.useEffect(() => {
    if (open) {
      setSelectedDecision(null)
      setReason("")
      setDeferralDate(undefined)
    }
  }, [open])

  const handleDecisionSubmit = async () => {
    if (!selectedDecision) return

    // Validate required fields
    if ((workflowState.requiresReason || ['rejected', 'deferred', 'shelved'].includes(selectedDecision)) && !reason.trim()) {
      toast({
        title: "Reason Required",
        description: "Please provide a reason for this decision.",
        variant: "destructive"
      })
      return
    }

    if (selectedDecision === 'deferred' && !deferralDate) {
      toast({
        title: "Deferral Date Required",
        description: "Please select a date to defer this project until.",
        variant: "destructive"
      })
      return
    }

    try {
      setIsSubmitting(true)

      const result = await FacesDecisionService.executeDecision({
        projectId,
        decision: selectedDecision,
        reason: reason.trim(),
        deferralUntil: selectedDecision === 'deferred' ? deferralDate?.toISOString().split('T')[0] : undefined,
        decisionBy: user?.id || '',
      })

      if (result.success) {
        toast({
          title: "Decision Recorded",
          description: `Project ${selectedDecision} successfully.`,
        })

        onOpenChange(false)
        onDecisionMade?.()
      } else {
        throw new Error(result.error || 'Decision failed')
      }

    } catch (error) {
      console.error('Decision submission failed:', error)
      toast({
        title: "Decision Failed",
        description: error instanceof Error ? error.message : "Failed to record decision",
        variant: "destructive"
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const getDecisionDescription = (decision: DecisionType): string => {
    switch (decision) {
      case 'approved':
        return "Approve this project for continuation through the workflow."
      case 'rejected':
        return "Reject this project permanently. Council will be notified."
      case 'deferred':
        return "Pause this project temporarily until a specified date."
      case 'shelved':
        return "Shelve this project for potential future co-funding evaluation."
      default:
        return ""
    }
  }

  const getDecisionColor = (decision: DecisionType): string => {
    switch (decision) {
      case 'approved': return 'bg-green-500'
      case 'rejected': return 'bg-red-500'
      case 'deferred': return 'bg-yellow-500'
      case 'shelved': return 'bg-blue-500'
      default: return 'bg-gray-500'
    }
  }

  const requiresReason = (decision: DecisionType): boolean => {
    return workflowState.requiresReason || ['rejected', 'deferred', 'shelved'].includes(decision)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            Make Decision: {projectTitle}
            <Badge variant="outline" className="ml-2">
              {workflowState.currentStatus.replace(/_/g, ' ')}
            </Badge>
          </AlertDialogTitle>
          <AlertDialogDescription>
            Review the project details and make your decision. This action will be recorded in the audit trail.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Priority Information */}
        <div className="space-y-3">
          <div className="flex items-center gap-4 p-3 bg-muted rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Council Priority:</span>
              <Badge variant={workflowState.councilTier && workflowState.councilTier <= 3 ? "default" : "secondary"}>
                Tier {workflowState.councilTier || '?'}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Faces Priority:</span>
              <Badge variant={workflowState.facesTier && workflowState.facesTier <= 3 ? "default" : "secondary"}>
                Tier {workflowState.facesTier || '?'}
              </Badge>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">Alignment:</span>
              <Badge variant={
                workflowState.priorityAlignment === 'aligned' ? 'default' :
                workflowState.priorityAlignment === 'council_higher' ? 'secondary' : 'outline'
              }>
                {workflowState.priorityAlignment?.replace(/_/g, ' ') || 'Unknown'}
              </Badge>
            </div>
          </div>
        </div>

        {/* Decision Selection */}
        <div className="space-y-4">
          <Label className="text-base font-medium">Select Decision</Label>
          <RadioGroup
            value={selectedDecision || ""}
            onValueChange={(value) => setSelectedDecision(value as DecisionType)}
            className="space-y-3"
          >
            {workflowState.availableDecisions.map((decision) => (
              <div key={decision} className="flex items-start space-x-3">
                <RadioGroupItem value={decision} id={decision} className="mt-1" />
                <div className="flex-1">
                  <Label
                    htmlFor={decision}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <Badge className={cn("text-white", getDecisionColor(decision))}>
                      {decision.charAt(0).toUpperCase() + decision.slice(1)}
                    </Badge>
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {getDecisionDescription(decision)}
                  </p>
                </div>
              </div>
            ))}
          </RadioGroup>
        </div>

        {/* Conditional Fields */}
        {selectedDecision && (
          <div className="space-y-4">
            {/* Reason Field */}
            {requiresReason(selectedDecision) && (
              <div className="space-y-2">
                <Label htmlFor="reason" className="flex items-center gap-2">
                  Reason <span className="text-red-500">*</span>
                  {selectedDecision === 'rejected' && (
                    <Info className="h-4 w-4 text-muted-foreground" title="Council will be notified of this reason" />
                  )}
                </Label>
                <Textarea
                  id="reason"
                  placeholder="Provide a detailed reason for this decision..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
              </div>
            )}

            {/* Deferral Date Field */}
            {selectedDecision === 'deferred' && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  Defer Until <span className="text-red-500">*</span>
                </Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !deferralDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {deferralDate ? format(deferralDate, "PPP") : "Select deferral date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={deferralDate}
                      onSelect={setDeferralDate}
                      disabled={(date) => date < new Date()}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}

            {/* Special Warnings */}
            {selectedDecision === 'shelved' && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-blue-600 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-blue-900">Shelving for Co-funding</p>
                    <p className="text-blue-700">
                      This project will be tracked for potential future co-funding opportunities.
                      It will be moved to the shelved projects registry for periodic review.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {selectedDecision === 'rejected' && workflowState.councilTier && workflowState.councilTier <= 2 && (
              <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-medium text-yellow-900">High Council Priority</p>
                    <p className="text-yellow-700">
                      This project has high council priority (Tier {workflowState.councilTier}).
                      Consider providing a detailed explanation for the rejection.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDecisionSubmit}
            disabled={!selectedDecision || isSubmitting}
            className={cn(
              selectedDecision === 'approved' && "bg-green-600 hover:bg-green-700",
              selectedDecision === 'rejected' && "bg-red-600 hover:bg-red-700",
              selectedDecision === 'deferred' && "bg-yellow-600 hover:bg-yellow-700",
              selectedDecision === 'shelved' && "bg-blue-600 hover:bg-blue-700"
            )}
          >
            {isSubmitting ? "Recording Decision..." : `Confirm ${selectedDecision || 'Decision'}`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
