import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import { Upload, FileText, Download, Clock, AlertCircle, CheckCircle2, Building2 } from 'lucide-react'
import type { ArchitectInvitationValidationResult } from '@/domain/entities/architect'

interface UploadedFile {
  id: string
  file: File
  category: string
  uploaded: boolean
}

export default function ArchitectPortal() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const [loading, setLoading] = useState(true)
  const [invitation, setInvitation] = useState<ArchitectInvitationValidationResult | null>(null)
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (token) {
      validateInvitation()
    }
  }, [token])

  const validateInvitation = async () => {
    try {
      const { data, error } = await supabase.rpc('validate_architect_invitation', {
        p_token: token
      })

      if (error) throw error

      if (!data || data.length === 0) {
        toast({
          title: 'Invalid Link',
          description: 'This invitation link is not valid',
          variant: 'destructive'
        })
        return
      }

      const invitationData = data[0]
      setInvitation(invitationData)

      // Mark as accessed
      await supabase.rpc('mark_architect_invitation_accessed', {
        p_token: token
      })
    } catch (error: any) {
      console.error('Error validating invitation:', error)
      toast({
        title: 'Error',
        description: 'Failed to validate invitation',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (category: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || [])
    const newFiles: UploadedFile[] = selectedFiles.map(file => ({
      id: Math.random().toString(36),
      file,
      category,
      uploaded: false
    }))
    setFiles(prev => [...prev, ...newFiles])
  }

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const handleSubmit = async () => {
    if (files.length === 0) {
      toast({
        title: 'No files uploaded',
        description: 'Please upload at least the PA application form and site plans',
        variant: 'destructive'
      })
      return
    }

    setSubmitting(true)
    try {
      // Upload files to storage
      const uploadPromises = files.map(async (fileItem) => {
        const filePath = `architect/${invitation?.project_id}/${Date.now()}_${fileItem.file.name}`
        
        const { error } = await supabase.storage
          .from('documents')
          .upload(filePath, fileItem.file)

        if (error) throw error

        return {
          file_name: fileItem.file.name,
          file_path: filePath,
          category: fileItem.category
        }
      })

      await Promise.all(uploadPromises)

      // Submit draft
      const { error: submitError } = await supabase.rpc('submit_architect_draft', {
        p_invitation_id: invitation?.invitation_id,
        p_notes: notes || null
      })

      if (submitError) throw submitError

      toast({
        title: 'Draft Submitted',
        description: 'Your PA application draft has been submitted for review by the Council and Faces NGO.'
      })

      // Navigate to success page
      navigate(`/architect/${token}/success`)
    } catch (error: any) {
      console.error('Error submitting draft:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to submit draft',
        variant: 'destructive'
      })
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Validating invitation...</p>
        </div>
      </div>
    )
  }

  if (!invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive">Invalid Invitation</CardTitle>
            <CardDescription>This invitation link is not valid or has expired.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const isExpired = invitation.is_expired
  const daysRemaining = Math.ceil((new Date(invitation.expires_at).getTime() - Date.now()) / (1000 * 60 * 60 * 24))

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <Card>
          <CardHeader>
            <div className="flex items-start justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-6 w-6" />
                  PA Malta Application Portal
                </CardTitle>
                <CardDescription className="mt-2">
                  Project: {invitation.project_details.bus_stop_id} | {invitation.project_details.tenant_name}
                </CardDescription>
              </div>
              {!isExpired && (
                <Badge variant={daysRemaining <= 7 ? 'destructive' : 'default'}>
                  <Clock className="h-3 w-3 mr-1" />
                  {daysRemaining} days remaining
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Architect</p>
                <p className="font-medium">{invitation.architect_name}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Email</p>
                <p className="font-medium">{invitation.architect_email}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Expired Warning */}
        {isExpired && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              This invitation has expired. Please contact the council for a new invitation.
            </AlertDescription>
          </Alert>
        )}

        {/* Info Package Download */}
        {!isExpired && (
          <Card>
            <CardHeader>
              <CardTitle>Step 1: Download Information Package</CardTitle>
              <CardDescription>
                Download the positioning drawings and documentation from Faces NGO
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">
                <Download className="h-4 w-4 mr-2" />
                Download Faces Positioning Package
              </Button>
              <p className="text-xs text-muted-foreground mt-2">
                Package includes: Shelter positioning, foundation plans, services layout
              </p>
            </CardContent>
          </Card>
        )}

        {/* Upload Draft */}
        {!isExpired && (
          <Card>
            <CardHeader>
              <CardTitle>Step 2: Upload PA Application Draft</CardTitle>
              <CardDescription>
                Upload your draft PA application for review by the Council and Faces NGO
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* PA Application Form */}
              <FileUploadSection
                title="PA Application Form (Required)"
                category="pa_application"
                accept=".pdf"
                files={files.filter(f => f.category === 'pa_application')}
                onFileSelect={handleFileSelect('pa_application')}
                onRemove={removeFile}
              />

              {/* Site Plans */}
              <FileUploadSection
                title="Site Plans (Required)"
                category="site_plans"
                accept=".pdf,.dwg,.dxf"
                files={files.filter(f => f.category === 'site_plans')}
                onFileSelect={handleFileSelect('site_plans')}
                onRemove={removeFile}
              />

              {/* Floor Plans */}
              <FileUploadSection
                title="Floor Plans"
                category="floor_plans"
                accept=".pdf,.dwg,.dxf"
                files={files.filter(f => f.category === 'floor_plans')}
                onFileSelect={handleFileSelect('floor_plans')}
                onRemove={removeFile}
              />

              {/* Elevations */}
              <FileUploadSection
                title="Elevations"
                category="elevations"
                accept=".pdf,.dwg,.dxf"
                files={files.filter(f => f.category === 'elevations')}
                onFileSelect={handleFileSelect('elevations')}
                onRemove={removeFile}
              />

              {/* Sections */}
              <FileUploadSection
                title="Sections"
                category="sections"
                accept=".pdf,.dwg,.dxf"
                files={files.filter(f => f.category === 'sections')}
                onFileSelect={handleFileSelect('sections')}
                onRemove={removeFile}
              />

              {/* Supporting Documents */}
              <FileUploadSection
                title="Supporting Documents"
                category="supporting_docs"
                accept=".pdf,.doc,.docx"
                files={files.filter(f => f.category === 'supporting_docs')}
                onFileSelect={handleFileSelect('supporting_docs')}
                onRemove={removeFile}
              />

              {/* Notes */}
              <div className="space-y-2">
                <Label>Notes / Comments (Optional)</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes or comments about your submission..."
                  rows={4}
                />
              </div>

              {/* Submit Button */}
              <div className="pt-4">
                <Alert className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Your draft will be reviewed by both the Council and Faces NGO. 
                    Both must approve before the application can be submitted to PA Malta.
                  </AlertDescription>
                </Alert>
                
                <Button 
                  onClick={handleSubmit} 
                  disabled={submitting || files.length === 0}
                  className="w-full"
                  size="lg"
                >
                  {submitting ? 'Submitting...' : 'Submit Draft for Review'}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

function FileUploadSection({
  title,
  category,
  accept,
  files,
  onFileSelect,
  onRemove
}: {
  title: string
  category: string
  accept: string
  files: UploadedFile[]
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onRemove: (id: string) => void
}) {
  return (
    <div className="space-y-2">
      <Label>{title}</Label>
      <div className="border-2 border-dashed rounded-lg p-4">
        <input
          type="file"
          accept={accept}
          multiple
          onChange={onFileSelect}
          className="hidden"
          id={`upload-${category}`}
        />
        <label htmlFor={`upload-${category}`} className="cursor-pointer">
          <div className="flex flex-col items-center gap-2">
            <Upload className="h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Click to upload {title.toLowerCase()}
            </p>
          </div>
        </label>
      </div>
      {files.length > 0 && (
        <div className="space-y-2 mt-2">
          {files.map(file => (
            <div key={file.id} className="flex items-center justify-between p-2 border rounded">
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{file.file.name}</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onRemove(file.id)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
