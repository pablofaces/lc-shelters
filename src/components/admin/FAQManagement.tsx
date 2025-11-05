import * as React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { Plus, Edit, Trash2, Loader2, HelpCircle, Eye, EyeOff } from "lucide-react"

interface FAQItem {
  id: string
  question: string
  answer: string
  category: string
  tags: string[]
  action_link_label?: string
  action_link_href?: string
  display_order: number
  is_active: boolean
}

interface FAQCategory {
  id: string
  name: string
  icon: string
  display_order: number
}

export function FAQManagement() {
  const [faqs, setFaqs] = useState<FAQItem[]>([])
  const [categories, setCategories] = useState<FAQCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingFaq, setEditingFaq] = useState<FAQItem | null>(null)
  const [saving, setSaving] = useState(false)
  const { toast } = useToast()

  // Form state
  const [question, setQuestion] = useState("")
  const [answer, setAnswer] = useState("")
  const [category, setCategory] = useState("")
  const [tags, setTags] = useState("")
  const [actionLinkLabel, setActionLinkLabel] = useState("")
  const [actionLinkHref, setActionLinkHref] = useState("")
  const [isActive, setIsActive] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      // Load FAQs
      const { data: faqData, error: faqError } = await supabase
        .from('faq_items')
        .select('*')
        .order('display_order')

      if (faqError) throw faqError

      // Load categories
      const { data: catData, error: catError } = await supabase
        .from('faq_categories')
        .select('*')
        .eq('is_active', true)
        .order('display_order')

      if (catError) throw catError

      setFaqs(faqData || [])
      setCategories(catData || [])
    } catch (error) {
      console.error('Error loading FAQ data:', error)
      toast({
        title: "Error",
        description: "Failed to load FAQ data",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  const openDialog = (faq?: FAQItem) => {
    if (faq) {
      setEditingFaq(faq)
      setQuestion(faq.question)
      setAnswer(faq.answer)
      setCategory(faq.category)
      setTags(faq.tags.join(', '))
      setActionLinkLabel(faq.action_link_label || '')
      setActionLinkHref(faq.action_link_href || '')
      setIsActive(faq.is_active)
    } else {
      setEditingFaq(null)
      setQuestion('')
      setAnswer('')
      setCategory(categories[0]?.name || '')
      setTags('')
      setActionLinkLabel('')
      setActionLinkHref('')
      setIsActive(true)
    }
    setDialogOpen(true)
  }

  const handleSave = async () => {
    if (!question || !answer || !category) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive"
      })
      return
    }

    setSaving(true)
    try {
      const tagsArray = tags.split(',').map(t => t.trim()).filter(t => t)
      const faqData = {
        question,
        answer,
        category,
        tags: tagsArray,
        action_link_label: actionLinkLabel || null,
        action_link_href: actionLinkHref || null,
        is_active: isActive,
        display_order: editingFaq?.display_order || faqs.length
      }

      if (editingFaq) {
        // Update existing
        const { error } = await supabase
          .from('faq_items')
          .update(faqData)
          .eq('id', editingFaq.id)

        if (error) throw error

        toast({
          title: "Success",
          description: "FAQ updated successfully"
        })
      } else {
        // Create new
        const { error } = await supabase
          .from('faq_items')
          .insert([faqData])

        if (error) throw error

        toast({
          title: "Success",
          description: "FAQ created successfully"
        })
      }

      setDialogOpen(false)
      loadData()
    } catch (error) {
      console.error('Error saving FAQ:', error)
      toast({
        title: "Error",
        description: "Failed to save FAQ",
        variant: "destructive"
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this FAQ?')) return

    try {
      const { error } = await supabase
        .from('faq_items')
        .delete()
        .eq('id', id)

      if (error) throw error

      toast({
        title: "Success",
        description: "FAQ deleted successfully"
      })
      loadData()
    } catch (error) {
      console.error('Error deleting FAQ:', error)
      toast({
        title: "Error",
        description: "Failed to delete FAQ",
        variant: "destructive"
      })
    }
  }

  const toggleActive = async (faq: FAQItem) => {
    try {
      const { error } = await supabase
        .from('faq_items')
        .update({ is_active: !faq.is_active })
        .eq('id', faq.id)

      if (error) throw error

      toast({
        title: "Success",
        description: `FAQ ${!faq.is_active ? 'activated' : 'deactivated'}`
      })
      loadData()
    } catch (error) {
      console.error('Error toggling FAQ:', error)
      toast({
        title: "Error",
        description: "Failed to update FAQ",
        variant: "destructive"
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">FAQ Management</h2>
          <p className="text-muted-foreground">
            Manage help center questions and answers
          </p>
        </div>
        <Button onClick={() => openDialog()} className="gap-2">
          <Plus className="h-4 w-4" />
          Add FAQ
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total FAQs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{faqs.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {faqs.filter(f => f.is_active).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* FAQ List */}
      <Card>
        <CardHeader>
          <CardTitle>All FAQs</CardTitle>
          <CardDescription>
            Click to edit or delete FAQ items
          </CardDescription>
        </CardHeader>
        <CardContent>
          {faqs.length === 0 ? (
            <div className="text-center py-12">
              <HelpCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No FAQs yet</p>
              <p className="text-sm text-muted-foreground">
                Create your first FAQ to get started
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {faqs.map((faq) => (
                <div
                  key={faq.id}
                  className="flex items-start justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium">{faq.question}</p>
                      {!faq.is_active && (
                        <Badge variant="outline" className="text-xs">
                          Inactive
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                      {faq.answer}
                    </p>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {faq.category}
                      </Badge>
                      {faq.action_link_label && (
                        <Badge className="text-xs">
                          Has Action Link
                        </Badge>
                      )}
                      {faq.tags.map((tag, i) => (
                        <Badge key={i} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleActive(faq)}
                    >
                      {faq.is_active ? (
                        <Eye className="h-4 w-4" />
                      ) : (
                        <EyeOff className="h-4 w-4" />
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openDialog(faq)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(faq.id)}
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit/Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingFaq ? 'Edit FAQ' : 'Create FAQ'}
            </DialogTitle>
            <DialogDescription>
              {editingFaq ? 'Update the FAQ details' : 'Add a new FAQ to the help center'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="question">Question *</Label>
              <Input
                id="question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="How do I...?"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="answer">Answer *</Label>
              <Textarea
                id="answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Detailed answer..."
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.name}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags (comma-separated)</Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="invite, users, email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="actionLabel">Action Link Label (optional)</Label>
              <Input
                id="actionLabel"
                value={actionLinkLabel}
                onChange={(e) => setActionLinkLabel(e.target.value)}
                placeholder="Go to User Management"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="actionHref">Action Link URL (optional)</Label>
              <Input
                id="actionHref"
                value={actionLinkHref}
                onChange={(e) => setActionLinkHref(e.target.value)}
                placeholder="/app/admin/users"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="isActive">Active (visible to users)</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {editingFaq ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
