import * as React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent } from "@/components/ui/card"
import { CheckCircle2, AlertCircle, Loader2, FileCheck } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { CompletionChecklistFormData, CHECKLIST_ITEMS } from "@/domain/entities/milestone4"

interface CompletionChecklistDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  onComplete?: () => void
}

export function CompletionChecklistDialog({
  open,
  onOpenChange,
  projectId,
  onComplete
}: CompletionChecklistDialogProps) {
  const [formData, setFormData] = useState<CompletionChecklistFormData>({
    shelter_installed: false,
    shelter_level_and_secure: false,
    electrical_connected: false,
    lighting_functional: false,
    signage_installed: false,
    area_cleaned: false,
    safety_compliant: false,
    inspection_notes: ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleCheckboxChange = (field: keyof Omit<CompletionChecklistFormData, 'inspection_notes'>, checked: boolean) => {
    setFormData(prev => ({ ...prev, [field]: checked }))
  }

  const allItemsChecked = () => {
    return (
      formData.shelter_installed &&
      formData.shelter_level_and_secure &&
      formData.electrical_connected &&
      formData.lighting_functional &&
      formData.signage_installed &&
      formData.area_cleaned &&
      formData.safety_compliant
    )
  }

  const handleSubmit = async () => {
    setLoading(true)
    setError(null)

    try {
      const { data, error: rpcError } = await supabase.rpc('submit_completion_checklist', {
        p_project_id: projectId,
        p_shelter_installed: formData.shelter_installed,
        p_shelter_level_and_secure: formData.shelter_level_and_secure,
        p_electrical_connected: formData.electrical_connected,
        p_lighting_functional: formData.lighting_functional,
        p_signage_installed: formData.signage_installed,
        p_area_cleaned: formData.area_cleaned,
        p_safety_compliant: formData.safety_compliant,
        p_inspection_notes: formData.inspection_notes || null
      })

      if (rpcError) throw rpcError

      if (data && !data.success) {
        throw new Error(data.error || 'Failed to submit checklist')
      }

      const isComplete = data && data.all_checked

      toast({
        title: isComplete ? "Project Completed!" : "Checklist Saved",
        description: isComplete 
          ? "All checklist items completed. Project marked as COMPLETE."
          : "Checklist saved. Complete all items to mark project as complete.",
      })

      onComplete?.()
      onOpenChange(false)

      // Reset form
      setFormData({
        shelter_installed: false,
        shelter_level_and_secure: false,
        electrical_connected: false,
        lighting_functional: false,
        signage_installed: false,
        area_cleaned: false,
        safety_compliant: false,
        inspection_notes: ''
      })

    } catch (err: any) {
      console.error('Error submitting checklist:', err)
      setError(err.message || 'Failed to submit checklist')
    } finally {
      setLoading(false)
    }
  }

  const checkedCount = Object.values(formData).filter(
    (value, index) => index < 7 && value === true
  ).length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileCheck className="h-5 w-5" />
            Final Inspection Checklist
          </DialogTitle>
          <DialogDescription>
            Complete the final inspection checklist to mark the project as complete.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4 overflow-y-auto max-h-[60vh]">
          {/* Progress Card */}
          <Card className={allItemsChecked() ? "border-green-500 bg-green-50" : ""}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">
                    {checkedCount} of {CHECKLIST_ITEMS.length} items completed
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {allItemsChecked() 
                      ? "All items checked! Project will be marked as COMPLETE."
                      : "Complete all items to finalize the project."}
                  </p>
                </div>
                {allItemsChecked() && (
                  <CheckCircle2 className="h-8 w-8 text-green-600" />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Checklist Items */}
          <div className="space-y-4">
            <h3 className="text-sm font-medium">Inspection Items</h3>
            
            {CHECKLIST_ITEMS.map((item) => (
              <div
                key={item.key}
                className={`flex items-start space-x-3 p-3 rounded-lg border ${
                  formData[item.key as keyof Omit<CompletionChecklistFormData, 'inspection_notes'>]
                    ? 'bg-green-50 border-green-200'
                    : 'bg-white'
                }`}
              >
                <Checkbox
                  id={item.key}
                  checked={formData[item.key as keyof Omit<CompletionChecklistFormData, 'inspection_notes'>]}
                  onCheckedChange={(checked) => 
                    handleCheckboxChange(
                      item.key as keyof Omit<CompletionChecklistFormData, 'inspection_notes'>,
                      checked as boolean
                    )
                  }
                  className="mt-1"
                />
                <div className="flex-1">
                  <Label
                    htmlFor={item.key}
                    className="text-sm font-medium cursor-pointer"
                  >
                    {item.label}
                  </Label>
                </div>
                {formData[item.key as keyof Omit<CompletionChecklistFormData, 'inspection_notes'>] && (
                  <CheckCircle2 className="h-5 w-5 text-green-600 flex-shrink-0" />
                )}
              </div>
            ))}
          </div>

          {/* Inspection Notes */}
          <div>
            <Label htmlFor="inspection-notes">Inspection Notes (Optional)</Label>
            <Textarea
              id="inspection-notes"
              value={formData.inspection_notes}
              onChange={(e) => setFormData(prev => ({ ...prev, inspection_notes: e.target.value }))}
              placeholder="Add any observations, issues, or recommendations from the final inspection..."
              rows={4}
              className="mt-1"
            />
          </div>

          {/* Warning if not all checked */}
          {!allItemsChecked() && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                The checklist will be saved, but the project will not be marked as COMPLETE 
                until all items are checked.
              </AlertDescription>
            </Alert>
          )}

          {/* Success message if all checked */}
          {allItemsChecked() && (
            <Alert className="border-green-500 bg-green-50">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                All checklist items are complete! Submitting this will mark the project as COMPLETE 
                and finalize the installation.
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <FileCheck className="h-4 w-4 mr-2" />
                {allItemsChecked() ? 'Complete Project' : 'Save Checklist'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
