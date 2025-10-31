import * as React from "react"
import { useState } from "react"
import { DocumentCategory } from "@/domain/entities/types"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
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
import { Upload, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface DocumentUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpload: (file: File, category: DocumentCategory) => Promise<void>
  loading?: boolean
}

const DOCUMENT_CATEGORIES: { value: DocumentCategory; label: string }[] = [
  { value: "survey", label: "Survey" },
  { value: "survey_cad", label: "Survey CAD Files" },
  { value: "survey_pdf", label: "Survey Reports (PDF)" },
  { value: "photos", label: "Photos" },
  { value: "tm_precheck", label: "TM Precheck" },
  { value: "im_precheck", label: "IM Precheck" },
  { value: "enemalta_precheck", label: "Enemalta Precheck" },
  { value: "technical_pack", label: "Technical Pack" },
  { value: "dno_application", label: "DNO Application" },
  { value: "dno_approval", label: "DNO Approval" },
  { value: "certification", label: "Certification" },
  { value: "other", label: "Other" },
]

export function DocumentUploadDialog({
  open,
  onOpenChange,
  onUpload,
  loading: externalLoading = false,
}: DocumentUploadDialogProps) {
  const [file, setFile] = useState<File | null>(null)
  const [category, setCategory] = useState<DocumentCategory | "">("")
  const [internalLoading, setInternalLoading] = useState(false)
  const [error, setError] = useState("")

  const loading = externalLoading || internalLoading

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      // Validate file size (max 50MB)
      if (selectedFile.size > 50 * 1024 * 1024) {
        setError("File size must be less than 50MB")
        setFile(null)
        return
      }
      setFile(selectedFile)
      setError("")
    }
  }

  const handleSubmit = async () => {
    if (!file || !category) {
      setError("Please select both a file and category")
      return
    }

    setInternalLoading(true)
    setError("")
    
    try {
      await onUpload(file, category)
      onOpenChange(false)
      setFile(null)
      setCategory("")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload document")
    } finally {
      setInternalLoading(false)
    }
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!loading) {
      onOpenChange(newOpen)
      if (!newOpen) {
        setFile(null)
        setCategory("")
        setError("")
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Upload Document</DialogTitle>
          <DialogDescription>
            Upload a document and assign it to a category.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="category">Document Category</Label>
            <Select value={category} onValueChange={(value) => setCategory(value as DocumentCategory)}>
              <SelectTrigger id="category">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="file">File</Label>
            <div className="flex items-center gap-2">
              <Input
                id="file"
                type="file"
                onChange={handleFileChange}
                disabled={loading}
                accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.zip,.dxf,.dwg,.geojson,.shp"
              />
            </div>
            {file && (
              <p className="text-sm text-muted-foreground">
                Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Supported formats: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG, ZIP, DXF, DWG, GeoJSON, SHP (Max 50MB)
            </p>
          </div>

          {error && (
            <Alert variant="default">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => handleOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!file || !category || loading} className="gap-2">
            <Upload className="h-4 w-4" />
            {loading ? "Uploading..." : "Upload"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
