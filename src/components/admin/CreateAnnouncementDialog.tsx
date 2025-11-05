import * as React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select-radix"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { Megaphone, Loader2 } from "lucide-react"

interface CreateAnnouncementDialogProps {
  tenantId: string
  onSuccess?: () => void
}

export function CreateAnnouncementDialog({ tenantId, onSuccess }: CreateAnnouncementDialogProps) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const [formData, setFormData] = useState({
    title: '',
    message: '',
    priority: 'normal',
    category: '',
    target_audience: 'all',
    is_pinned: false,
    requires_acknowledgment: false,
    publish_now: true
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title || !formData.message) {
      toast({
        title: "Missing information",
        description: "Please provide both title and message",
        variant: "destructive"
      })
      return
    }

    setLoading(true)
    try {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) throw new Error('Not authenticated')

      const announcementData = {
        tenant_id: tenantId,
        created_by: user.user.id,
        title: formData.title,
        message: formData.message,
        priority: formData.priority,
        category: formData.category || null,
        target_audience: formData.target_audience,
        is_pinned: formData.is_pinned,
        requires_acknowledgment: formData.requires_acknowledgment,
        status: formData.publish_now ? 'published' : 'draft',
        published_at: formData.publish_now ? new Date().toISOString() : null
      }

      const { error } = await supabase
        .from('announcements')
        .insert(announcementData)

      if (error) throw error

      toast({
        title: "Announcement created",
        description: formData.publish_now 
          ? "Your announcement has been published" 
          : "Your announcement has been saved as draft"
      })

      setOpen(false)
      setFormData({
        title: '',
        message: '',
        priority: 'normal',
        category: '',
        target_audience: 'all',
        is_pinned: false,
        requires_acknowledgment: false,
        publish_now: true
      })
      onSuccess?.()
    } catch (error) {
      console.error('Error creating announcement:', error)
      toast({
        title: "Failed to create announcement",
        description: error instanceof Error ? error.message : "An error occurred",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Megaphone className="h-4 w-4" />
          New Announcement
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Announcement</DialogTitle>
          <DialogDescription>
            Send an announcement to users in your organization
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Important Update"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="message">Message *</Label>
            <Textarea
              id="message"
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Enter your announcement message..."
              rows={6}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => setFormData({ ...formData, priority: value })}
              >
                <SelectTrigger id="priority">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category (Optional)</Label>
              <Input
                id="category"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g., System, Policy, Event"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="audience">Target Audience</Label>
            <Select
              value={formData.target_audience}
              onValueChange={(value) => setFormData({ ...formData, target_audience: value })}
            >
              <SelectTrigger id="audience">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="admins">Admins Only</SelectItem>
                <SelectItem value="users">Regular Users Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="pinned">Pin Announcement</Label>
                <p className="text-xs text-muted-foreground">
                  Pinned announcements appear at the top
                </p>
              </div>
              <Switch
                id="pinned"
                checked={formData.is_pinned}
                onCheckedChange={(checked) => setFormData({ ...formData, is_pinned: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="acknowledgment">Require Acknowledgment</Label>
                <p className="text-xs text-muted-foreground">
                  Users must acknowledge they've read this
                </p>
              </div>
              <Switch
                id="acknowledgment"
                checked={formData.requires_acknowledgment}
                onCheckedChange={(checked) => setFormData({ ...formData, requires_acknowledgment: checked })}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="publish">Publish Immediately</Label>
                <p className="text-xs text-muted-foreground">
                  Uncheck to save as draft
                </p>
              </div>
              <Switch
                id="publish"
                checked={formData.publish_now}
                onCheckedChange={(checked) => setFormData({ ...formData, publish_now: checked })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                formData.publish_now ? 'Publish' : 'Save Draft'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
