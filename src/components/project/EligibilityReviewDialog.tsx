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
import { Badge } from "@/components/ui/badge"
import { MessageSquare, CheckCircle, XCircle, AlertTriangle } from "lucide-react"

interface EligibilityReviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  currentStatus: ProjectStatus
  currentPriority?: number
  onReview: (action: 'approve' | 'reject' | 'request_info', notes?: string, newPriority?: number) => Promise<void>
}

export function EligibilityReviewDialog({
  open,
  onOpenChange,
  projectId,
  currentStatus,
  currentPriority,
  onReview,
}: EligibilityReviewDialogProps) {
  const [action, setAction] = useState<'approve' | 'reject' | 'request_info' | ''>('')
  const [notes, setNotes] = useState('')
  const [priority, setPriority] = useState<number>(currentPriority || 3)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async () => {
    if (!action) return

    setLoading(true)
    try {
      // Only pass priority if it has changed
      const newPriority = priority !== currentPriority ? priority : undefined
      await onReview(action, notes, newPriority)
      onOpenChange(false)
      setAction('')
      setNotes('')
      setPriority(currentPriority || 3)
    } catch (error) {
      console.error("Failed to submit review:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    setAction('')
    setNotes('')
    setPriority(currentPriority || 3)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Eligibility Review Required
          </DialogTitle>
          <DialogDescription>
            Review the application for Faces shelter eligibility and provide your decision.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label>Current Status</Label>
            <div className="p-2 bg-muted rounded-md">
              <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                {currentStatus.replace(/_/g, " ")}
              </Badge>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Review Decision</Label>
            <div className="grid grid-cols-1 gap-2">
              <Button
                variant={action === 'approve' ? 'default' : 'secondary'}
                className={action === 'approve' ? 'bg-green-600 hover:bg-green-700' : ''}
                onClick={() => setAction('approve')}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve Application
              </Button>
              <Button
                variant={action === 'reject' ? 'default' : 'secondary'}
                className={action === 'reject' ? 'bg-red-600 hover:bg-red-700' : ''}
                onClick={() => setAction('reject')}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject Application
              </Button>
              <Button
                variant={action === 'request_info' ? 'default' : 'secondary'}
                className={action === 'request_info' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                onClick={() => setAction('request_info')}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                Request More Information
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Priority Classification</Label>
            <Select value={priority.toString()} onValueChange={(value) => setPriority(parseInt(value))}>
              <SelectTrigger id="priority">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">
                  <div className="flex flex-col">
                    <span className="font-medium">Priority 1 - High</span>
                    <span className="text-xs text-muted-foreground">Critical location, high traffic, safety concerns</span>
                  </div>
                </SelectItem>
                <SelectItem value="2">
                  <div className="flex flex-col">
                    <span className="font-medium">Priority 2 - Medium-High</span>
                    <span className="text-xs text-muted-foreground">Important location, moderate traffic</span>
                  </div>
                </SelectItem>
                <SelectItem value="3">
                  <div className="flex flex-col">
                    <span className="font-medium">Priority 3 - Medium</span>
                    <span className="text-xs text-muted-foreground">Standard priority location</span>
                  </div>
                </SelectItem>
                <SelectItem value="4">
                  <div className="flex flex-col">
                    <span className="font-medium">Priority 4 - Medium-Low</span>
                    <span className="text-xs text-muted-foreground">Lower priority, may be deferred</span>
                  </div>
                </SelectItem>
                <SelectItem value="5">
                  <div className="flex flex-col">
                    <span className="font-medium">Priority 5 - Low</span>
                    <span className="text-xs text-muted-foreground">Lowest priority, long-term consideration</span>
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            {priority !== currentPriority && (
              <p className="text-xs text-blue-600">
                ℹ️ Priority will be updated from {currentPriority} to {priority}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Review Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about your decision..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>

          {action === 'reject' && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-800 font-medium">Application will be rejected</p>
              <p className="text-xs text-red-600 mt-1">
                This action cannot be undone. The council will be notified of the rejection.
              </p>
            </div>
          )}

          {action === 'request_info' && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800 font-medium">Additional information requested</p>
              <p className="text-xs text-blue-600 mt-1">
                The council will be asked to provide more details before proceeding.
              </p>
            </div>
          )}

          {action === 'approve' && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800 font-medium">Application will be approved</p>
              <p className="text-xs text-green-600 mt-1">
                The application will proceed to the next phase of the workflow.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!action || loading}
            className={
              action === 'approve' ? 'bg-green-600 hover:bg-green-700' :
              action === 'reject' ? 'bg-red-600 hover:bg-red-700' :
              action === 'request_info' ? 'bg-blue-600 hover:bg-blue-700' : ''
            }
          >
            {loading ? "Submitting..." :
             action === 'approve' ? "Approve Application" :
             action === 'reject' ? "Reject Application" :
             action === 'request_info' ? "Request Information" :
             "Submit Review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
