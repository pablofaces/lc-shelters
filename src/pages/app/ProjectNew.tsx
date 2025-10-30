import * as React from "react"
import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select-radix"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { useTenant } from "@/hooks/useTenant"
import { useAuth } from "@/hooks/useAuth"
import { useBusStops } from "@/hooks/useBusStops"
import { useDocumentUpload } from "@/hooks/useDocumentUpload"
import { usePAZoning } from "@/hooks/usePAZoning"
import { ProjectRepository } from "@/infra/repositories/ProjectRepository"
import { AuthorizationService } from "@/services/AuthorizationService"
import { PAMaltaService } from "@/services/paMaltaService"
import { LegalDisclaimerDialog } from "@/components/project/LegalDisclaimerDialog"
import { PAZoningInfo } from "@/components/project/PAZoningInfo"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"
import { supabase } from "@/integrations/supabase/client"

export default function ProjectNew() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const { user } = useAuth()
  const { data: busStops, isLoading: busStopsLoading } = useBusStops()
  const documentUpload = useDocumentUpload()
  const { checkZoning, loading: zoningLoading, zoningData } = usePAZoning()
  const [selectedBusStopId, setSelectedBusStopId] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  // Site details state
  const [latitude, setLatitude] = useState<string>("")
  const [longitude, setLongitude] = useState<string>("")
  const [priority, setPriority] = useState<string>("")
  const [streetName, setStreetName] = useState<string>("")
  const [locality, setLocality] = useState<string>("")
  
  // Photo upload state
  const [sitePhoto, setSitePhoto] = useState<File | null>(null)
  
  // Legal disclaimer state
  const [showLegalDisclaimer, setShowLegalDisclaimer] = useState(false)
  const [canSubmitApplications, setCanSubmitApplications] = useState<boolean | null>(null)
  const [mayorInfo, setMayorInfo] = useState<{ user_id: string; email: string } | null>(null)
  
  // Get selected bus stop details
  const selectedBusStop = busStops?.find(bs => bs.id === selectedBusStopId)
  
  // Check if user can submit applications (Executive Secretary only)
  React.useEffect(() => {
    const checkPermissions = async () => {
      if (!user || !currentTenant) return
      
      const canSubmitResult = await AuthorizationService.canSubmitApplication(
        user.id,
        currentTenant.tenant_id
      )
      
      if (canSubmitResult.success) {
        setCanSubmitApplications(canSubmitResult.data)
        
        // If can submit, get Mayor info for authorization
        if (canSubmitResult.data) {
          const mayorResult = await AuthorizationService.getMayorForTenant(currentTenant.tenant_id)
          if (mayorResult.success) {
            setMayorInfo(mayorResult.data)
          } else {
            toast.error(mayorResult.error.message)
          }
        }
      }
    }
    
    checkPermissions()
  }, [user, currentTenant])
  
  // Auto-fill fields when bus stop is selected
  React.useEffect(() => {
    if (selectedBusStop) {
      setLatitude(selectedBusStop.lat?.toString() || "")
      setLongitude(selectedBusStop.lng?.toString() || "")
      setPriority(selectedBusStop.priority?.toString() || "")
      setStreetName(selectedBusStop.street_name || "")
      setLocality(selectedBusStop.locality || "")
      
      // Auto-check PA Malta zoning
      if (selectedBusStop.lat && selectedBusStop.lng) {
        checkZoning(selectedBusStop.lat, selectedBusStop.lng)
          .then(data => {
            if (data) {
              toast.success("PA Malta zoning data loaded")
            }
          })
          .catch(err => {
            console.error("PA zoning check failed:", err)
            toast.warning("Could not load PA Malta zoning data")
          })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBusStop])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedBusStopId || !currentTenant || !user) {
      toast.error("Please select a bus stop and ensure you're logged in")
      return
    }
    
    // Check if user can submit applications
    if (canSubmitApplications === false) {
      toast.error("Only the Executive Secretary can submit new applications")
      return
    }
    
    if (!mayorInfo) {
      toast.error("No Mayor assigned to this council. Please assign a Mayor before submitting applications.")
      return
    }

    // Validate required fields
    if (!latitude || !longitude || !priority || !streetName || !locality) {
      toast.error("Please fill in all required site details")
      return
    }

    if (!sitePhoto) {
      toast.error("Please upload a site photo for preliminary evaluation")
      return
    }
    
    // Show legal disclaimer dialog
    setShowLegalDisclaimer(true)
  }
  
  const handleLegalDisclaimerConfirm = async (legalData: {
    legalDisclaimersAccepted: boolean
    rollingAgreementAcknowledged: boolean
    councilResolutionNumber?: string
    councilResolutionDate?: string
  }) => {
    if (!selectedBusStopId || !currentTenant || !user || !mayorInfo) return

    setIsSubmitting(true)

    try {
      const siteDetails = {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        priority: parseInt(priority),
        street_name: streetName,
        locality: locality,
        submitted_at: new Date().toISOString(),
        // Include PA Malta zoning data if available
        ...(zoningData && PAMaltaService.formatForEligibility(zoningData))
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      // Create the project with PENDING_MAYOR_APPROVAL status
      const result = await repo.create({
        tenant_id: currentTenant.tenant_id,
        bus_stop_id: selectedBusStopId,
        status: 'PENDING_MAYOR_APPROVAL',
        version: 1,
        created_by: user.id,
        eligibility: siteDetails,
      })

      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : 'Failed to create application')
      }

      // Upload the site photo
      try {
        console.log('🔄 Starting photo upload...', {
          file: sitePhoto.name,
          size: sitePhoto.size,
          type: sitePhoto.type,
          projectId: result.data.id,
          user: user?.id,
          tenant: currentTenant?.tenant_id,
          tenantType: currentTenant?.tenant_type,
          userRole: currentTenant?.role
        });

        // Debug: Check current tenant membership
        const { data: membership, error: membershipError } = await supabase
          .from('tenant_members')
          .select('tenant_id, user_id, role, active')
          .eq('user_id', user?.id)
          .eq('tenant_id', currentTenant?.tenant_id)
          .single();

        if (membershipError) {
          console.error('❌ Error checking membership:', membershipError);
        } else {
          console.log('👤 User membership:', membership);
        }

        // Debug: Check project ownership
        const { data: project, error: projectError } = await supabase
          .from('projects')
          .select('id, tenant_id')
          .eq('id', result.data.id)
          .single();

        if (projectError) {
          console.error('❌ Error checking project:', projectError);
        } else {
          console.log('📁 Project details:', project);
        }

        const uploadResult = await documentUpload.mutateAsync({
          file: sitePhoto,
          projectId: result.data.id,
          category: 'photos'
        });

        console.log('✅ Photo upload completed successfully:', uploadResult);

        // Update project with preliminary_photo_id reference
        if (uploadResult?.id) {
          const { error: updateError } = await supabase
            .from('projects')
            .update({ preliminary_photo_id: uploadResult.id })
            .eq('id', result.data.id);

          if (updateError) {
            console.error('❌ Error updating preliminary_photo_id:', updateError);
          } else {
            console.log('✅ Preliminary photo reference saved:', uploadResult.id);
          }
        }

        // Verify the document was created in database
        const { data: docs, error: docsError } = await supabase
          .from('documents')
          .select('*')
          .eq('project_id', result.data.id)
          .eq('category', 'photos');

        if (docsError) {
          console.error('❌ Error checking documents:', docsError);
        } else {
          console.log('📋 Documents found after upload:', docs);
        }

      } catch (photoError) {
        console.error('❌ Photo upload failed:', photoError);
        // Don't fail the entire application creation for photo upload issues
        // But log it prominently
      }
      
      // Create authorization request
      const authResult = await AuthorizationService.createAuthorizationRequest({
        projectId: result.data.id,
        tenantId: currentTenant.tenant_id,
        submittedByUserId: user.id,
        submittedByRole: 'Executive_Secretary',
        requiresAuthorizationByUserId: mayorInfo.user_id,
        requiresAuthorizationByRole: 'Mayor',
        legalDisclaimersAccepted: legalData.legalDisclaimersAccepted,
        rollingAgreementAcknowledged: legalData.rollingAgreementAcknowledged,
        councilResolutionNumber: legalData.councilResolutionNumber,
        councilResolutionDate: legalData.councilResolutionDate
      })
      
      if (!authResult.success) {
        console.error('Failed to create authorization request:', authResult.error)
        toast.error('Application created but authorization request failed')
      }
      
      // Create task for Mayor
      await AuthorizationService.createAuthorizationTask({
        projectId: result.data.id,
        tenantId: currentTenant.tenant_id,
        mayorUserId: mayorInfo.user_id,
        executiveSecretaryUserId: user.id,
        busStopId: selectedBusStopId
      })
      
      setShowLegalDisclaimer(false)
      toast.success("Application submitted! Waiting for Mayor authorization.")
      navigate(`/app/projects/${result.data.id}`)
    } catch (error) {
      console.error('Failed to create application:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to create application')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (busStopsLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Legal Disclaimer Dialog */}
        <LegalDisclaimerDialog
          open={showLegalDisclaimer}
          onOpenChange={setShowLegalDisclaimer}
          onConfirm={handleLegalDisclaimerConfirm}
          councilName={currentTenant?.tenant_name || ""}
          busStopLocation={selectedBusStop ? `${selectedBusStop.street_name}, ${selectedBusStop.locality}` : ""}
          isSubmitting={isSubmitting}
        />
        
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold">New Bus Shelter Application</h1>
          <p className="text-muted-foreground mt-1">
            Create a new application for a bus shelter installation at {currentTenant?.tenant_name}
          </p>
        </div>
        
        {/* Permission Warning */}
        {canSubmitApplications === false && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Permission Required:</strong> Only the Executive Secretary can submit new applications.
              Please contact your council's Executive Secretary to submit this application.
            </AlertDescription>
          </Alert>
        )}
        
        {/* Mayor Not Assigned Warning */}
        {canSubmitApplications === true && !mayorInfo && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Mayor Not Assigned:</strong> A Mayor must be assigned to this council before applications
              can be submitted. Please assign a Mayor in the User Management section.
            </AlertDescription>
          </Alert>
        )}

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Application Details</CardTitle>
            <CardDescription>
              Select the bus stop location for this new shelter application
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Bus Stop Selection */}
              <div className="space-y-2">
                <Label htmlFor="bus-stop">Bus Stop Location</Label>
                <Select value={selectedBusStopId} onValueChange={setSelectedBusStopId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a bus stop..." />
                  </SelectTrigger>
                  <SelectContent>
                    {busStops?.map((busStop) => (
                      <SelectItem key={busStop.id} value={busStop.id}>
                        {busStop.tm_ref} - {busStop.street_name}, {busStop.locality}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {busStops && busStops.length === 0 && (
                  <p className="text-sm text-muted-foreground">
                    No bus stops available for your tenant. Contact your administrator.
                  </p>
                )}
              </div>

              {/* Site Details - Only show when bus stop is selected */}
              {selectedBusStopId && (
                <>
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold mb-4">Site Details</h3>
                    
                    {/* Address Information */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="space-y-2">
                        <Label htmlFor="street-name">Street Name *</Label>
                        <Input
                          id="street-name"
                          value={streetName}
                          onChange={(e) => setStreetName(e.target.value)}
                          placeholder="Enter street name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="locality">Locality *</Label>
                        <Input
                          id="locality"
                          value={locality}
                          onChange={(e) => setLocality(e.target.value)}
                          placeholder="Enter locality"
                          required
                        />
                      </div>
                    </div>

                    {/* Coordinates */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="space-y-2">
                        <Label htmlFor="latitude">Latitude *</Label>
                        <Input
                          id="latitude"
                          type="number"
                          step="any"
                          value={latitude}
                          onChange={(e) => setLatitude(e.target.value)}
                          placeholder="e.g., 35.8989"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="longitude">Longitude *</Label>
                        <Input
                          id="longitude"
                          type="number"
                          step="any"
                          value={longitude}
                          onChange={(e) => setLongitude(e.target.value)}
                          placeholder="e.g., 14.5146"
                          required
                        />
                      </div>
                    </div>

                    {/* Priority Classification */}
                    <div className="space-y-2">
                      <Label htmlFor="priority">Priority Classification *</Label>
                      <Select value={priority} onValueChange={setPriority}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority level..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1">Priority 1 - High (Critical location)</SelectItem>
                          <SelectItem value="2">Priority 2 - Medium-High</SelectItem>
                          <SelectItem value="3">Priority 3 - Medium</SelectItem>
                          <SelectItem value="4">Priority 4 - Medium-Low</SelectItem>
                          <SelectItem value="5">Priority 5 - Low</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground">
                        Priority 1 = Highest priority for installation
                      </p>
                    </div>

                    {/* PA Malta Zoning Information */}
                    {zoningLoading && (
                      <div className="mt-6 p-4 border rounded-lg bg-blue-50">
                        <div className="flex items-center gap-2">
                          <LoadingSpinner size="sm" />
                          <span className="text-sm text-gray-700">Checking PA Malta zoning data...</span>
                        </div>
                      </div>
                    )}
                    
                    {zoningData && (
                      <div className="mt-6">
                        <PAZoningInfo zoningData={zoningData} showDetails={false} />
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Photo Upload - Only show when site details are filled */}
              {selectedBusStopId && latitude && longitude && priority && streetName && locality && (
                <>
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold mb-4">Site Photo Upload</h3>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="site-photo">Site Photo for Preliminary Evaluation *</Label>
                        <Input
                          id="site-photo"
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) {
                              // Validate file size (max 10MB)
                              if (file.size > 10 * 1024 * 1024) {
                                toast.error("File size must be less than 10MB")
                                return
                              }
                              // Validate file type
                              if (!file.type.startsWith('image/')) {
                                toast.error("Please select an image file")
                                return
                              }
                              setSitePhoto(file)
                            }
                          }}
                          className="file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
                        />
                        <p className="text-xs text-muted-foreground">
                          Upload a clear photo of the proposed bus shelter location for preliminary evaluation by Faces.
                          Maximum file size: 10MB. Supported formats: JPG, PNG, GIF, WebP.
                        </p>
                        {sitePhoto && (
                          <div className="flex items-center gap-2 text-sm text-green-600">
                            <span>✓ Selected: {sitePhoto.name} ({(sitePhoto.size / 1024 / 1024).toFixed(2)} MB)</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {/* Actions */}
              <div className="flex gap-4 pt-4">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate("/app/projects")}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!selectedBusStopId || !latitude || !longitude || !priority || !streetName || !locality || !sitePhoto || isSubmitting}
                >
                  {isSubmitting ? (
                    <>
                      <LoadingSpinner size="sm" className="mr-2" />
                      Creating Application...
                    </>
                  ) : (
                    "Create Application"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Info */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <h3 className="font-semibold text-blue-900 mb-2">Application Process</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• <strong>Step 1:</strong> Select bus stop location</li>
              <li>• <strong>Step 2:</strong> Confirm coordinates, priority, and address</li>
              <li>• <strong>Step 3:</strong> Upload site photo for preliminary evaluation</li>
              <li>• <strong>Step 4:</strong> Submit eligibility documentation</li>
              <li>• <strong>Step 5:</strong> Site survey will be scheduled</li>
              <li>• <strong>Step 6:</strong> Progress through approval stages</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </PageLayout>
  )
}
