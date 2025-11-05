import * as React from "react"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Zap,
  FileText,
  MapPin,
  Calculator,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Upload
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { DNOApplicationFormData } from "@/domain/entities/milestone3"

interface DNOApplicationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  onDNOSubmitted?: () => void
}

export function DNOApplicationDialog({
  open,
  onOpenChange,
  projectId,
  onDNOSubmitted
}: DNOApplicationDialogProps) {
  const [formData, setFormData] = useState<DNOApplicationFormData>({
    enemalta_reference: '',
    application_date: '',
    electrical_load_kw: 0,
    connection_point_description: '',
    special_requirements: ''
  })
  const [documents, setDocuments] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()

  const handleInputChange = (field: keyof DNOApplicationFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    setDocuments(prev => [...prev, ...files])
  }

  const removeDocument = (index: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== index))
  }

  const validateForm = () => {
    if (!formData.enemalta_reference.trim()) {
      setError('Enemalta reference is required')
      return false
    }

    if (!formData.application_date) {
      setError('Application date is required')
      return false
    }

    if (!formData.electrical_load_kw || formData.electrical_load_kw <= 0) {
      setError('Electrical load must be greater than 0')
      return false
    }

    if (!formData.connection_point_description.trim()) {
      setError('Connection point description is required')
      return false
    }

    // Check for required document types
    const hasElectricalDrawings = documents.some(doc =>
      doc.name.toLowerCase().includes('electrical') ||
      doc.name.toLowerCase().includes('drawing') ||
      doc.type === 'application/pdf'
    )

    const hasLoadCalculations = documents.some(doc =>
      doc.name.toLowerCase().includes('load') ||
      doc.name.toLowerCase().includes('calculation')
    )

    const hasSitePlan = documents.some(doc =>
      doc.name.toLowerCase().includes('site') ||
      doc.name.toLowerCase().includes('plan')
    )

    if (!hasElectricalDrawings) {
      setError('Electrical drawings are required')
      return false
    }

    if (!hasLoadCalculations) {
      setError('Load calculations are required')
      return false
    }

    if (!hasSitePlan) {
      setError('Site plan with electrical routing is required')
      return false
    }

    return true
  }

  const handleSubmit = async () => {
    if (!validateForm()) return

    setLoading(true)
    setError(null)

    try {
      // Create DNO application
      const { data: dnoData, error: dnoError } = await supabase
        .from('dno_applications')
        .insert({
          project_id: projectId,
          enemalta_reference: formData.enemalta_reference,
          application_date: formData.application_date,
          electrical_load_kw: formData.electrical_load_kw,
          connection_point_description: formData.connection_point_description,
          special_requirements: formData.special_requirements,
          status: 'submitted'
        })
        .select()
        .single()

      if (dnoError) throw dnoError

      // Upload documents
      const uploadPromises = documents.map(async (file, index) => {
        const fileExt = file.name.split('.').pop()
        const fileName = `dno_${projectId}_${Date.now()}_${index}.${fileExt}`
        const filePath = `projects/${projectId}/dno/${fileName}`

        // Upload file to storage
        const { error: uploadError } = await supabase.storage
          .from('project-documents')
          .upload(filePath, file)

        if (uploadError) throw uploadError

        // Create document record
        const { error: docError } = await supabase
          .from('documents')
          .insert({
            project_id: projectId,
            name: file.name,
            file_path: filePath,
            file_size: file.size,
            category: 'dno_application',
            tenant_id: (await supabase.auth.getUser()).data.user?.user_metadata?.tenant_id
          })

        if (docError) throw docError
      })

      await Promise.all(uploadPromises)

      toast({
        title: "DNO Application Submitted",
        description: "The DNO application has been submitted to Enemalta for processing.",
      })

      onDNOSubmitted?.()
      onOpenChange(false)

      // Reset form
      setFormData({
        enemalta_reference: '',
        application_date: '',
        electrical_load_kw: 0,
        connection_point_description: '',
        special_requirements: ''
      })
      setDocuments([])

    } catch (err: any) {
      console.error('Error submitting DNO application:', err)
      setError(err.message || 'Failed to submit DNO application')
    } finally {
      setLoading(false)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i]
  }

  const getDocumentCategory = (file: File) => {
    const name = file.name.toLowerCase()
    if (name.includes('electrical') && (name.includes('drawing') || file.type === 'application/pdf')) {
      return 'Electrical Drawings'
    }
    if (name.includes('load') || name.includes('calculation')) {
      return 'Load Calculations'
    }
    if (name.includes('site') || name.includes('plan')) {
      return 'Site Plan'
    }
    return 'Supporting Document'
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            DNO Application - Enemalta
          </DialogTitle>
          <DialogDescription>
            Submit electrical connection application to Enemalta (Distribution Network Operator).
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[70vh]">
          <div className="space-y-6 pr-4">
            {/* Application Details */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Application Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="enemalta-ref">Enemalta Reference *</Label>
                    <Input
                      id="enemalta-ref"
                      value={formData.enemalta_reference}
                      onChange={(e) => handleInputChange('enemalta_reference', e.target.value)}
                      placeholder="ENE/2025/1234"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label htmlFor="application-date">Application Date *</Label>
                    <Input
                      id="application-date"
                      type="date"
                      value={formData.application_date}
                      onChange={(e) => handleInputChange('application_date', e.target.value)}
                      className="mt-1"
                      max={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="electrical-load">Electrical Load (kW) *</Label>
                    <Input
                      id="electrical-load"
                      type="number"
                      min="0"
                      step="0.1"
                      value={formData.electrical_load_kw}
                      onChange={(e) => handleInputChange('electrical_load_kw', parseFloat(e.target.value) || 0)}
                      placeholder="5.5"
                      className="mt-1"
                    />
                  </div>
                  <div></div>
                </div>

                <div>
                  <Label htmlFor="connection-point">Connection Point Description *</Label>
                  <Textarea
                    id="connection-point"
                    value={formData.connection_point_description}
                    onChange={(e) => handleInputChange('connection_point_description', e.target.value)}
                    placeholder="Describe the electrical connection point (e.g., existing pole, underground cable, etc.)"
                    rows={2}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="special-requirements">Special Requirements</Label>
                  <Textarea
                    id="special-requirements"
                    value={formData.special_requirements}
                    onChange={(e) => handleInputChange('special_requirements', e.target.value)}
                    placeholder="Any special electrical requirements or notes..."
                    rows={2}
                    className="mt-1"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Required Documents */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Required Documents</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4">
                  <div className="flex items-start gap-3 p-3 border rounded">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Electrical Drawings (CAD/PDF) *</p>
                      <p className="text-sm text-muted-foreground">Detailed electrical layout and schematics</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 border rounded">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Load Calculations *</p>
                      <p className="text-sm text-muted-foreground">Electrical load analysis and calculations</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 border rounded">
                    <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                    <div>
                      <p className="font-medium">Site Plan with Electrical Routing *</p>
                      <p className="text-sm text-muted-foreground">Site layout showing electrical cable routing</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 border rounded">
                    <FileText className="h-5 w-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="font-medium">Enemalta Correspondence (Optional)</p>
                      <p className="text-sm text-muted-foreground">Previous communications or reference documents</p>
                    </div>
                  </div>
                </div>

                {/* File Upload */}
                <div>
                  <Label htmlFor="documents">Upload Documents</Label>
                  <div className="mt-2">
                    <Input
                      id="documents"
                      type="file"
                      multiple
                      accept=".pdf,.dwg,.dxf,.doc,.docx,.xls,.xlsx"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => document.getElementById('documents')?.click()}
                      className="w-full"
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Choose Files
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Supported formats: PDF, DWG, DXF, DOC, DOCX, XLS, XLSX
                  </p>
                </div>

                {/* Uploaded Files */}
                {documents.length > 0 && (
                  <div className="space-y-2">
                    <Label>Uploaded Files ({documents.length})</Label>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {documents.map((file, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <FileText className="h-4 w-4 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{file.name}</p>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="text-xs">
                                  {getDocumentCategory(file)}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {formatFileSize(file.size)}
                                </span>
                              </div>
                            </div>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeDocument(index)}
                          >
                            ✕
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
          </div>
        </ScrollArea>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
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
                <Zap className="h-4 w-4 mr-2" />
                Submit DNO Application
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
