import * as React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  FileText,
  MapPin,
  Wrench,
  Zap,
  Building,
  Eye,
  Package,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Loader2
} from "lucide-react"
import { useProjectDocuments } from "@/hooks/useDocuments"
import { supabase } from "@/integrations/supabase/client"
import { TechnicalPackFormData } from "@/domain/entities/milestone3"
import { useToast } from "@/hooks/use-toast"

interface TechnicalPackPrepareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  onPackPrepared: () => void
}

export function TechnicalPackPrepareDialog({
  open,
  onOpenChange,
  projectId,
  onPackPrepared,
}: TechnicalPackPrepareDialogProps) {
  const [formData, setFormData] = useState<TechnicalPackFormData>({
    title: '',
    description: '',
    instructions_for_tenant: '',
    notes_for_architect: '',
    review_deadline: '',
    selected_document_ids: []
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const { data: documents, isLoading: documentsLoading } = useProjectDocuments(projectId)
  const { toast } = useToast()

  // Auto-generate title when component opens
  useEffect(() => {
    if (open && !formData.title) {
      const today = new Date()
      const formattedDate = today.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
      setFormData(prev => ({
        ...prev,
        title: `Technical Package - ${formattedDate}`,
        instructions_for_tenant: `Please review all documents carefully. This package contains all technical information required for PA application preparation. Review the positioning drawings, technical specifications, and foundation details. If you have any questions or need changes, please contact Faces NGO directly.`
      }))
    }
  }, [open, formData.title])

  const handleInputChange = (field: keyof TechnicalPackFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleDocumentToggle = (documentId: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      selected_document_ids: checked
        ? [...prev.selected_document_ids, documentId]
        : prev.selected_document_ids.filter(id => id !== documentId)
    }))
  }

  // Group documents by category for better display
  const groupedDocuments = React.useMemo(() => {
    if (!documents) return {}

    return documents.reduce((acc, doc) => {
      const category = doc.category || 'other'
      if (!acc[category]) acc[category] = []
      acc[category].push(doc)
      return acc
    }, {} as Record<string, typeof documents>)
  }, [documents])

  // Auto-select key documents
  const handleAutoSelectKeyDocs = () => {
    const keyCategories = ['survey_cad', 'survey_pdf', 'positioning_drawings_cad', 'positioning_drawings_pdf', 'faces_positioning_drawings']
    const keyDocIds = documents?.filter(doc =>
      keyCategories.includes(doc.category)
    ).map(doc => doc.id) || []

    setFormData(prev => ({
      ...prev,
      selected_document_ids: [...new Set([...prev.selected_document_ids, ...keyDocIds])]
    }))
  }

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      setError('Package title is required')
      return
    }

    if (formData.selected_document_ids.length === 0) {
      setError('Please select at least one document to include in the package')
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Create technical pack
      const { data: packData, error: packError } = await supabase
        .from('technical_packs')
        .insert({
          project_id: projectId,
          title: formData.title,
          description: formData.description,
          instructions_for_tenant: formData.instructions_for_tenant,
          notes_for_architect: formData.notes_for_architect,
          review_deadline: formData.review_deadline ? new Date(formData.review_deadline).toISOString() : null
        })
        .select()
        .single()

      if (packError) throw packError

      // Add selected documents to pack
      const documentLinks = formData.selected_document_ids.map((docId, index) => ({
        technical_pack_id: packData.id,
        document_id: docId,
        document_order: index
      }))

      const { error: docsError } = await supabase
        .from('technical_pack_documents')
        .insert(documentLinks)

      if (docsError) throw docsError

      toast({
        title: "Technical Package Prepared",
        description: "The technical package has been prepared and sent to the tenant for review.",
      })

      onPackPrepared()
      onOpenChange(false)

      // Reset form
      setFormData({
        title: '',
        description: '',
        instructions_for_tenant: '',
        notes_for_architect: '',
        review_deadline: '',
        selected_document_ids: []
      })

    } catch (err: any) {
      console.error('Error creating technical pack:', err)
      setError(err.message || 'Failed to create technical package')
    } finally {
      setLoading(false)
    }
  }

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'survey_cad':
      case 'positioning_drawings_cad':
      case 'faces_positioning_drawings':
        return <MapPin className="h-4 w-4" />
      case 'survey_pdf':
      case 'positioning_drawings_pdf':
        return <FileText className="h-4 w-4" />
      case 'faces_positioning_cad':
        return <Building className="h-4 w-4" />
      case 'faces_info_package':
        return <Package className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getCategoryLabel = (category: string) => {
    const labels: Record<string, string> = {
      survey_cad: 'Survey CAD',
      survey_pdf: 'Survey PDF',
      positioning_drawings_cad: 'Positioning CAD',
      positioning_drawings_pdf: 'Positioning PDF',
      faces_positioning_drawings: 'Faces Positioning',
      faces_positioning_cad: 'Faces CAD',
      faces_info_package: 'Technical Info',
      photos: 'Site Photos'
    }
    return labels[category] || category.replace('_', ' ').toUpperCase()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Prepare Technical Package
          </DialogTitle>
          <DialogDescription>
            Prepare a comprehensive technical package for the tenant to review before architect invitation.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-h-[70vh] overflow-hidden">
          {/* Left Column - Package Details */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Package Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Package Title *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="Technical Package - Date"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="Brief description of the package contents..."
                    rows={2}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="deadline">Review Deadline</Label>
                  <Input
                    id="deadline"
                    type="date"
                    value={formData.review_deadline}
                    onChange={(e) => handleInputChange('review_deadline', e.target.value)}
                    className="mt-1"
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Instructions for Tenant</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={formData.instructions_for_tenant}
                  onChange={(e) => handleInputChange('instructions_for_tenant', e.target.value)}
                  placeholder="Instructions for the tenant..."
                  rows={4}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Notes for Architect</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={formData.notes_for_architect}
                  onChange={(e) => handleInputChange('notes_for_architect', e.target.value)}
                  placeholder="Private notes for the architect (not visible to tenant)..."
                  rows={3}
                />
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Document Selection */}
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Select Documents</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAutoSelectKeyDocs}
                    disabled={documentsLoading}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Auto-select Key Docs
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  {documentsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <span className="ml-2">Loading documents...</span>
                    </div>
                  ) : !documents || documents.length === 0 ? (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        No documents available. Upload documents first.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <div className="space-y-3">
                      {Object.entries(groupedDocuments).map(([category, categoryDocs]) => (
                        <div key={category}>
                          <div className="flex items-center gap-2 mb-2">
                            {getCategoryIcon(category)}
                            <Badge variant="secondary" className="text-xs">
                              {getCategoryLabel(category)} ({categoryDocs.length})
                            </Badge>
                          </div>
                          <div className="space-y-2 ml-6">
                            {categoryDocs.map((doc) => (
                              <div key={doc.id} className="flex items-center space-x-2">
                                <Checkbox
                                  id={doc.id}
                                  checked={formData.selected_document_ids.includes(doc.id)}
                                  onCheckedChange={(checked) =>
                                    handleDocumentToggle(doc.id, checked as boolean)
                                  }
                                />
                                <Label
                                  htmlFor={doc.id}
                                  className="text-sm flex-1 cursor-pointer"
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="truncate">{doc.name}</span>
                                    <span className="text-xs text-muted-foreground ml-2">
                                      {(doc.file_size / 1024 / 1024).toFixed(1)}MB
                                    </span>
                                  </div>
                                </Label>
                              </div>
                            ))}
                          </div>
                          <Separator className="mt-3" />
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>

            {formData.selected_document_ids.length > 0 && (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  {formData.selected_document_ids.length} document{formData.selected_document_ids.length !== 1 ? 's' : ''} selected
                </AlertDescription>
              </Alert>
            )}
          </div>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading || formData.selected_document_ids.length === 0}
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Preparing Package...
              </>
            ) : (
              <>
                <Package className="h-4 w-4 mr-2" />
                Prepare & Send Package
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
