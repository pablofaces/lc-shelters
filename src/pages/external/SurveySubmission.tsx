import * as React from "react"
import { useState, useEffect } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  MapPin,
  Calendar,
  User,
  Clock,
  ExternalLink,
  TreeDeciduous,
  Ruler,
  Droplets,
  Building2,
  Eye,
  Accessibility,
  Map as MapIcon,
  Info
} from "lucide-react"
import { supabase } from "@/integrations/supabase/client"
import { InvitationValidationResult, TreeSurveyData, SurveyFile, SurveyPhoto } from "@/domain/entities/surveyor"
import { GISSurveyUpload } from "@/components/project/GISSurveyUpload"

// Component props
interface SurveySubmissionProps {
  manualMode?: boolean
}

// Survey form data interface
interface SurveyFormData {
  survey_date: string
  
  // Measurements
  pavement_width_total: string
  pavement_width_effective: string
  pavement_width_minimum: string
  carriageway_width: string
  kerb_height: string
  cross_fall_percentage: string
  longitudinal_fall_percentage: string
  
  // Clearances
  distance_to_nearest_boundary: string
  distance_to_nearest_tree: string
  distance_to_nearest_furniture: string
  distance_to_electrical_supply: string
  
  // Trees
  trees_within_5m: string
  trees_rpa_conflict: boolean
  tree_data: TreeSurveyData[]
  
  // Utilities
  utilities_in_foundation_zone: boolean
  nearest_manhole_distance: string
  nearest_gully_distance: string
  utility_notes: string
  
  // Drainage
  drainage_adequate: boolean
  ponding_observed: boolean
  drainage_notes: string
  
  // Heritage
  in_uca: boolean
  in_aca: boolean
  near_scheduled_property: boolean
  heritage_notes: string
  
  // Visibility
  sightline_30m_clear: boolean
  sightline_50m_clear: boolean
  sightline_100m_clear: boolean
  visibility_obstructions: string
  
  // Accessibility
  dropped_kerb_present: boolean
  tactile_paving_present: boolean
  min_headroom_clearance: string
  accessibility_notes: string
  
  // General
  surface_material: string
  surface_condition: string
  surveyor_observations: string
  survey_limitations: string
}

export default function SurveySubmission({ manualMode = false }: SurveySubmissionProps = {}) {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()

  const [validation, setValidation] = useState<InvitationValidationResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [surveyForm, setSurveyForm] = useState<SurveyFormData>({
    survey_date: new Date().toISOString().split('T')[0],
    pavement_width_total: '',
    pavement_width_effective: '',
    pavement_width_minimum: '',
    carriageway_width: '',
    kerb_height: '',
    cross_fall_percentage: '',
    longitudinal_fall_percentage: '',
    distance_to_nearest_boundary: '',
    distance_to_nearest_tree: '',
    distance_to_nearest_furniture: '',
    distance_to_electrical_supply: '',
    trees_within_5m: '',
    trees_rpa_conflict: false,
    tree_data: [],
    utilities_in_foundation_zone: false,
    nearest_manhole_distance: '',
    nearest_gully_distance: '',
    utility_notes: '',
    drainage_adequate: false,
    ponding_observed: false,
    drainage_notes: '',
    in_uca: false,
    in_aca: false,
    near_scheduled_property: false,
    heritage_notes: '',
    sightline_30m_clear: false,
    sightline_50m_clear: false,
    sightline_100m_clear: false,
    visibility_obstructions: '',
    dropped_kerb_present: false,
    tactile_paving_present: false,
    min_headroom_clearance: '',
    accessibility_notes: '',
    surface_material: '',
    surface_condition: '',
    surveyor_observations: '',
    survey_limitations: ''
  })
  const [uploadedFiles, setUploadedFiles] = useState<{[key: string]: File}>({})
  const [photos, setPhotos] = useState<{file: File, tag: string}[]>([])
  const [photoTag, setPhotoTag] = useState<string>('general')
  const [error, setError] = useState<string | null>(null)
  const [gisExtracted, setGisExtracted] = useState(manualMode) // Auto-set if manual mode
  const [extractedData, setExtractedData] = useState<any>(null)

  // Get list of used directional tags
  const usedDirectionalTags = photos
    .map(p => p.tag)
    .filter(tag => ['north', 'south', 'east', 'west'].includes(tag))

  // Validate invitation token on mount
  useEffect(() => {
    const validateToken = async () => {
      if (!token) {
        setValidation({ valid: false, error: 'No invitation token provided' })
        setLoading(false)
        return
      }

      try {
        const { data, error } = await supabase.rpc('validate_surveyor_invitation', {
          p_invitation_token: token
        })

        if (error) throw error

        if (!data || !data.valid) {
          setValidation({ valid: false, error: data?.error || 'Invalid invitation' })
        } else {
          setValidation(data as InvitationValidationResult)
        }
      } catch (err) {
        console.error('Validation error:', err)
        setValidation({ 
          valid: false, 
          error: err instanceof Error ? err.message : 'Failed to validate invitation' 
        })
      } finally {
        setLoading(false)
      }
    }

    validateToken()
  }, [token])

  // Handle GIS data extraction success
  const handleGisExtraction = (data: any) => {
    setExtractedData(data)
    setGisExtracted(true)
    
    // Auto-populate form fields from extracted data
    if (data.measurements) {
      setSurveyForm(prev => ({
        ...prev,
        pavement_width_total: data.measurements.pavement_width_total || prev.pavement_width_total,
        pavement_width_effective: data.measurements.pavement_width_effective || prev.pavement_width_effective,
        pavement_width_minimum: data.measurements.pavement_width_minimum || prev.pavement_width_minimum,
        carriageway_width: data.measurements.carriageway_width || prev.carriageway_width,
        kerb_height: data.measurements.kerb_height || prev.kerb_height,
        cross_fall_percentage: data.measurements.cross_fall_percentage || prev.cross_fall_percentage,
        longitudinal_fall_percentage: data.measurements.longitudinal_fall_percentage || prev.longitudinal_fall_percentage,
        distance_to_nearest_boundary: data.measurements.distance_to_nearest_boundary || prev.distance_to_nearest_boundary,
        distance_to_nearest_tree: data.measurements.distance_to_nearest_tree || prev.distance_to_nearest_tree,
        distance_to_nearest_furniture: data.measurements.distance_to_nearest_furniture || prev.distance_to_nearest_furniture,
      }))
    }
    
    // Auto-populate tree data
    if (data.trees && data.trees.data) {
      setSurveyForm(prev => ({
        ...prev,
        trees_within_5m: data.trees.count?.toString() || prev.trees_within_5m,
        tree_data: data.trees.data || prev.tree_data,
        trees_rpa_conflict: data.trees.rpa_conflict || prev.trees_rpa_conflict
      }))
    }
    
    // Auto-populate utilities
    if (data.utilities) {
      setSurveyForm(prev => ({
        ...prev,
        utilities_in_foundation_zone: data.utilities.in_foundation_zone || prev.utilities_in_foundation_zone,
        nearest_manhole_distance: data.utilities.nearest_manhole_distance || prev.nearest_manhole_distance,
        nearest_gully_distance: data.utilities.nearest_gully_distance || prev.nearest_gully_distance,
      }))
    }
  }

  // Form update helper
  const updateForm = (field: keyof SurveyFormData, value: any) => {
    setSurveyForm(prev => ({ ...prev, [field]: value }))
  }

  // File upload handlers
  const handleFileUpload = (category: string, file: File) => {
    setUploadedFiles(prev => ({ ...prev, [category]: file }))
  }

  const handlePhotoUpload = (files: FileList) => {
    const fileArray = Array.from(files).map(file => ({
      file,
      tag: photoTag
    }))
    setPhotos(prev => [...prev, ...fileArray])
  }

  // Validate file for category
  const validateFile = (file: File, category: string) => {
    const maxSizes = {
      location_plan: 50 * 1024 * 1024, // 50MB
      block_plan: 50 * 1024 * 1024,    // 50MB
      topographic: 50 * 1024 * 1024,   // 50MB
      tree_constraints: 50 * 1024 * 1024, // 50MB
      utilities: 50 * 1024 * 1024,     // 50MB
      survey_report: 20 * 1024 * 1024, // 20MB
      coordinates: 5 * 1024 * 1024,    // 5MB
      photo: 10 * 1024 * 1024          // 10MB each
    }

    if (file.size > maxSizes[category as keyof typeof maxSizes]) {
      return `${category} file size must be less than ${maxSizes[category as keyof typeof maxSizes] / (1024 * 1024)}MB`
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
      handleFileUpload(category, file)
      setError(null)
    }
  }

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files) {
      handlePhotoUpload(files)
    }
  }

  const handleSubmit = async () => {
    if (!validation?.valid || !token) {
      setError('Invalid survey session')
      return
    }

    // Check required files
    const requiredFiles = ['location_plan', 'block_plan', 'topographic', 'survey_report']
    const missingFiles = requiredFiles.filter(file => !uploadedFiles[file])

    if (missingFiles.length > 0) {
      setError(`Missing required files: ${missingFiles.join(', ')}`)
      return
    }

    if (photos.length < 3) {
      setError('Minimum 3 photographs required')
      return
    }

    setSubmitting(true)
    setError(null)

    try {
      // Upload files to Supabase Storage
      const fileUploads = []

      // Upload CAD drawings
      for (const [category, file] of Object.entries(uploadedFiles)) {
        const filePath = `${validation.invitation.tenant_id}/${validation.invitation.project_id}/survey/${Date.now()}-${file.name}`
        const { error: uploadError } = await supabase.storage
          .from('project-documents')
          .upload(filePath, file, { cacheControl: '3600', upsert: false })

        if (uploadError) throw uploadError

        fileUploads.push({
          type: category as SurveyFile['type'],
          file_name: file.name,
          file_path: filePath,
          file_size: file.size,
          uploaded_at: new Date().toISOString()
        })
      }

      // Upload photos
      const photoUploads = []
      for (const [index, photo] of photos.entries()) {
        const filePath = `${validation.invitation.tenant_id}/${validation.invitation.project_id}/survey/photos/${Date.now()}-photo-${index + 1}-${photo.tag}.jpg`
        const { error: uploadError } = await supabase.storage
          .from('project-documents')
          .upload(filePath, photo.file, { cacheControl: '3600', upsert: false })

        if (uploadError) throw uploadError

        photoUploads.push({
          file_name: photo.file.name,
          file_path: filePath,
          file_size: photo.file.size,
          caption: `Survey photo ${index + 1} - ${photo.tag}`,
          uploaded_at: new Date().toISOString()
        })
      }

      // Submit survey data via RPC
      const { data, error: submitError } = await supabase.rpc('submit_surveyor_survey', {
        p_invitation_token: token,
        p_survey_date: surveyForm.survey_date,
        p_survey_data: surveyForm,
        p_cad_files: fileUploads.filter(f => f.type !== 'survey_report'),
        p_pdf_report_path: fileUploads.find(f => f.type === 'survey_report')?.file_path,
        p_data_file_path: fileUploads.find(f => f.type === 'coordinates')?.file_path,
        p_photos: photoUploads
      })

      if (submitError) throw submitError

      // Success - redirect to confirmation
      navigate(`/survey/${token}/success`)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit survey')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center space-y-4">
          <LoadingSpinner size="lg" />
          <p className="text-muted-foreground">Validating survey link...</p>
        </div>
      </div>
    )
  }

  if (!validation?.valid) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-red-900">Invalid Survey Link</CardTitle>
            <CardDescription>
              {validation?.error || "This survey link is invalid or has expired."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              onClick={() => navigate('/')}
              className="w-full"
            >
              Return Home
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const { invitation, project } = validation

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Upload className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Site Survey Submission
              </h1>
              <p className="text-sm text-blue-600">
                {validation.bus_stop?.street_name 
                  ? `${validation.bus_stop.street_name}${validation.bus_stop.locality ? `, ${validation.bus_stop.locality}` : ''}`
                  : `Bus Stop: ${project.bus_stop_id}`
                }
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid gap-6">
          {/* Manual Mode Warning */}
          {manualMode && (
            <Alert className="bg-yellow-50 border-yellow-200">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription>
                <strong>⚠️ Emergency Manual Entry Mode:</strong> You are using the manual entry form.
                This should only be used when a CAD file is genuinely unavailable.
                Data quality and processing time may be affected.
              </AlertDescription>
            </Alert>
          )}

          {/* Project Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-blue-500" />
                Site Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Application Details */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Application Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Status</p>
                        <p className="text-sm font-medium text-gray-900">SURVEY_REQUESTED</p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Created</p>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <p className="text-sm text-gray-900">
                            {new Date(project.created_at).toLocaleDateString('en-GB')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Site Details */}
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Site Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      {validation.bus_stop ? (
                        <>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">TM Reference</p>
                            <p className="text-sm font-medium text-gray-900">{validation.bus_stop.tm_ref}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Street Name</p>
                            <p className="text-sm text-gray-900">{validation.bus_stop.street_name}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Latitude</p>
                            <p className="text-sm text-gray-900">
                              {validation.bus_stop.lat}° 
                              <a 
                                href={`https://www.google.com/maps?q=${validation.bus_stop.lat},${validation.bus_stop.lng}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="ml-2 text-blue-600 hover:text-blue-800 text-xs"
                              >
                                View on Google Maps ↗
                              </a>
                            </p>
                          </div>
                        </>
                      ) : (
                        <>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Bus Stop Reference</p>
                            <p className="text-sm font-medium text-gray-900">{project.bus_stop_id}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Location</p>
                            <p className="text-sm text-gray-900">
                              Please refer to the project coordinator for specific location details
                            </p>
                          </div>
                        </>
                      )}
                    </div>
                    <div className="space-y-4">
                      {validation.bus_stop ? (
                        <>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Locality</p>
                            <p className="text-sm text-gray-900">{validation.bus_stop.locality}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Longitude</p>
                            <p className="text-sm text-gray-900">{validation.bus_stop.lng}°</p>
                          </div>
                        </>
                      ) : (
                        project.tenant_id && (
                          <div>
                            <p className="text-xs text-gray-500 mb-1">Project Organization</p>
                            <p className="text-sm text-gray-900">{project.tenant_name || 'Local Council'}</p>
                          </div>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Survey Request Details */}
                <div className="border-t pt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Survey Request</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Requested Date</p>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-gray-400" />
                          <p className="text-sm text-gray-900">
                            {new Date(invitation.invited_at).toLocaleDateString('en-GB')}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Expires</p>
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-gray-400" />
                          <p className="text-sm text-gray-900">
                            {new Date(invitation.expires_at).toLocaleDateString('en-GB')}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Additional Notes */}
                {invitation.additional_notes && (
                  <div className="border-t pt-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-start gap-2">
                        <User className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-blue-900">Additional Notes:</p>
                          <p className="text-sm text-blue-800 mt-1">{invitation.additional_notes}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* GIS File Upload - REQUIRED (Hidden in manual mode) */}
          {!manualMode && (
          <Card className="border-2 border-blue-200 bg-blue-50/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapIcon className="h-5 w-5 text-blue-600" />
                Upload CAD/GIS Survey File (Required)
              </CardTitle>
              <CardDescription>
                Upload your CAD drawing (DXF/DWG) or GIS file (GeoJSON/Shapefile). 
                The system will automatically extract measurements for your review.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!gisExtracted ? (
                <div className="space-y-4">
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      <strong>CAD file required:</strong> This ensures data accuracy and consistency. 
                      The system will automatically extract:
                      <ul className="mt-2 ml-4 text-sm space-y-1">
                        <li>• Pavement and road widths from PAVEMENT/ROAD layers</li>
                        <li>• Kerb heights from KERB layer or text labels</li>
                        <li>• Tree locations and data from TREE layer</li>
                        <li>• Utility positions from UTILITY layer</li>
                        <li>• Distances calculated automatically</li>
                      </ul>
                    </AlertDescription>
                  </Alert>
                  
                  <GISSurveyUpload 
                    projectId={invitation.project_id}
                    tenantId={invitation.tenant_id}
                    onSuccess={handleGisExtraction}
                  />
                  
                  {/* Emergency fallback link */}
                  <div className="pt-4 border-t border-gray-200">
                    <p className="text-xs text-gray-500 mb-2">
                      Don't have a CAD file? Contact your project coordinator or use:
                    </p>
                    <Button 
                      variant="link" 
                      size="sm"
                      onClick={() => navigate(`/survey/${token}/manual`)}
                      className="text-xs text-gray-600 hover:text-gray-900 p-0 h-auto"
                    >
                      Emergency Manual Entry Form →
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <Alert className="bg-green-50 border-green-200">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-900">
                      <strong>GIS data extracted successfully!</strong> The form below has been pre-filled with extracted measurements.
                      Please review and complete any missing information.
                    </AlertDescription>
                  </Alert>
                  
                  {extractedData?.confidence && (
                    <div className="text-sm text-gray-600">
                      <p className="font-medium mb-2">Extraction Confidence:</p>
                      <div className="grid grid-cols-2 gap-2">
                        {Object.entries(extractedData.confidence).map(([field, score]: [string, any]) => (
                          <div key={field} className="flex items-center justify-between">
                            <span>{field}:</span>
                            <span className={score > 0.7 ? 'text-green-600' : 'text-yellow-600'}>
                              {(score * 100).toFixed(0)}%
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          )}

          {/* Waiting for GIS Upload */}
          {!gisExtracted && !manualMode && (
            <Card className="border-2 border-gray-200">
              <CardContent className="py-12">
                <div className="text-center text-gray-500">
                  <Upload className="h-16 w-16 mx-auto mb-4 opacity-30" />
                  <h3 className="text-lg font-medium text-gray-700 mb-2">
                    Upload your CAD file to continue
                  </h3>
                  <p className="text-sm">
                    The survey form will appear after your file is processed
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Survey Form - Only shown after GIS extraction */}
          {gisExtracted && (
            <>
              {/* Survey Requirements */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    Review & Complete Survey Data
                  </CardTitle>
                  <CardDescription>
                    Verify auto-extracted measurements and complete any missing information
                  </CardDescription>
                </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Site Assessment Requirements:</h4>
                  <ul className="text-sm text-gray-700 space-y-1 ml-4">
                    <li>• <strong>Third-party properties:</strong> Identify adjacent properties and assess potential impact on access</li>
                    <li>• <strong>Access routes:</strong> Document all access points and ensure no disruption to existing access</li>
                    <li>• <strong>Pavement levels:</strong> Measure and document existing pavement levels and gradients</li>
                    <li>• <strong>Street furniture:</strong> Map existing street furniture (signs, poles, benches, bins, etc.)</li>
                    <li>• <strong>Trees and shrubs:</strong> Identify and measure all vegetation within 3m radius</li>
                    <li>• <strong>Street level:</strong> Document road levels, kerb heights, and drainage</li>
                    <li>• <strong>Road markings:</strong> Map existing road markings, crossings, and traffic management</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Deliverables Required:</h4>
                  <ul className="text-sm text-gray-700 space-y-1 ml-4">
                    <li>• CAD file (.dwg, .dxf, or .dwf) with accurate site measurements</li>
                    <li>• PDF report with site photos and observations</li>
                    <li>• Utility locations (if visible or marked)</li>
                    <li>• Site constraints and recommendations</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Standards & Compliance:</h4>
                  <ul className="text-sm text-gray-700 space-y-1 ml-4">
                    <li>• Survey must comply with PA Malta requirements for DNO submissions</li>
                    <li>• All measurements in metric units</li>
                    <li>• Coordinate system: WGS84 / UTM Zone 33N</li>
                    <li>• Accuracy: ±50mm for critical dimensions</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Site Measurements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Ruler className="h-5 w-5 text-blue-600" />
                Site Measurements
              </CardTitle>
              <CardDescription>
                Record key measurements from your topographic survey
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Pavement Measurements */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Pavement Dimensions</h4>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="pavement-total">Total Width (m)</Label>
                      <Input
                        id="pavement-total"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 3.50"
                        value={surveyForm.pavement_width_total}
                        onChange={(e) => updateForm('pavement_width_total', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pavement-effective">Effective Width (m)</Label>
                      <Input
                        id="pavement-effective"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 3.20"
                        value={surveyForm.pavement_width_effective}
                        onChange={(e) => updateForm('pavement_width_effective', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="pavement-minimum">Minimum Width (m)</Label>
                      <Input
                        id="pavement-minimum"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 2.80"
                        value={surveyForm.pavement_width_minimum}
                        onChange={(e) => updateForm('pavement_width_minimum', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                </div>

                {/* Carriageway & Kerb */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Carriageway & Kerb</h4>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="carriageway-width">Carriageway Width (m)</Label>
                      <Input
                        id="carriageway-width"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 6.50"
                        value={surveyForm.carriageway_width}
                        onChange={(e) => updateForm('carriageway_width', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="kerb-height">Kerb Height (mm)</Label>
                      <Input
                        id="kerb-height"
                        type="number"
                        placeholder="e.g. 150"
                        value={surveyForm.kerb_height}
                        onChange={(e) => updateForm('kerb_height', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                </div>

                {/* Gradients */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Gradients</h4>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="cross-fall">Cross-fall (%)</Label>
                      <Input
                        id="cross-fall"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 2.5"
                        value={surveyForm.cross_fall_percentage}
                        onChange={(e) => updateForm('cross_fall_percentage', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="longitudinal-fall">Longitudinal Fall (%)</Label>
                      <Input
                        id="longitudinal-fall"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 0.8"
                        value={surveyForm.longitudinal_fall_percentage}
                        onChange={(e) => updateForm('longitudinal_fall_percentage', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                </div>

                {/* Clearances */}
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Clearances (m)</h4>
                  <div className="space-y-3">
                    <div className="space-y-2">
                      <Label htmlFor="boundary-clearance">Nearest Boundary</Label>
                      <Input
                        id="boundary-clearance"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 2.50"
                        value={surveyForm.distance_to_nearest_boundary}
                        onChange={(e) => updateForm('distance_to_nearest_boundary', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="tree-clearance">Nearest Tree</Label>
                      <Input
                        id="tree-clearance"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 4.20"
                        value={surveyForm.distance_to_nearest_tree}
                        onChange={(e) => updateForm('distance_to_nearest_tree', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="furniture-clearance">Nearest Furniture</Label>
                      <Input
                        id="furniture-clearance"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 1.80"
                        value={surveyForm.distance_to_nearest_furniture}
                        onChange={(e) => updateForm('distance_to_nearest_furniture', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="electrical-supply">Electrical Supply</Label>
                      <Input
                        id="electrical-supply"
                        type="number"
                        step="0.01"
                        placeholder="e.g. 12.00"
                        value={surveyForm.distance_to_electrical_supply}
                        onChange={(e) => updateForm('distance_to_electrical_supply', e.target.value)}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Trees */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TreeDeciduous className="h-5 w-5 text-green-600" />
                Trees & Vegetation (BS 5837:2012)
              </CardTitle>
              <CardDescription>
                Record trees within 5m radius. Include species, measurements, and RPA calculations.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="trees-count">Number of Trees within 5m</Label>
                    <Input
                      id="trees-count"
                      type="number"
                      min="0"
                      value={surveyForm.trees_within_5m}
                      onChange={(e) => updateForm('trees_within_5m', e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      RPA Conflict
                      <Checkbox
                        checked={surveyForm.trees_rpa_conflict}
                        onCheckedChange={(checked) => updateForm('trees_rpa_conflict', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Trees with RPA overlapping proposed shelter location</p>
                  </div>
                </div>

                {/* Tree data will be collected in the PDF report */}
                <div className="bg-green-50 border border-green-200 rounded p-3">
                  <p className="text-sm text-green-800">
                    <strong>Tree survey data:</strong> Include detailed tree schedule in your PDF report with species, DBH, height, crown spread, RPA calculations, and condition assessments.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Utilities */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-orange-600" />
                Utilities & Services
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Utilities in Foundation Zone
                      <Checkbox
                        checked={surveyForm.utilities_in_foundation_zone}
                        onCheckedChange={(checked) => updateForm('utilities_in_foundation_zone', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Any manholes, gullies, or utility covers within proposed shelter footprint</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="manhole-distance">Nearest Manhole Distance (m)</Label>
                    <Input
                      id="manhole-distance"
                      type="number"
                      step="0.01"
                      placeholder="e.g. 3.50"
                      value={surveyForm.nearest_manhole_distance}
                      onChange={(e) => updateForm('nearest_manhole_distance', e.target.value)}
                      disabled={submitting}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gully-distance">Nearest Gully Distance (m)</Label>
                    <Input
                      id="gully-distance"
                      type="number"
                      step="0.01"
                      placeholder="e.g. 2.10"
                      value={surveyForm.nearest_gully_distance}
                      onChange={(e) => updateForm('nearest_gully_distance', e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="utility-notes">Utility Notes</Label>
                    <Textarea
                      id="utility-notes"
                      placeholder="Describe utility locations, types, and any constraints..."
                      value={surveyForm.utility_notes}
                      onChange={(e) => updateForm('utility_notes', e.target.value)}
                      rows={4}
                      className="resize-none"
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Drainage */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-blue-600" />
                Drainage & Water Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Drainage Adequate
                      <Checkbox
                        checked={surveyForm.drainage_adequate}
                        onCheckedChange={(checked) => updateForm('drainage_adequate', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">No ponding, gullies clear, adequate surface water management</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Ponding Observed
                      <Checkbox
                        checked={surveyForm.ponding_observed}
                        onCheckedChange={(checked) => updateForm('ponding_observed', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Standing water or poor drainage areas identified</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="drainage-notes">Drainage Notes</Label>
                    <Textarea
                      id="drainage-notes"
                      placeholder="Describe drainage patterns, gullies, channels, and any concerns..."
                      value={surveyForm.drainage_notes}
                      onChange={(e) => updateForm('drainage_notes', e.target.value)}
                      rows={4}
                      className="resize-none"
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Heritage & Planning */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-purple-600" />
                Heritage & Planning Context
              </CardTitle>
              <CardDescription>
                PA Malta planning designations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Urban Conservation Area (UCA)
                      <Checkbox
                        checked={surveyForm.in_uca}
                        onCheckedChange={(checked) => updateForm('in_uca', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Site falls within UCA boundaries</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Archaeological Area (ACA)
                      <Checkbox
                        checked={surveyForm.in_aca}
                        onCheckedChange={(checked) => updateForm('in_aca', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Site falls within ACA boundaries</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Near Scheduled Property
                      <Checkbox
                        checked={surveyForm.near_scheduled_property}
                        onCheckedChange={(checked) => updateForm('near_scheduled_property', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Grade 1/2 listed buildings within 50m</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="heritage-notes">Heritage & Planning Notes</Label>
                    <Textarea
                      id="heritage-notes"
                      placeholder="Describe heritage context, traditional materials, planning constraints..."
                      value={surveyForm.heritage_notes}
                      onChange={(e) => updateForm('heritage_notes', e.target.value)}
                      rows={4}
                      className="resize-none"
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Visibility & Advertising */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-indigo-600" />
                Visibility & Advertising Suitability
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    30m Sightline Clear
                    <Checkbox
                      checked={surveyForm.sightline_30m_clear}
                      onCheckedChange={(checked) => updateForm('sightline_30m_clear', checked)}
                      disabled={submitting}
                    />
                  </Label>
                  <p className="text-xs text-gray-600">Clear visibility for 30m approach</p>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    50m Sightline Clear
                    <Checkbox
                      checked={surveyForm.sightline_50m_clear}
                      onCheckedChange={(checked) => updateForm('sightline_50m_clear', checked)}
                      disabled={submitting}
                    />
                  </Label>
                  <p className="text-xs text-gray-600">Clear visibility for 50m approach</p>
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    100m Sightline Clear
                    <Checkbox
                      checked={surveyForm.sightline_100m_clear}
                      onCheckedChange={(checked) => updateForm('sightline_100m_clear', checked)}
                      disabled={submitting}
                    />
                  </Label>
                  <p className="text-xs text-gray-600">Clear visibility for 100m approach</p>
                </div>
              </div>

              <div className="space-y-2 mt-4">
                <Label htmlFor="visibility-obstructions">Visibility Obstructions</Label>
                <Textarea
                  id="visibility-obstructions"
                  placeholder="Describe any features obstructing advertising visibility (trees, signs, buildings)..."
                  value={surveyForm.visibility_obstructions}
                  onChange={(e) => updateForm('visibility_obstructions', e.target.value)}
                  rows={2}
                  className="resize-none"
                  disabled={submitting}
                />
              </div>
            </CardContent>
          </Card>

          {/* Accessibility */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Accessibility className="h-5 w-5 text-teal-600" />
                Accessibility (DFA Compliance)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Dropped Kerb Present
                      <Checkbox
                        checked={surveyForm.dropped_kerb_present}
                        onCheckedChange={(checked) => updateForm('dropped_kerb_present', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Accessible kerb crossing available</p>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      Tactile Paving Present
                      <Checkbox
                        checked={surveyForm.tactile_paving_present}
                        onCheckedChange={(checked) => updateForm('tactile_paving_present', checked)}
                        disabled={submitting}
                      />
                    </Label>
                    <p className="text-xs text-gray-600">Warning/corduroy tactile surfaces</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="headroom-clearance">Min Headroom Clearance (m)</Label>
                    <Input
                      id="headroom-clearance"
                      type="number"
                      step="0.01"
                      placeholder="e.g. 2.80"
                      value={surveyForm.min_headroom_clearance}
                      onChange={(e) => updateForm('min_headroom_clearance', e.target.value)}
                      disabled={submitting}
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="accessibility-notes">Accessibility Notes</Label>
                    <Textarea
                      id="accessibility-notes"
                      placeholder="Describe ramps, steps, crossings, and DFA compliance..."
                      value={surveyForm.accessibility_notes}
                      onChange={(e) => updateForm('accessibility_notes', e.target.value)}
                      rows={4}
                      className="resize-none"
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* General Observations */}
          <Card>
            <CardHeader>
              <CardTitle>General Observations</CardTitle>
              <CardDescription>
                Surface conditions and overall site observations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="surface-material">Surface Material</Label>
                    <select
                      id="surface-material"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={surveyForm.surface_material}
                      onChange={(e) => updateForm('surface_material', e.target.value)}
                      disabled={submitting}
                    >
                      <option value="">Select material...</option>
                      <option value="concrete">Concrete</option>
                      <option value="asphalt">Asphalt</option>
                      <option value="paving_slabs">Paving Slabs</option>
                      <option value="limestone">Limestone</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="surface-condition">Surface Condition</Label>
                    <select
                      id="surface-condition"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={surveyForm.surface_condition}
                      onChange={(e) => updateForm('surface_condition', e.target.value)}
                      disabled={submitting}
                    >
                      <option value="">Select condition...</option>
                      <option value="excellent">Excellent</option>
                      <option value="good">Good</option>
                      <option value="fair">Fair</option>
                      <option value="poor">Poor</option>
                      <option value="damaged">Damaged</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="surveyor-observations">Surveyor Observations</Label>
                    <Textarea
                      id="surveyor-observations"
                      placeholder="General observations about the site, any constraints, or recommendations..."
                      value={surveyForm.surveyor_observations}
                      onChange={(e) => updateForm('surveyor_observations', e.target.value)}
                      rows={3}
                      className="resize-none"
                      disabled={submitting}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="survey-limitations">Survey Limitations</Label>
                    <Textarea
                      id="survey-limitations"
                      placeholder="Any limitations encountered during survey (access, weather, obscured features)..."
                      value={surveyForm.survey_limitations}
                      onChange={(e) => updateForm('survey_limitations', e.target.value)}
                      rows={2}
                      className="resize-none"
                      disabled={submitting}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* File Upload */}
          <Card>
            <CardHeader>
              <CardTitle>Upload Survey Files</CardTitle>
              <CardDescription>
                Upload all required survey deliverables. Files will be securely stored and submitted automatically.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {error && (
                <Alert className="border-red-200 bg-red-50">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <AlertDescription className="text-red-800">{error}</AlertDescription>
                </Alert>
              )}

              {/* Survey Date */}
              <div className="space-y-2">
                <Label htmlFor="survey-date">Survey Date *</Label>
                <Input
                  id="survey-date"
                  type="date"
                  value={surveyForm.survey_date}
                  onChange={(e) => updateForm('survey_date', e.target.value)}
                  disabled={submitting}
                />
              </div>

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
                      disabled={submitting}
                    />
                    {uploadedFiles.location_plan && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{uploadedFiles.location_plan.name}</span>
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
                      disabled={submitting}
                    />
                    {uploadedFiles.block_plan && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{uploadedFiles.block_plan.name}</span>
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
                      disabled={submitting}
                    />
                    {uploadedFiles.topographic && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{uploadedFiles.topographic.name}</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tree-constraints">Tree Constraints Plan *</Label>
                    <Input
                      id="tree-constraints"
                      type="file"
                      accept=".dwg,.dxf"
                      onChange={handleFileChange('tree_constraints')}
                      disabled={submitting}
                    />
                    {uploadedFiles.tree_constraints && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{uploadedFiles.tree_constraints.name}</span>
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
                      disabled={submitting}
                    />
                    {uploadedFiles.survey_report && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{uploadedFiles.survey_report.name}</span>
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
                      disabled={submitting}
                    />
                    {uploadedFiles.coordinates && (
                      <div className="flex items-center gap-2 text-sm text-green-600">
                        <CheckCircle2 className="h-4 w-4" />
                        <span>{uploadedFiles.coordinates.name}</span>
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
                      <select
                        id="photo-tag"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={photoTag}
                        onChange={(e) => setPhotoTag(e.target.value)}
                        disabled={submitting}
                      >
                        <option value="north" disabled={usedDirectionalTags.includes('north')}>North View</option>
                        <option value="south" disabled={usedDirectionalTags.includes('south')}>South View</option>
                        <option value="east" disabled={usedDirectionalTags.includes('east')}>East View</option>
                        <option value="west" disabled={usedDirectionalTags.includes('west')}>West View</option>
                        <option value="general">General View</option>
                        <option value="close-up">Close-up Detail</option>
                        <option value="obstruction">Visibility Obstruction</option>
                        <option value="accessibility">Accessibility Feature</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="photos">Upload Photos</Label>
                      <Input
                        id="photos"
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handlePhotoChange}
                        disabled={submitting}
                      />
                    </div>
                  </div>
                  <p className="text-sm text-gray-600">
                    {photos.length} photos uploaded (minimum 3 required)
                  </p>
                  {photos.length > 0 && (
                    <div className="grid grid-cols-4 gap-2 mt-2">
                      {photos.slice(0, 8).map((photo, index) => (
                        <div key={index} className="relative">
                          <img
                            src={URL.createObjectURL(photo.file)}
                            alt={`Photo ${index + 1} - ${photo.tag}`}
                            className="w-full h-16 object-cover rounded border"
                          />
                          <div className="absolute bottom-0 left-0 right-0 bg-black bg-opacity-75 text-white text-xs p-1 rounded-b">
                            {photo.tag}
                          </div>
                        </div>
                      ))}
                      {photos.length > 8 && (
                        <div className="w-full h-16 bg-gray-100 rounded border flex items-center justify-center">
                          <span className="text-xs text-gray-600">+{photos.length - 8} more</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-between pt-4 border-t">
                <div className="text-sm text-gray-600">
                  All files will be securely stored and submitted automatically
                </div>
                <Button
                  onClick={handleSubmit}
                  disabled={submitting}
                  size="lg"
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  {submitting ? "Submitting Survey..." : "Submit Survey"}
                </Button>
              </div>
            </CardContent>
          </Card>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
