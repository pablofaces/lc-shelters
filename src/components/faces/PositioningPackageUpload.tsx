import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Upload, FileText, X, CheckCircle2, AlertCircle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { Progress } from '@/components/ui/progress'

interface PositioningPackageUploadProps {
  projectId: string
  onSuccess?: () => void
}

interface UploadedFile {
  id: string
  file: File
  category: 'cad' | 'pdf' | 'documentation'
  uploadProgress: number
  uploaded: boolean
}

export function PositioningPackageUpload({ projectId, onSuccess }: PositioningPackageUploadProps) {
  const { toast } = useToast()
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleFileSelect = (category: 'cad' | 'pdf' | 'documentation') => (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    const newFiles: UploadedFile[] = selectedFiles.map(file => ({
      id: Math.random().toString(36),
      file,
      category,
      uploadProgress: 0,
      uploaded: false
    }))
    setFiles(prev => [...prev, ...newFiles])
  }

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const uploadFiles = async () => {
    setUploading(true)
    try {
      const uploadPromises = files.map(async (fileItem) => {
        const filePath = `positioning/${projectId}/${Date.now()}_${fileItem.file.name}`
        
        const { error } = await supabase.storage
          .from('documents')
          .upload(filePath, fileItem.file)

        if (error) throw error

        // Update progress
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, uploadProgress: 100, uploaded: true } : f
        ))

        return {
          file_name: fileItem.file.name,
          file_path: filePath,
          file_size_bytes: fileItem.file.size,
          mime_type: fileItem.file.type,
          category: fileItem.category
        }
      })

      const uploadedFiles = await Promise.all(uploadPromises)
      return uploadedFiles
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async () => {
    if (files.length === 0) {
      toast({
        title: 'No files selected',
        description: 'Please upload at least one positioning drawing',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    try {
      // 1. Upload files to storage
      const uploadedFiles = await uploadFiles()

      // 2. Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // 3. Generate positioning package
      const { data: packageId, error: generateError } = await supabase.rpc(
        'generate_positioning_package',
        {
          p_project_id: projectId,
          p_user_id: user.id
        }
      )

      if (generateError) throw generateError

      // 4. Update package with files
      const { error: updateError } = await supabase
        .from('positioning_packages')
        .update({
          files: uploadedFiles,
          total_file_size_bytes: uploadedFiles.reduce((sum, f) => sum + f.file_size_bytes, 0),
          status: 'ready'
        })
        .eq('id', packageId)

      if (updateError) throw updateError

      // 5. Submit for council review
      const { error: submitError } = await supabase.rpc(
        'submit_positioning_package',
        {
          p_package_id: packageId,
          p_user_id: user.id
        }
      )

      if (submitError) throw submitError

      toast({
        title: 'Success',
        description: 'Positioning package sent to council for review'
      })

      onSuccess?.()
    } catch (error: any) {
      console.error('Error submitting positioning package:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit positioning package',
        variant: 'destructive'
      })
    } finally {
      setSubmitting(false)
    }
  }

  const cadFiles = files.filter(f => f.category === 'cad')
  const pdfFiles = files.filter(f => f.category === 'pdf')
  const docFiles = files.filter(f => f.category === 'documentation')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload Positioning Package</CardTitle>
        <CardDescription>
          Upload positioning drawings showing shelter position, foundations, and services containment
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* CAD Drawings */}
        <div className="space-y-2">
          <Label>CAD Drawings (Required)</Label>
          <div className="border-2 border-dashed rounded-lg p-4">
            <input
              type="file"
              accept=".dwg,.dxf"
              multiple
              onChange={handleFileSelect('cad')}
              className="hidden"
              id="cad-upload"
            />
            <label htmlFor="cad-upload" className="cursor-pointer">
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Click to upload CAD files (.dwg, .dxf)
                </p>
              </div>
            </label>
          </div>
          {cadFiles.length > 0 && (
            <div className="space-y-2 mt-2">
              {cadFiles.map(file => (
                <FileItem key={file.id} file={file} onRemove={removeFile} />
              ))}
            </div>
          )}
        </div>

        {/* PDF Drawings */}
        <div className="space-y-2">
          <Label>PDF Drawings (Required)</Label>
          <div className="border-2 border-dashed rounded-lg p-4">
            <input
              type="file"
              accept=".pdf"
              multiple
              onChange={handleFileSelect('pdf')}
              className="hidden"
              id="pdf-upload"
            />
            <label htmlFor="pdf-upload" className="cursor-pointer">
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Click to upload PDF drawings
                </p>
              </div>
            </label>
          </div>
          {pdfFiles.length > 0 && (
            <div className="space-y-2 mt-2">
              {pdfFiles.map(file => (
                <FileItem key={file.id} file={file} onRemove={removeFile} />
              ))}
            </div>
          )}
        </div>

        {/* Documentation */}
        <div className="space-y-2">
          <Label>Supporting Documentation (Optional)</Label>
          <div className="border-2 border-dashed rounded-lg p-4">
            <input
              type="file"
              accept=".pdf,.doc,.docx"
              multiple
              onChange={handleFileSelect('documentation')}
              className="hidden"
              id="doc-upload"
            />
            <label htmlFor="doc-upload" className="cursor-pointer">
              <div className="flex flex-col items-center gap-2">
                <Upload className="h-8 w-8 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  Click to upload documentation
                </p>
              </div>
            </label>
          </div>
          {docFiles.length > 0 && (
            <div className="space-y-2 mt-2">
              {docFiles.map(file => (
                <FileItem key={file.id} file={file} onRemove={removeFile} />
              ))}
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-2">
          <Button
            onClick={handleSubmit}
            disabled={files.length === 0 || uploading || submitting}
          >
            {submitting ? 'Submitting...' : 'Send to Council for Review'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function FileItem({ file, onRemove }: { file: UploadedFile; onRemove: (id: string) => void }) {
  return (
    <div className="flex items-center justify-between p-2 border rounded">
      <div className="flex items-center gap-2 flex-1">
        <FileText className="h-4 w-4 text-muted-foreground" />
        <div className="flex-1 min-w-0">
          <p className="text-sm truncate">{file.file.name}</p>
          <p className="text-xs text-muted-foreground">
            {(file.file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>
        {file.uploaded ? (
          <CheckCircle2 className="h-4 w-4 text-green-600" />
        ) : file.uploadProgress > 0 ? (
          <Progress value={file.uploadProgress} className="w-20" />
        ) : null}
      </div>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onRemove(file.id)}
        disabled={file.uploadProgress > 0 && !file.uploaded}
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  )
}
