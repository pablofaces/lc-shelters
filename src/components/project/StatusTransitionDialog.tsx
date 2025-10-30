import * as React from "react"
import { useState } from "react"
import { ProjectStatus } from "@/domain/entities/types"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-radix"

interface StatusTransitionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentStatus: ProjectStatus
  onTransition: (newStatus: ProjectStatus, notes?: string) => Promise<void>
  userRole?: string
}

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "ELIGIBILITY_SUBMITTED", label: "Eligibility Submitted" },
  { value: "SURVEY_RECEIVED", label: "Survey Received" },
  { value: "TECHNICAL_PACK_READY", label: "Technical Pack Ready" },
  { value: "PRECHECKS_IN_PROGRESS", label: "Prechecks In Progress" },
  { value: "PRECHECKS_COMPLETE", label: "Prechecks Complete" },
  { value: "AWAITING_FACES_APPROVAL", label: "Awaiting FACES Approval" },
  { value: "ELIGIBILITY_REVIEW_REQUESTED", label: "Eligibility Review Requested" },
  { value: "ELIGIBILITY_REVIEW_SUBMITTED", label: "Eligibility Review Submitted" },
  { value: "SURVEY_REQUESTED", label: "Survey Requested" },
  { value: "SURVEY_COMPLETED", label: "Survey Completed" },
  { value: "POSITIONING_COMPLETED", label: "Positioning Completed" },
  { value: "ARCHITECT_ENGAGED", label: "Architect Engaged" },
  { value: "PLANNING_APPLICATION_SUBMITTED", label: "Planning Application Submitted" },
  { value: "PLANNING_DECISION_REQUESTED", label: "Planning Decision Requested" },
  { value: "PLANNING_DECISION_RECEIVED", label: "Planning Decision Received" },
  { value: "DECISION_NOTICE_UPLOADED", label: "Decision Notice Uploaded" },
  { value: "FACES_APPROVED", label: "FACES Approved" },
  { value: "FACES_REJECTED", label: "FACES Rejected" },
  { value: "DNO_SUBMITTED", label: "DNO Submitted" },
  { value: "DNO_APPROVED", label: "DNO Approved" },
  { value: "DNO_REJECTED", label: "DNO Rejected" },
  { value: "CIVIL_WORKS_IN_PROGRESS", label: "Civil Works In Progress" },
  { value: "CIVIL_WORKS_DONE", label: "Civil Works Done" },
  { value: "CERTIFIED", label: "Certified" },
  { value: "INSTALL_SCHEDULED", label: "Install Scheduled" },
  { value: "INSTALLED", label: "Installed" },
  { value: "COMPLETE", label: "Complete" },
]

export function StatusTransitionDialog({
  open,
  onOpenChange,
  currentStatus,
  onTransition,
  userRole = 'User',
}: StatusTransitionDialogProps) {
  const [newStatus, setNewStatus] = useState<ProjectStatus | "">("")
  const [notes, setNotes] = useState("")
  const [loading, setLoading] = useState(false)

  // Get available status transitions based on current status and user role
  const getAvailableStatuses = (current: ProjectStatus, role: string): ProjectStatus[] => {
    // Import StatusMachine to get valid transitions
    // For now, return a filtered list based on common workflow patterns
    const transitions: Record<ProjectStatus, ProjectStatus[]> = {
      DRAFT: ['ELIGIBILITY_SUBMITTED'],
      ELIGIBILITY_SUBMITTED: ['SURVEY_RECEIVED', 'FACES_REJECTED'],
      SURVEY_RECEIVED: ['TECHNICAL_PACK_READY', 'PRECHECKS_IN_PROGRESS'],
      TECHNICAL_PACK_READY: ['PRECHECKS_IN_PROGRESS'],
      PRECHECKS_IN_PROGRESS: ['PRECHECKS_COMPLETE'],
      PRECHECKS_COMPLETE: ['AWAITING_FACES_APPROVAL'],
      AWAITING_FACES_APPROVAL: ['ELIGIBILITY_REVIEW_REQUESTED', 'FACES_APPROVED', 'FACES_REJECTED'],
      ELIGIBILITY_REVIEW_REQUESTED: ['ELIGIBILITY_REVIEW_SUBMITTED'],
      ELIGIBILITY_REVIEW_SUBMITTED: ['SURVEY_REQUESTED'],
      SURVEY_REQUESTED: ['SURVEY_COMPLETED'],
      SURVEY_COMPLETED: ['POSITIONING_COMPLETED'],
      POSITIONING_COMPLETED: ['ARCHITECT_ENGAGED'],
      ARCHITECT_ENGAGED: ['PLANNING_APPLICATION_SUBMITTED'],
      PLANNING_APPLICATION_SUBMITTED: ['PLANNING_DECISION_REQUESTED', 'PLANNING_DECISION_RECEIVED', 'FACES_REJECTED'],
      PLANNING_DECISION_REQUESTED: ['PLANNING_DECISION_RECEIVED'],
      PLANNING_DECISION_RECEIVED: ['DECISION_NOTICE_UPLOADED'],
      DECISION_NOTICE_UPLOADED: ['DNO_SUBMITTED'],
      FACES_APPROVED: ['SURVEY_REQUESTED'],
      FACES_REJECTED: [],
      DNO_SUBMITTED: ['DNO_APPROVED', 'DNO_REJECTED'],
      DNO_APPROVED: ['CIVIL_WORKS_IN_PROGRESS'],
      DNO_REJECTED: [],
      CIVIL_WORKS_IN_PROGRESS: ['CIVIL_WORKS_DONE'],
      CIVIL_WORKS_DONE: ['CERTIFIED'],
      CERTIFIED: ['INSTALL_SCHEDULED'],
      INSTALL_SCHEDULED: ['INSTALLED'],
      INSTALLED: ['COMPLETE'],
      COMPLETE: [],
    }

    return transitions[current] || []
  }

  const availableStatuses = getAvailableStatuses(currentStatus, userRole)

  const handleSubmit = async () => {
    if (!newStatus) return

    setLoading(true)
    try {
      await onTransition(newStatus, notes)
      onOpenChange(false)
      setNewStatus("")
      setNotes("")
    } catch (error) {
      console.error("Failed to transition status:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Update Project Status</DialogTitle>
          <DialogDescription>
            Change the project status and add optional notes about the transition.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Current Status</Label>
            <div className="p-2 bg-muted rounded-md">
              <p className="text-sm font-medium">
                {STATUS_OPTIONS.find(s => s.value === currentStatus)?.label || currentStatus}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-status">New Status</Label>
            <Select value={newStatus} onValueChange={(value) => setNewStatus(value as ProjectStatus)}>
              <SelectTrigger id="new-status">
                <SelectValue placeholder="Select new status" />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS
                  .filter((status) => availableStatuses.includes(status.value))
                  .map((status) => (
                    <SelectItem 
                      key={status.value} 
                      value={status.value}
                      disabled={status.value === currentStatus}
                    >
                      {status.label}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this status change..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!newStatus || loading}>
            {loading ? "Updating..." : "Update Status"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
