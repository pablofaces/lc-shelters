import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { FileText, Download, CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { supabase } from '@/integrations/supabase/client'
import type { PositioningPackageWithDetails } from '@/domain/entities/positioning'

interface PositioningPackageViewerProps {
  positioningPackage: PositioningPackageWithDetails
  onApprove?: () => void
  onReject?: () => void
}

export function PositioningPackageViewer({ 
  positioningPackage, 
  onApprove, 
  onReject 
}: PositioningPackageViewerProps) {
  const { toast } = useToast()
  const [feedback, setFeedback] = useState('')
  const [processing, setProcessing] = useState(false)

  const handleApprove = async () => {
    setProcessing(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase.rpc('approve_positioning_package', {
        p_package_id: positioningPackage.id,
        p_user_id: user.id,
        p_feedback: feedback || null
      })

      if (error) throw error

      toast({
        title: 'Positioning Approved',
        description: 'Positioning package has been approved. You can now engage an architect.'
      })

      onApprove?.()
    } catch (error: any) {
      console.error('Error approving positioning:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to approve positioning package',
        variant: 'destructive'
      })
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!feedback.trim()) {
      toast({
        title: 'Rejection reason required',
        description: 'Please provide a reason for rejecting the positioning package',
        variant: 'destructive'
      })
      return
    }

    setProcessing(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase.rpc('reject_positioning_package', {
        p_package_id: positioningPackage.id,
        p_user_id: user.id,
        p_rejection_reason: feedback
      })

      if (error) throw error

      toast({
        title: 'Positioning Rejected',
        description: 'Positioning package has been rejected and sent back to Faces for revision.'
      })

      onReject?.()
    } catch (error: any) {
      console.error('Error rejecting positioning:', error)
      toast({
        title: 'Error',
        description: error.message || 'Failed to reject positioning package',
        variant: 'destructive'
      })
    } finally {
      setProcessing(false)
    }
  }

  const downloadFile = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('documents')
        .download(filePath)

      if (error) throw error

      // Create download link
      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error: any) {
      toast({
        title: 'Download failed',
        description: error.message,
        variant: 'destructive'
      })
    }
  }

  const getStatusBadge = () => {
    switch (positioningPackage.status) {
      case 'approved':
        return <Badge className="bg-green-600"><CheckCircle2 className="h-3 w-3 mr-1" />Approved</Badge>
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="h-3 w-3 mr-1" />Rejected</Badge>
      case 'sent_to_council':
        return <Badge variant="outline"><AlertCircle className="h-3 w-3 mr-1" />Awaiting Review</Badge>
      default:
        return <Badge variant="secondary">{positioningPackage.status}</Badge>
    }
  }

  const cadFiles = positioningPackage.files.filter(f => f.category === 'cad')
  const pdfFiles = positioningPackage.files.filter(f => f.category === 'pdf')
  const docFiles = positioningPackage.files.filter(f => f.category === 'documentation')

  const isPending = positioningPackage.status === 'sent_to_council'

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Positioning Package Review</CardTitle>
            <CardDescription>
              Review the positioning drawings from Faces NGO
            </CardDescription>
          </div>
          {getStatusBadge()}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Package Info */}
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-muted-foreground">Version</p>
            <p className="font-medium">v{positioningPackage.package_version}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Total Size</p>
            <p className="font-medium">
              {(positioningPackage.total_file_size_bytes / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        </div>

        {/* CAD Files */}
        {cadFiles.length > 0 && (
          <div className="space-y-2">
            <Label>CAD Drawings</Label>
            <div className="space-y-2">
              {cadFiles.map(file => (
                <FileItem
                  key={file.id}
                  file={file}
                  onDownload={() => downloadFile(file.file_path, file.file_name)}
                />
              ))}
            </div>
          </div>
        )}

        {/* PDF Files */}
        {pdfFiles.length > 0 && (
          <div className="space-y-2">
            <Label>PDF Drawings</Label>
            <div className="space-y-2">
              {pdfFiles.map(file => (
                <FileItem
                  key={file.id}
                  file={file}
                  onDownload={() => downloadFile(file.file_path, file.file_name)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Documentation */}
        {docFiles.length > 0 && (
          <div className="space-y-2">
            <Label>Supporting Documentation</Label>
            <div className="space-y-2">
              {docFiles.map(file => (
                <FileItem
                  key={file.id}
                  file={file}
                  onDownload={() => downloadFile(file.file_path, file.file_name)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Previous Feedback */}
        {positioningPackage.council_feedback && (
          <div className="space-y-2">
            <Label>Previous Feedback</Label>
            <div className="p-3 bg-muted rounded-md">
              <p className="text-sm">{positioningPackage.council_feedback}</p>
            </div>
          </div>
        )}

        {/* Review Form (only if pending) */}
        {isPending && (
          <>
            <div className="space-y-2">
              <Label>Feedback / Comments</Label>
              <Textarea
                placeholder="Provide feedback on the positioning package (optional for approval, required for rejection)"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={4}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={processing}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Reject & Request Changes
              </Button>
              <Button
                onClick={handleApprove}
                disabled={processing}
                className="bg-green-600 hover:bg-green-700"
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Approve Positioning
              </Button>
            </div>
          </>
        )}

        {/* Approval Info */}
        {positioningPackage.status === 'approved' && positioningPackage.council_approved_at && (
          <div className="p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm text-green-800">
              ✓ Approved on {new Date(positioningPackage.council_approved_at).toLocaleDateString()}
              {positioningPackage.council_approved_by_user && 
                ` by ${positioningPackage.council_approved_by_user.email}`
              }
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function FileItem({ 
  file, 
  onDownload 
}: { 
  file: { file_name: string; file_size_bytes: number; mime_type: string }
  onDownload: () => void 
}) {
  return (
    <div className="flex items-center justify-between p-3 border rounded-md hover:bg-muted/50">
      <div className="flex items-center gap-3">
        <FileText className="h-5 w-5 text-muted-foreground" />
        <div>
          <p className="text-sm font-medium">{file.file_name}</p>
          <p className="text-xs text-muted-foreground">
            {(file.file_size_bytes / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>
      </div>
      <Button variant="ghost" size="sm" onClick={onDownload}>
        <Download className="h-4 w-4" />
      </Button>
    </div>
  )
}
