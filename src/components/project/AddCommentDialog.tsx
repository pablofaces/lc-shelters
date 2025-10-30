import * as React from "react"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-radix"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, MessageSquare, CheckSquare, Eye, EyeOff } from "lucide-react"
import { format } from "date-fns"
import { useAddComment } from "@/hooks/useComments"
import { useToast } from "@/hooks/use-toast"
import { useTenant } from "@/hooks/useTenant"
import { cn } from "@/lib/utils"
import type { CommentType } from "@/domain/entities"

interface AddCommentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  parentCommentId?: string
  contextReferenceId?: string
  contextReferenceType?: 'status_change' | 'activity' | 'document' | 'standalone'
  availableTenants?: Array<{ id: string; name: string; type: string }>
  currentStatus?: string
}

const COMMENT_TYPES: Array<{ value: CommentType; label: string; category: string; autoTask: boolean }> = [
  // Eligibility
  { value: 'ELIGIBILITY_QUESTION', label: 'Eligibility Question', category: 'Eligibility', autoTask: false },
  { value: 'ELIGIBILITY_CLARIFICATION', label: 'Clarification Request', category: 'Eligibility', autoTask: true },
  { value: 'SITE_PHOTO_REQUEST', label: 'Photo Request', category: 'Eligibility', autoTask: true },
  { value: 'PRIORITY_DISCUSSION', label: 'Priority Discussion', category: 'Eligibility', autoTask: false },
  // Survey & Positioning
  { value: 'SURVEY_ISSUE', label: 'Survey Issue', category: 'Survey', autoTask: false },
  { value: 'SURVEY_CLARIFICATION', label: 'Survey Clarification', category: 'Survey', autoTask: false },
  { value: 'POSITIONING_FEEDBACK', label: 'Positioning Feedback', category: 'Positioning', autoTask: false },
  { value: 'POSITIONING_REVISION', label: 'Positioning Revision', category: 'Positioning', autoTask: true },
  { value: 'TECHNICAL_QUESTION', label: 'Technical Question', category: 'Technical', autoTask: false },
  { value: 'COMPLIANCE_ISSUE', label: 'Compliance Issue', category: 'Compliance', autoTask: true },
  // Planning
  { value: 'PLANNING_QUESTION', label: 'Planning Question', category: 'Planning', autoTask: false },
  { value: 'PA_RESPONSE_NEEDED', label: 'PA Response Needed', category: 'Planning', autoTask: true },
  { value: 'DECISION_NOTICE_ISSUE', label: 'Decision Notice Issue', category: 'Planning', autoTask: false },
  // Installation
  { value: 'DNO_COORDINATION', label: 'DNO Coordination', category: 'Installation', autoTask: false },
  { value: 'INSTALLATION_SCHEDULING', label: 'Installation Scheduling', category: 'Installation', autoTask: false },
  { value: 'SITE_ACCESS', label: 'Site Access', category: 'Installation', autoTask: false },
  // General
  { value: 'DOCUMENT_REQUEST', label: 'Document Request', category: 'General', autoTask: true },
  { value: 'URGENT_ISSUE', label: 'Urgent Issue', category: 'General', autoTask: true },
  { value: 'STATUS_QUERY', label: 'Status Query', category: 'General', autoTask: false },
  { value: 'GENERAL_NOTE', label: 'General Note', category: 'General', autoTask: false },
]

export function AddCommentDialog({
  open,
  onOpenChange,
  projectId,
  parentCommentId,
  contextReferenceId,
  contextReferenceType = 'standalone',
  availableTenants = []
}: AddCommentDialogProps) {
  const [commentText, setCommentText] = React.useState("")
  const [commentType, setCommentType] = React.useState<CommentType>('GENERAL_NOTE')
  const [visibility, setVisibility] = React.useState<'internal' | 'external'>('internal')
  const [showExternalWarning, setShowExternalWarning] = React.useState(false)
  const [requiresResponse, setRequiresResponse] = React.useState(false)
  const [isTask, setIsTask] = React.useState(false)
  const [assignedToTenantId, setAssignedToTenantId] = React.useState<string>()
  const [dueDate, setDueDate] = React.useState<Date>()

  const addComment = useAddComment()
  const { toast } = useToast()
  const { currentTenant } = useTenant()

  // Check if user has permission to create internal-only comments
  // Internal = visible only to your own team (Faces can't see Council internal, Council can't see Faces internal)
  // External = visible to all relevant parties (Faces + Councils)
  // Admins can restrict this to enforce transparency
  const canCreateInternalComments = (currentTenant as any)?.can_create_internal_comments !== false

  // Get selected comment type details
  const selectedType = COMMENT_TYPES.find(t => t.value === commentType)
  
  // Auto-set task when comment type has auto-task enabled
  React.useEffect(() => {
    if (selectedType?.autoTask) {
      setIsTask(true)
      setRequiresResponse(true)
    }
  }, [selectedType])

  // Force external visibility if user can't create internal comments
  React.useEffect(() => {
    if (!canCreateInternalComments) {
      setVisibility('external')
      setShowExternalWarning(true)
    }
  }, [canCreateInternalComments])

  const handleSubmit = async () => {
    if (!commentText.trim()) {
      toast({
        title: "Error",
        description: "Please enter a comment",
        variant: "destructive"
      })
      return
    }

    if (isTask && !assignedToTenantId) {
      toast({
        title: "Error",
        description: "Please assign the task to a tenant",
        variant: "destructive"
      })
      return
    }

    try {
      await addComment.mutateAsync({
        projectId,
        commentText,
        commentType: parentCommentId ? undefined : commentType, // Only set type for top-level comments
        visibility,
        requiresResponse,
        isTask,
        assignedToTenantId,
        dueDate: dueDate?.toISOString(),
        parentCommentId,
        contextReferenceId,
        contextReferenceType
      })

      toast({
        title: "Success",
        description: isTask ? "Task created successfully" : "Comment added successfully"
      })

      // Reset form
      setCommentText("")
      setCommentType('GENERAL_NOTE')
      setVisibility('internal')
      setRequiresResponse(false)
      setIsTask(false)
      setAssignedToTenantId(undefined)
      setDueDate(undefined)
      onOpenChange(false)
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to add comment",
        variant: "destructive"
      })
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isTask ? (
              <>
                <CheckSquare className="h-5 w-5" />
                {parentCommentId ? "Reply with Task" : "Create Task"}
              </>
            ) : (
              <>
                <MessageSquare className="h-5 w-5" />
                {parentCommentId ? "Reply to Comment" : "Add Comment"}
              </>
            )}
          </DialogTitle>
          <DialogDescription>
            {parentCommentId 
              ? "Reply to this comment or create a task"
              : isTask 
                ? "Create a task that requires action from another team"
                : "Add a comment or note to this project"
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Comment Type Selector */}
          {!parentCommentId && (
            <div className="space-y-2">
              <Label htmlFor="comment-type">Comment Type</Label>
              <Select value={commentType} onValueChange={(v: any) => setCommentType(v)}>
                <SelectTrigger id="comment-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {/* Group by category */}
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Eligibility</div>
                  {COMMENT_TYPES.filter(t => t.category === 'Eligibility').map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label} {type.autoTask && '⚡'}
                    </SelectItem>
                  ))}
                  
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Survey & Positioning</div>
                  {COMMENT_TYPES.filter(t => ['Survey', 'Positioning', 'Technical', 'Compliance'].includes(t.category)).map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label} {type.autoTask && '⚡'}
                    </SelectItem>
                  ))}
                  
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Planning</div>
                  {COMMENT_TYPES.filter(t => t.category === 'Planning').map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label} {type.autoTask && '⚡'}
                    </SelectItem>
                  ))}
                  
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">Installation</div>
                  {COMMENT_TYPES.filter(t => t.category === 'Installation').map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                  
                  <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground mt-2">General</div>
                  {COMMENT_TYPES.filter(t => t.category === 'General').map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label} {type.autoTask && '⚡'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedType?.autoTask && (
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  ⚡ This will automatically create a task
                </p>
              )}
            </div>
          )}

          {/* Comment Text */}
          <div className="space-y-2">
            <Label htmlFor="comment">
              {isTask ? "Task Description" : "Comment"}
            </Label>
            <Textarea
              id="comment"
              placeholder={isTask ? "Describe what needs to be done..." : "Add your comment..."}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>

          {/* Visibility Toggle */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div className="flex items-center gap-2">
              {visibility === 'internal' ? (
                <EyeOff className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Eye className="h-4 w-4 text-muted-foreground" />
              )}
              <div>
                <Label className="text-sm font-medium">Visibility</Label>
                <p className="text-xs text-muted-foreground">
                  {visibility === 'internal' 
                    ? 'Only visible to your team'
                    : "Visible to all teams with project access"
                  }
                </p>
              </div>
            </div>
            <Select value={visibility} onValueChange={(v: any) => {
              if (v === 'external') {
                setShowExternalWarning(true)
              } else {
                setShowExternalWarning(false)
              }
              setVisibility(v)
            }}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="internal" disabled={!canCreateInternalComments}>
                  Internal {!canCreateInternalComments && '(Not Permitted)'}
                </SelectItem>
                <SelectItem value="external">External</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Permission Denied Message - Internal comments restricted */}
          {!canCreateInternalComments && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-start gap-2">
                <svg className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-blue-900">Transparency Mode Active</p>
                  <p className="text-xs text-blue-700 mt-1">
                    Your administrator requires all comments to be visible to other organizations for transparency. 
                    Internal-only comments are not permitted.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* External Communication Info */}
          {showExternalWarning && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-start gap-2">
                <svg className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="flex-1">
                  <p className="text-sm font-medium text-green-900">Visible to Other Organizations</p>
                  <p className="text-xs text-green-700 mt-1">
                    This comment will be visible to all relevant organizations (Faces NGO, Councils) for coordination and oversight.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Requires Response */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label className="text-sm font-medium">Requires Response</Label>
              <p className="text-xs text-muted-foreground">
                Flag this comment as needing a reply
              </p>
            </div>
            <Switch
              checked={requiresResponse}
              onCheckedChange={setRequiresResponse}
            />
          </div>

          {/* Convert to Task */}
          <div className="flex items-center justify-between p-3 border rounded-lg">
            <div>
              <Label className="text-sm font-medium">Convert to Task</Label>
              <p className="text-xs text-muted-foreground">
                Assign this as an actionable task
              </p>
            </div>
            <Switch
              checked={isTask}
              onCheckedChange={setIsTask}
            />
          </div>

          {/* Task Options */}
          {isTask && (
            <div className="space-y-3 p-3 border rounded-lg bg-muted/50">
              <h4 className="text-sm font-medium">Task Details</h4>
              
              {/* Assign To */}
              <div className="space-y-2">
                <Label htmlFor="assign-to">Assign To *</Label>
                <Select value={assignedToTenantId} onValueChange={setAssignedToTenantId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select team to assign..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Due Date */}
              <div className="space-y-2">
                <Label>Due Date (Optional)</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="secondary"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !dueDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dueDate ? format(dueDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={dueDate}
                      onSelect={setDueDate}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={addComment.isPending}>
            {addComment.isPending ? "Saving..." : isTask ? "Create Task" : "Add Comment"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
