import * as React from "react"
import { useState, useEffect } from "react"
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
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent } from "@/components/ui/card"
import { Mail, AlertCircle, CheckCircle2, ExternalLink, MapPin, Navigation, Camera, FileText } from "lucide-react"
import { useBusStop } from "@/hooks/useBusStops"
import { useProjectDocuments } from "@/hooks/useDocuments"
import { supabase } from "@/integrations/supabase/client"

interface SurveyorInviteDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
  busStopId: string
  siteAddress: string
  preliminaryPhotoId?: string
  onInvite: (surveyorEmail: string, additionalNotes: string) => Promise<void>
  loading?: boolean
}

export function SurveyorInviteDialog({
  open,
  onOpenChange,
  projectId,
  busStopId,
  siteAddress,
  preliminaryPhotoId,
  onInvite,
  loading = false,
}: SurveyorInviteDialogProps) {
  const [surveyorEmail, setSurveyorEmail] = useState('')
  const [additionalNotes, setAdditionalNotes] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)

  // Fetch bus stop details
  const { data: busStop, isLoading: busStopLoading } = useBusStop(busStopId)

  // Fetch project documents to get site photos
  const { data: documents } = useProjectDocuments(projectId)

  // Get the preliminary photo using the reference, or fall back to oldest photo
  const sitePhoto = React.useMemo(() => {
    if (!documents) return null;
    
    const photos = documents.filter(doc => doc.category === 'photos');
    
    if (preliminaryPhotoId) {
      // Use the preliminary photo reference
      return photos.find(p => p.id === preliminaryPhotoId);
    }
    
    // Fallback: use the oldest photo
    return photos.sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    )[0];
  }, [documents, preliminaryPhotoId]);

  // Fetch signed URL for the photo
  useEffect(() => {
    const fetchPhotoUrl = async () => {
      if (!sitePhoto) {
        setPhotoUrl(null);
        return;
      }

      try {
        const { data } = await supabase.storage
          .from('project-documents')
          .createSignedUrl(sitePhoto.file_path, 3600); // 1 hour expiry

        if (data?.signedUrl) {
          setPhotoUrl(data.signedUrl);
        } else {
          // Fallback to public URL
          setPhotoUrl(`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/project-documents/${sitePhoto.file_path}`);
        }
      } catch (error) {
        console.error('Error fetching photo URL:', error);
        // Fallback to public URL
        setPhotoUrl(`${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/project-documents/${sitePhoto.file_path}`);
      }
    };

    fetchPhotoUrl();
  }, [sitePhoto]);

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  const handleSubmit = async () => {
    if (!surveyorEmail.trim()) {
      setError('Surveyor email is required')
      return
    }

    if (!validateEmail(surveyorEmail)) {
      setError('Please enter a valid email address')
      return
    }

    try {
      await onInvite(surveyorEmail, additionalNotes)
      onOpenChange(false)
      setSurveyorEmail('')
      setAdditionalNotes('')
      setError(null)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Failed to send invitation')
    }
  }

  const handleClose = () => {
    setSurveyorEmail('')
    setAdditionalNotes('')
    setError(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-blue-500" />
            Request Site Survey from Surveyor
          </DialogTitle>
          <DialogDescription>
            Send a survey request to a third-party surveyor with all site information and technical requirements.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {error && (
            <Alert className="border-red-200 bg-red-50">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">{error}</AlertDescription>
            </Alert>
          )}

          {/* Site Information */}
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-4">
                <MapPin className="h-5 w-5 text-blue-600" />
                <h4 className="font-semibold text-blue-900">Site Information</h4>
              </div>

              {busStopLoading ? (
                <div className="text-center py-4">
                  <p className="text-sm text-blue-600">Loading site details...</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Site Photo */}
                  {sitePhoto && photoUrl && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Camera className="h-4 w-4 text-blue-600" />
                        <span className="text-sm font-medium text-blue-900">Site Photo</span>
                        {preliminaryPhotoId && sitePhoto.id === preliminaryPhotoId && (
                          <span className="text-xs text-blue-600 font-medium">(Preliminary Photo)</span>
                        )}
                      </div>
                      <div className="bg-white border border-blue-200 rounded-lg p-3">
                        <div className="flex items-start gap-3">
                          {/* Photo Thumbnail */}
                          <div className="flex-shrink-0">
                            <img
                              src={photoUrl}
                              alt="Site location"
                              className="w-20 h-20 object-cover rounded border"
                              onError={(e) => {
                                console.error('Failed to load photo');
                                e.currentTarget.style.display = 'none'
                              }}
                            />
                          </div>
                          
                          {/* Photo Details */}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {sitePhoto.file_name}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-gray-600">
                              <span>{(sitePhoto.file_size_bytes / 1024).toFixed(1)} KB</span>
                              <span>•</span>
                              <span>Uploaded {new Date(sitePhoto.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                          
                          {/* View Button */}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => window.open(photoUrl, '_blank')}
                            className="flex-shrink-0"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Site Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <div>
                          <p className="text-xs text-blue-700 uppercase tracking-wide">TM Reference</p>
                          <p className="font-mono text-sm font-medium text-blue-900">
                            {busStop?.tm_ref || busStopId}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-blue-600" />
                        <div>
                          <p className="text-xs text-blue-700 uppercase tracking-wide">Location</p>
                          <p className="text-sm font-medium text-blue-900">
                            {busStop?.street_name || 'Street name not available'}
                          </p>
                          <p className="text-xs text-blue-800">
                            {busStop?.locality || 'Locality not available'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <Navigation className="h-4 w-4 text-blue-600" />
                        <div>
                          <p className="text-xs text-blue-700 uppercase tracking-wide">Coordinates</p>
                          <p className="font-mono text-sm font-medium text-blue-900">
                            {busStop ? `${busStop.lat.toFixed(6)}, ${busStop.lng.toFixed(6)}` : 'Coordinates not available'}
                          </p>
                          <p className="text-xs text-blue-800">
                            WGS84 / UTM Zone 33N
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="h-4 w-4 rounded bg-blue-100 flex items-center justify-center">
                          <span className="text-xs font-bold text-blue-600">ID</span>
                        </div>
                        <div>
                          <p className="text-xs text-blue-700 uppercase tracking-wide">Bus Stop ID</p>
                          <p className="font-mono text-sm font-medium text-blue-900">
                            {busStopId}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Surveyor Email */}
          <div className="space-y-2">
            <Label htmlFor="surveyor-email">Surveyor Email Address *</Label>
            <Input
              id="surveyor-email"
              type="email"
              placeholder="surveyor@company.com"
              value={surveyorEmail}
              onChange={(e) => setSurveyorEmail(e.target.value)}
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              The surveyor will receive an email with a secure link to access site information and requirements.
            </p>
          </div>

          {/* Additional Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Add any specific instructions or site access information for the surveyor..."
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              rows={3}
              className="resize-none"
              disabled={loading}
            />
          </div>

          {/* Survey Requirements Summary */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-start gap-2 mb-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-gray-900">Survey Requirements Summary</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Full technical specification will be provided via secure link
                  </p>
                </div>
              </div>

              <div className="space-y-4 ml-7">
                <div>
                  <h5 className="font-medium text-sm text-gray-900 mb-2">📁 CAD/GIS Files Required (DXF/GeoJSON/Shapefile):</h5>
                  <ul className="text-xs text-gray-700 space-y-1">
                    <li>• Site Location Plan (1:2500)</li>
                    <li>• <strong>Block Plan (1:500)</strong> - PA Malta requirement</li>
                    <li>• Topographic Survey (1:50)</li>
                    <li>• Tree Constraints Plan (BS 5837:2012)</li>
                    <li>• Utilities Plan</li>
                    <li>• <strong>Format:</strong> DXF (AutoCAD 2018+), GeoJSON, or Shapefile</li>
                    <li>• <strong>Units:</strong> Metric (meters), WGS84 or Malta Grid</li>
                  </ul>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded p-3">
                  <h5 className="font-medium text-sm text-blue-900 mb-2">🔧 Required CAD Layers (ISO 13567):</h5>
                  <div className="text-xs text-blue-800 space-y-2">
                    <div>
                      <strong>PAVEMENT</strong> or <strong>SV-PAVEMENT-EXIST</strong>
                      <p className="ml-3 text-blue-700">Attributes: WIDTH (m), SURFACE_TYPE, CONDITION</p>
                    </div>
                    <div>
                      <strong>ROAD</strong> or <strong>SV-ROAD-EXIST</strong>
                      <p className="ml-3 text-blue-700">Attributes: WIDTH (m), SURFACE_TYPE, ROAD_CLASS</p>
                    </div>
                    <div>
                      <strong>KERB</strong> or <strong>SV-KERB-EXIST</strong>
                      <p className="ml-3 text-blue-700">Attributes: HEIGHT (mm), TYPE, MATERIAL</p>
                    </div>
                    <div>
                      <strong>TREE</strong> or <strong>SV-TREE-EXIST</strong>
                      <p className="ml-3 text-blue-700">Attributes: SPECIES, DBH (cm), HEIGHT (m), RPA (m), CATEGORY (A/B/C/U)</p>
                    </div>
                    <div>
                      <strong>UTILITY</strong> or <strong>SV-UTILITY-EXIST</strong> (optional)
                      <p className="ml-3 text-blue-700">Attributes: TYPE, DEPTH, OWNER</p>
                    </div>
                    <p className="text-blue-900 mt-2 font-medium">
                      ⚡ Platform will auto-extract measurements from these layers
                    </p>
                  </div>
                </div>

                <div>
                  <h5 className="font-medium text-sm text-gray-900 mb-2">📄 Documentation Required:</h5>
                  <ul className="text-xs text-gray-700 space-y-1">
                    <li>• PDF Survey Report with measurements table</li>
                    <li>• Tree Survey Schedule (BS 5837:2012)</li>
                    <li>• <strong>Minimum 3 site photographs</strong> (JPEG with EXIF) - <strong>labeled with orientation</strong> (North, South, East, West views)</li>
                    <li>• Excel/CSV coordinate data (optional)</li>
                  </ul>
                </div>

                <div>
                  <h5 className="font-medium text-sm text-gray-900 mb-2">📏 Survey Scope:</h5>
                  <ul className="text-xs text-gray-700 space-y-1">
                    <li>• 10m radius detailed survey</li>
                    <li>• 20m radius for block plan</li>
                    <li>• All street furniture & utilities</li>
                    <li>• Trees (DBH, RPA, BS 5837:2012)</li>
                    <li>• Road markings & highway features</li>
                    <li>• Drainage & accessibility</li>
                    <li>• Topographic levels (1m grid)</li>
                  </ul>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded p-2">
                  <p className="text-xs text-amber-900">
                    <strong>⏰ Delivery:</strong> 30 calendar days from invitation
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* What Happens Next */}
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-start gap-2">
              <ExternalLink className="h-4 w-4 text-green-600 mt-0.5" />
              <div>
                <p className="text-sm text-green-900 font-medium">What happens next?</p>
                <ul className="text-xs text-green-800 mt-2 space-y-1">
                  <li>1. Surveyor receives email with secure access link</li>
                  <li>2. Surveyor views site information and requirements</li>
                  <li>3. Surveyor conducts site survey</li>
                  <li>4. Surveyor uploads CAD and PDF files via the link</li>
                  <li>5. You'll be notified when survey is completed</li>
                  <li>6. Survey automatically submitted to Faces for positioning</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!surveyorEmail.trim() || loading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {loading ? "Sending..." : "Send Survey Request"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
