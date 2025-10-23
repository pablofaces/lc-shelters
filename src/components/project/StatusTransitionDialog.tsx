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
}

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: "DRAFT", label: "Draft" },
  { value: "ELIGIBILITY_SUBMITTED", label: "Eligibility Submitted" },
  { value: "SURVEY_RECEIVED", label: "Survey Received" },
  { value: "TECHNICAL_PACK_READY", label: "Technical Pack Ready" },
  { value: "PRECHECKS_IN_PROGRESS", label: "Prechecks In Progress" },
  { value: "PRECHECKS_COMPLETE", label: "Prechecks Complete" },
  { value: "AWAITING_FACES_APPROVAL", label: "Awaiting FACES Approval" },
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
}: StatusTransitionDialogProps) {
  const [newStatus, setNewStatus] = useState<ProjectStatus | "">("")
  const [notes, setNotes] = useState("")
  const [loading, setLoading] = useState(false)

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
                {STATUS_OPTIONS.map((status) => (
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
