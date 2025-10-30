import * as React from "react"
import { useParams, useNavigate } from "react-router-dom"
import { PageLayout } from "@/components/layout/PageLayout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select } from "@/components/ui/select"
import { ArrowLeft } from "lucide-react"
import { useProject } from "@/hooks/useProjects"
import { useBusStops } from "@/hooks/useBusStops"
import { ProjectRepository } from "@/infra/repositories/ProjectRepository"
import { useTenant } from "@/hooks/useTenant"
import { useAuth } from "@/hooks/useAuth"
import { toast } from "sonner"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { ErrorState } from "@/components/ui/error-state"

export default function ProjectEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const { user } = useAuth()
  
  const { data: project, isLoading: projectLoading, error: projectError } = useProject(id)
  const { data: busStops, isLoading: busStopsLoading } = useBusStops()

  const [selectedBusStopId, setSelectedBusStopId] = React.useState("")
  const [latitude, setLatitude] = React.useState("")
  const [longitude, setLongitude] = React.useState("")
  const [priority, setPriority] = React.useState("")
  const [streetName, setStreetName] = React.useState("")
  const [locality, setLocality] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Initialize form with project data
  React.useEffect(() => {
    if (project && project.eligibility && typeof project.eligibility === 'object') {
      const eligibility = project.eligibility as any
      setSelectedBusStopId(project.bus_stop_id)
      setLatitude(eligibility.latitude?.toString() || "")
      setLongitude(eligibility.longitude?.toString() || "")
      setPriority(eligibility.priority?.toString() || "")
      setStreetName(eligibility.street_name || "")
      setLocality(eligibility.locality || "")
    }
  }, [project])

  // Auto-fill when bus stop changes
  React.useEffect(() => {
    if (selectedBusStopId && busStops) {
      const selectedStop = busStops.find(stop => stop.id === selectedBusStopId) as any
      if (selectedStop) {
        setLatitude(selectedStop.latitude?.toString() || "")
        setLongitude(selectedStop.longitude?.toString() || "")
        setPriority(selectedStop.priority?.toString() || "")
        setStreetName(selectedStop.street_name || "")
        setLocality(selectedStop.locality || "")
      }
    }
  }, [selectedBusStopId, busStops])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!selectedBusStopId || !currentTenant || !user || !id) {
      toast.error("Missing required information")
      return
    }

    if (!latitude || !longitude || !priority || !streetName || !locality) {
      toast.error("Please fill in all required site details")
      return
    }

    setIsSubmitting(true)

    try {
      const siteDetails = {
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
        priority: parseInt(priority),
        street_name: streetName,
        locality: locality,
        submitted_at: new Date().toISOString()
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.update(id, {
        bus_stop_id: selectedBusStopId,
        eligibility: siteDetails,
      }, project!.version)

      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : 'Failed to update application')
      }

      toast.success("Application updated successfully!")
      navigate(`/app/projects/${id}`)
    } catch (error) {
      console.error('Failed to update application:', error)
      toast.error(error instanceof Error ? error.message : 'Failed to update application')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (projectLoading || busStopsLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

  if (projectError || !project) {
    return (
      <PageLayout>
        <ErrorState
          title="Failed to load application"
          description={projectError?.message || "Application not found"}
          onRetry={() => navigate("/app/projects")}
          retryLabel="Back to Applications"
        />
      </PageLayout>
    )
  }

  if (project.status !== 'DRAFT') {
    return (
      <PageLayout>
        <ErrorState
          title="Cannot edit application"
          description="Only applications in DRAFT status can be edited"
          onRetry={() => navigate(`/app/projects/${id}`)}
          retryLabel="Back to Application"
        />
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/app/projects/${id}`)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Edit Application</h1>
            <p className="text-muted-foreground mt-1">
              Update application details for {project.id.slice(0, 8)}
            </p>
          </div>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSubmit}>
          <Card>
            <CardHeader>
              <CardTitle>Application Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Bus Stop Selection */}
              <div className="space-y-2">
                <Select
                  id="bus-stop"
                  label="Bus Stop"
                  required
                  value={selectedBusStopId}
                  onChange={(e) => setSelectedBusStopId(e.target.value)}
                  options={[
                    { value: "", label: "Select a bus stop" },
                    ...(busStops?.map((stop) => ({
                      value: stop.id,
                      label: `${stop.tm_ref} - ${stop.street_name}, ${stop.locality}`
                    })) || [])
                  ]}
                />
              </div>

              {/* Site Details */}
              {selectedBusStopId && (
                <div className="border-t pt-6 space-y-4">
                  <h3 className="text-lg font-semibold">Site Details</h3>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="latitude">Latitude *</Label>
                      <Input
                        id="latitude"
                        type="number"
                        step="any"
                        value={latitude}
                        onChange={(e) => setLatitude(e.target.value)}
                        placeholder="e.g., 35.8989"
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
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Select
                      id="priority"
                      label="Priority Classification"
                      required
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      options={[
                        { value: "", label: "Select priority" },
                        { value: "1", label: "Priority 1 - High" },
                        { value: "2", label: "Priority 2 - Medium-High" },
                        { value: "3", label: "Priority 3 - Medium" },
                        { value: "4", label: "Priority 4 - Medium-Low" },
                        { value: "5", label: "Priority 5 - Low" }
                      ]}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="street-name">Street Name *</Label>
                      <Input
                        id="street-name"
                        value={streetName}
                        onChange={(e) => setStreetName(e.target.value)}
                        placeholder="e.g., Republic Street"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="locality">Locality *</Label>
                      <Input
                        id="locality"
                        value={locality}
                        onChange={(e) => setLocality(e.target.value)}
                        placeholder="e.g., Valletta"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 justify-end pt-4 border-t">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => navigate(`/app/projects/${id}`)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={!selectedBusStopId || !latitude || !longitude || !priority || !streetName || !locality || isSubmitting}
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      </div>
    </PageLayout>
  )
}
