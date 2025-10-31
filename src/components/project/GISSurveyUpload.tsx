import * as React from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/integrations/supabase/client"
import { Upload, FileText, CheckCircle2, Loader2, AlertCircle, Map } from "lucide-react"
import { LayerMappingDialog } from "./LayerMappingDialog"

interface GISSurveyUploadProps {
  projectId: string
  tenantId: string
  onSuccess?: (data: any) => void
}

export function GISSurveyUpload({ projectId, tenantId, onSuccess }: GISSurveyUploadProps) {
  const { toast } = useToast()
  const [file, setFile] = React.useState<File | null>(null)
  const [uploading, setUploading] = React.useState(false)
  const [extracting, setExtracting] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  const [extractedData, setExtractedData] = React.useState<any>(null)
  const [extractionIssues, setExtractionIssues] = React.useState<string[]>([])
  const [showManualEntry, setShowManualEntry] = React.useState(false)
  const [detectedLayers, setDetectedLayers] = React.useState<string[]>([])
  const [showLayerMapping, setShowLayerMapping] = React.useState(false)
  const [layerMapping, setLayerMapping] = React.useState<Record<string, string>>({})
  const [uploadedFilePath, setUploadedFilePath] = React.useState<string>('')

  const acceptedFileTypes = [
    '.dxf',
    '.dwg',
    '.geojson',
    '.json',
    '.shp',
    '.shx',
    '.dbf'
  ]

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setExtractedData(null)
    }
  }

  const handleUpload = async () => {
    if (!file) return

    try {
      setUploading(true)
      setProgress(10)

      // Determine file type
      const fileExt = file.name.split('.').pop()?.toLowerCase()
      let fileType: 'dxf' | 'geojson' | 'shp' = 'dxf'
      
      if (fileExt === 'geojson' || fileExt === 'json') {
        fileType = 'geojson'
      } else if (fileExt === 'shp') {
        fileType = 'shp'
      }

      setProgress(30)

      // Upload file to Supabase Storage
      const filePath = `${tenantId}/${projectId}/survey/${Date.now()}_${file.name}`
      const { error: uploadError } = await supabase.storage
        .from('project-documents')
        .upload(filePath, file)

      if (uploadError) {
        throw new Error(`Upload failed: ${uploadError.message}`)
      }

      // Store the uploaded file path for later use
      setUploadedFilePath(filePath)

      setProgress(50)
      setUploading(false)

      // First, detect layers in the file
      const { data: layerData, error: layerError } = await supabase.functions.invoke('detect-gis-layers', {
        body: {
          filePath,
          fileType
        }
      })

      if (layerError) {
        throw new Error(`Layer detection failed: ${layerError.message}`)
      }

      // Show layer mapping dialog
      setDetectedLayers(layerData.layers || [])
      setShowLayerMapping(true)
      setProgress(60)

      // Wait for user to confirm mapping
      // (extraction will continue after mapping is confirmed)
      return

    } catch (error: any) {
      console.error('Upload error:', error)
      
      // Provide helpful error messages
      let errorMessage = error.message
      let suggestions: string[] = []

      if (error.message.includes('parse') || error.message.includes('invalid')) {
        errorMessage = "Unable to parse GIS file"
        suggestions = [
          "Ensure file is a valid DXF or GeoJSON format",
          "Check file is not corrupted",
          "Try exporting from your CAD software again"
        ]
      } else if (error.message.includes('layer')) {
        errorMessage = "Required layers not found"
        suggestions = [
          "Check layer names match specification (PAVEMENT, ROAD, KERB, TREE)",
          "Ensure layers are not hidden or frozen",
          "Review the Survey File Specification document"
        ]
      }

      setExtractionIssues(suggestions)
      setShowManualEntry(true)

      toast({
        title: "Upload Failed",
        description: errorMessage,
        variant: "destructive"
      })
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  const handleLayerMappingConfirm = async (mapping: Record<string, string>) => {
    if (!file) return

    try {
      setExtracting(true)
      setProgress(70)
      setLayerMapping(mapping)

      // Use the stored file path from the upload step
      if (!uploadedFilePath) {
        throw new Error('File path not found. Please upload the file again.')
      }

      // Call Edge Function to extract data with layer mapping
      const { data, error: extractError } = await supabase.functions.invoke('extract-gis-data', {
        body: {
          projectId,
          filePath: uploadedFilePath,
          fileType: file.name.split('.').pop()?.toLowerCase(),
          layerMapping: mapping
        }
      })

      if (extractError) {
        throw new Error(`Extraction failed: ${extractError.message}`)
      }

      console.log('Extract response:', data)
      
      // Handle response structure - edge function returns { success, data, message }
      const extractedData = data?.data || data
      
      setProgress(100)
      setExtractedData(extractedData)

      // Check for extraction issues
      const issues: string[] = []
      
      if (!extractedData.measurements || Object.keys(extractedData.measurements).length === 0) {
        issues.push("No measurements could be extracted. Check layer names (PAVEMENT, ROAD, KERB).")
      }
      
      if (!extractedData.trees || extractedData.trees.count === 0) {
        issues.push("No trees found. Ensure TREE layer exists with point features.")
      }
      
      if (extractedData.confidence) {
        const lowConfidence = Object.entries(extractedData.confidence)
          .filter(([_, score]: [string, any]) => score < 0.5)
        
        if (lowConfidence.length > 0) {
          issues.push(`Low confidence for: ${lowConfidence.map(([field]) => field).join(', ')}. Manual review required.`)
        }
      }

      setExtractionIssues(issues)

      if (issues.length > 0) {
        toast({
          title: "Partial Extraction",
          description: `Data extracted with ${issues.length} issue(s). Please review.`,
        })
      } else {
        toast({
          title: "Success!",
          description: "GIS data extracted successfully. Review the data below."
        })
      }

      if (onSuccess) {
        onSuccess(extractedData)
      }

    } catch (error: any) {
      console.error('Upload error:', error)
      
      // Provide helpful error messages
      let errorMessage = error.message
      let suggestions: string[] = []

      if (error.message.includes('parse') || error.message.includes('invalid')) {
        errorMessage = "Unable to parse GIS file"
        suggestions = [
          "Ensure file is a valid DXF or GeoJSON format",
          "Check file is not corrupted",
          "Try exporting from your CAD software again"
        ]
      } else if (error.message.includes('layer')) {
        errorMessage = "Required layers not found"
        suggestions = [
          "Check layer names match specification (PAVEMENT, ROAD, KERB, TREE)",
          "Ensure layers are not hidden or frozen",
          "Review the Survey File Specification document"
        ]
      }

      setExtractionIssues(suggestions)
      setShowManualEntry(true)

      toast({
        title: "Extraction Failed",
        description: errorMessage,
        variant: "destructive"
      })
    } finally {
      setUploading(false)
      setExtracting(false)
      setProgress(0)
    }
  }

  return (
    <div className="space-y-6">
      {/* Layer Mapping Dialog */}
      <LayerMappingDialog
        open={showLayerMapping}
        onOpenChange={setShowLayerMapping}
        detectedLayers={detectedLayers}
        onConfirm={handleLayerMappingConfirm}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload GIS Survey File
          </CardTitle>
          <CardDescription>
            Upload a CAD (DXF) or GIS file (GeoJSON, Shapefile) and we'll automatically extract survey measurements
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Input */}
          <div>
            <Label htmlFor="gis-file">Select GIS File</Label>
            <Input
              id="gis-file"
              type="file"
              accept={acceptedFileTypes.join(',')}
              onChange={handleFileSelect}
              disabled={uploading || extracting}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Accepted formats: DXF, DWG, GeoJSON, Shapefile
            </p>
          </div>

          {/* Selected File Info */}
          {file && (
            <Alert>
              <FileText className="h-4 w-4" />
              <AlertDescription>
                <strong>{file.name}</strong> ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </AlertDescription>
            </Alert>
          )}

          {/* Progress Bar */}
          {(uploading || extracting) && (
            <div className="space-y-2">
              <Progress value={progress} />
              <p className="text-sm text-center text-muted-foreground">
                {uploading && "Uploading file..."}
                {extracting && "Extracting measurements from GIS data..."}
              </p>
            </div>
          )}

          {/* Upload Button */}
          <Button
            onClick={handleUpload}
            disabled={!file || uploading || extracting}
            className="w-full"
          >
            {(uploading || extracting) ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload & Extract Data
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Extraction Issues */}
      {extractionIssues.length > 0 && (
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <AlertCircle className="h-5 w-5" />
              Extraction Issues Detected
            </CardTitle>
            <CardDescription className="text-amber-700">
              The system encountered some issues while extracting data from your file.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ul className="list-disc list-inside space-y-2 text-sm text-amber-900">
              {extractionIssues.map((issue, index) => (
                <li key={index}>{issue}</li>
              ))}
            </ul>
            
            <div className="pt-3 border-t border-amber-200">
              <p className="text-sm font-medium text-amber-900 mb-2">What to do:</p>
              <div className="space-y-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    // Download specification
                    window.open('/docs/SURVEY_FILE_SPECIFICATION.md', '_blank')
                  }}
                  className="w-full"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  View File Specification
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowManualEntry(true)}
                  className="w-full"
                >
                  Enter Data Manually
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setFile(null)
                    setExtractedData(null)
                    setExtractionIssues([])
                  }}
                  className="w-full"
                >
                  Upload Different File
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Extracted Data Preview */}
      {extractedData && (
        <Card className="border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-900">
              <CheckCircle2 className="h-5 w-5" />
              Data Extracted Successfully
            </CardTitle>
            <CardDescription className="text-green-700">
              Review the automatically extracted measurements below. You can manually adjust any values if needed.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Measurements */}
            {extractedData.measurements && Object.keys(extractedData.measurements).length > 0 && (
              <div>
                <h4 className="font-semibold text-green-900 mb-2">Measurements</h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  {extractedData.measurements.pavement_width_total && (
                    <div className="flex justify-between p-2 bg-white rounded">
                      <span>Pavement Width:</span>
                      <strong>{extractedData.measurements.pavement_width_total}m</strong>
                      {extractedData.confidence?.pavement_width && (
                        <span className="text-xs text-muted-foreground ml-2">
                          ({(extractedData.confidence.pavement_width * 100).toFixed(0)}% confidence)
                        </span>
                      )}
                    </div>
                  )}
                  {extractedData.measurements.carriageway_width && (
                    <div className="flex justify-between p-2 bg-white rounded">
                      <span>Carriageway Width:</span>
                      <strong>{extractedData.measurements.carriageway_width}m</strong>
                    </div>
                  )}
                  {extractedData.measurements.kerb_height && (
                    <div className="flex justify-between p-2 bg-white rounded">
                      <span>Kerb Height:</span>
                      <strong>{extractedData.measurements.kerb_height}mm</strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Trees */}
            {extractedData.trees && extractedData.trees.count > 0 && (
              <div>
                <h4 className="font-semibold text-green-900 mb-2">Trees</h4>
                <div className="p-3 bg-white rounded">
                  <p className="text-sm">
                    <strong>{extractedData.trees.count}</strong> trees found within survey area
                  </p>
                  {extractedData.confidence?.trees && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {(extractedData.confidence.trees * 100).toFixed(0)}% confidence
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Utilities */}
            {extractedData.utilities && extractedData.utilities.items.length > 0 && (
              <div>
                <h4 className="font-semibold text-green-900 mb-2">Utilities</h4>
                <div className="p-3 bg-white rounded">
                  <p className="text-sm">
                    <strong>{extractedData.utilities.items.length}</strong> utility points identified
                  </p>
                </div>
              </div>
            )}

            {/* Warning if low confidence */}
            {extractedData.confidence && Object.values(extractedData.confidence).some((c: any) => c < 0.7) && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Some measurements have low confidence scores. Please review and verify all extracted data.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
