import * as React from "react"
import { useState } from "react"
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
import { Input } from "@/components/ui/input"
import { Upload, FileText, AlertCircle, CheckCircle2, X } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface SurveyUploadDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  onUpload: (files: {[key: string]: File}, photos: File[], notes: string) => Promise<void>
  loading?: boolean
}

export function SurveyUploadDialog({
  open,
  onOpenChange,
  projectId,
  onUpload,
  loading = false,
}: SurveyUploadDialogProps) {
  const [uploadedFiles, setUploadedFiles] = useState<{[key: string]: File}>({})
  const [photos, setPhotos] = useState<{file: File, tag: string}[]>([])
  const [photoTag, setPhotoTag] = useState<string>('general')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Get list of used directional tags
  const usedDirectionalTags = photos
    .map(p => p.tag)
    .filter(tag => ['north', 'south', 'east', 'west'].includes(tag))

  // File validation
  const validateFile = (file: File, category: string) => {
    const maxSizes = {
      location_plan: 50 * 1024 * 1024,
      block_plan: 50 * 1024 * 1024,
      topographic: 50 * 1024 * 1024,
      tree_constraints: 50 * 1024 * 1024,
      utilities: 50 * 1024 * 1024,
      survey_report: 20 * 1024 * 1024,
      coordinates: 5 * 1024 * 1024,
      photo: 10 * 1024 * 1024
    }

    if (file.size > maxSizes[category as keyof typeof maxSizes]) {
      return `File size must be less than ${maxSizes[category as keyof typeof maxSizes] / (1024 * 1024)}MB`
    }

    return null
  }

  const handleFileChange = (category: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const validationError = validateFile(file, category)
      if (validationError) {
        setError(validationError)
        return
      }
      setUploadedFiles(prev => ({ ...prev, [category]: file }))
      setError(null)
    }
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      const fileArray = Array.from(files).map(file => ({
        file,
        tag: photoTag
      }))
      setPhotos(prev => [...prev, ...fileArray])
    }
  }

  const removeFile = (category: string) => {
    setUploadedFiles(prev => {
      const updated = { ...prev }
      delete updated[category]
      return updated
    })
  }

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index))
  }

  const handleSubmit = async () => {
    // Check required files
    const requiredFiles = ['location_plan', 'block_plan', 'topographic', 'survey_report']
    const missingFiles = requiredFiles.filter(file => !uploadedFiles[file])

    if (missingFiles.length > 0) {
      setError(`Missing required files: ${missingFiles.join(', ').replace(/_/g, ' ')}`)
      return
    }

    if (photos.length < 3) {
      setError('Minimum 3 photographs required')
      return
    }

    try {
      await onUpload(uploadedFiles, photos.map(p => p.file), notes)
      onOpenChange(false)
      setUploadedFiles({})
      setPhotos([])
      setNotes('')
      setError(null)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to upload survey')
    }
  }

  const handleClose = () => {
    setUploadedFiles({})
    setPhotos([])
    setNotes('')
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5 text-blue-500" />
            Upload Site Survey
          </DialogTitle>
          <DialogDescription>
            Upload the completed site survey from your surveyor. All required files must be provided.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] overflow-y-auto pr-4">
          <div className="space-y-6 py-4">
            {error && (
              <Alert className="border-red-200 bg-red-50">
                <AlertCircle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-800">{error}</AlertDescription>
              </Alert>
            )}

            {/* CAD Drawings */}
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">📁 CAD Drawings (Required)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="location-plan">Site Location Plan (1:2500) *</Label>
                  <Input
                    id="location-plan"
                    type="file"
                    accept=".dwg,.dxf"
                    onChange={handleFileChange('location_plan')}
                    disabled={loading}
                  />
                  {uploadedFiles.location_plan && (
                    <div className="flex items-center justify-between text-sm text-green-600 bg-green-50 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="truncate">{uploadedFiles.location_plan.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile('location_plan')}
                        disabled={loading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="block-plan">Block Plan (1:500) ⚠️ PA Required *</Label>
                  <Input
                    id="block-plan"
                    type="file"
                    accept=".dwg,.dxf"
                    onChange={handleFileChange('block_plan')}
                    disabled={loading}
                  />
                  {uploadedFiles.block_plan && (
                    <div className="flex items-center justify-between text-sm text-green-600 bg-green-50 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="truncate">{uploadedFiles.block_plan.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile('block_plan')}
                        disabled={loading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="topographic">Topographic Survey (1:50) *</Label>
                  <Input
                    id="topographic"
                    type="file"
                    accept=".dwg,.dxf"
                    onChange={handleFileChange('topographic')}
                    disabled={loading}
                  />
                  {uploadedFiles.topographic && (
                    <div className="flex items-center justify-between text-sm text-green-600 bg-green-50 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="truncate">{uploadedFiles.topographic.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile('topographic')}
                        disabled={loading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tree-constraints">Tree Constraints Plan</Label>
                  <Input
                    id="tree-constraints"
                    type="file"
                    accept=".dwg,.dxf"
                    onChange={handleFileChange('tree_constraints')}
                    disabled={loading}
                  />
                  {uploadedFiles.tree_constraints && (
                    <div className="flex items-center justify-between text-sm text-green-600 bg-green-50 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="truncate">{uploadedFiles.tree_constraints.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile('tree_constraints')}
                        disabled={loading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Documentation */}
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">📄 Documentation (Required)</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="survey-report">Survey Report PDF *</Label>
                  <Input
                    id="survey-report"
                    type="file"
                    accept=".pdf"
                    onChange={handleFileChange('survey_report')}
                    disabled={loading}
                  />
                  {uploadedFiles.survey_report && (
                    <div className="flex items-center justify-between text-sm text-green-600 bg-green-50 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="truncate">{uploadedFiles.survey_report.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile('survey_report')}
                        disabled={loading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="coordinates">Coordinates Data (Excel/CSV)</Label>
                  <Input
                    id="coordinates"
                    type="file"
                    accept=".xlsx,.csv"
                    onChange={handleFileChange('coordinates')}
                    disabled={loading}
                  />
                  {uploadedFiles.coordinates && (
                    <div className="flex items-center justify-between text-sm text-green-600 bg-green-50 p-2 rounded">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4" />
                        <span className="truncate">{uploadedFiles.coordinates.name}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile('coordinates')}
                        disabled={loading}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Photographs */}
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">📷 Photographs (Minimum 3 required)</h4>
              <div className="space-y-2">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="photo-tag">Photo View/Direction</Label>
                    <Select value={photoTag} onValueChange={setPhotoTag}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select photo view" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="north" disabled={usedDirectionalTags.includes('north')}>North View</SelectItem>
                        <SelectItem value="south" disabled={usedDirectionalTags.includes('south')}>South View</SelectItem>
                        <SelectItem value="east" disabled={usedDirectionalTags.includes('east')}>East View</SelectItem>
                        <SelectItem value="west" disabled={usedDirectionalTags.includes('west')}>West View</SelectItem>
                        <SelectItem value="general">General View</SelectItem>
                        <SelectItem value="close-up">Close-up Detail</SelectItem>
                        <SelectItem value="obstruction">Visibility Obstruction</SelectItem>
                        <SelectItem value="accessibility">Accessibility Feature</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="photos">Upload Photos</Label>
                    <Input
                      id="photos"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoChange}
                      disabled={loading}
                    />
                  </div>
                </div>
                <p className="text-sm text-gray-600">
                  {photos.length} photos uploaded (minimum 3 required)
                </p>
                {photos.length > 0 && (
                  <div className="grid grid-cols-4 gap-2 mt-2">
                    {photos.map((photo, index) => (
                      <div key={index} className="relative group">
                        <img
                          src={URL.createObjectURL(photo.file)}
                          alt={`Photo ${index + 1} - ${photo.tag}`}
                          className="w-full h-20 object-cover rounded border"
                        />
                        <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-1 rounded-b">
                          {photo.tag}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white"
                          onClick={() => removePhoto(index)}
                          disabled={loading}
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Survey Notes (Optional)</Label>
              <Textarea
                id="notes"
                placeholder="Add any notes from the surveyor about the site conditions, measurements, or recommendations..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                className="resize-none"
                disabled={loading}
              />
            </div>

            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800 font-medium">What happens next?</p>
              <p className="text-xs text-blue-600 mt-1">
                Once uploaded, the survey will be submitted to Faces for positioning and shelter design.
              </p>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? "Uploading..." : "Upload & Submit to Faces"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
