import * as React from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { useQuery } from "@tanstack/react-query"
import { PageLayout } from "@/components/layout/PageLayout"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "@/hooks/useTenant"
import { MapPin, Search, Filter, Image as ImageIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface BusStop {
  id: string
  tm_ref: string
  faces_ref?: string
  street_name: string
  locality: string
  lat?: number
  lng?: number
  project?: {
    id: string
    status: string
  }
}

export default function BusStops() {
  const navigate = useNavigate()
  const { currentTenant } = useTenant()
  const [searchParams] = useSearchParams()
  const [searchQuery, setSearchQuery] = React.useState("")
  
  const stageFilter = searchParams.get('stage')
  const statusFilter = searchParams.get('status')
  const noProjectFilter = searchParams.get('filter') === 'no_project'

  // Fetch bus stops
  const { data: busStops, isLoading } = useQuery({
    queryKey: ['bus-stops', currentTenant?.tenant_id, stageFilter, statusFilter, noProjectFilter],
    queryFn: async () => {
      if (!currentTenant?.tenant_id) return []
      
      // First, get the tenant's locality
      const { data: tenantData } = await supabase
        .from('tenants')
        .select(`
          locality_id,
          locality:localities(name, code)
        `)
        .eq('id', currentTenant.tenant_id)
        .single()
      
      const tenantLocalityName = tenantData?.locality?.name
      
      // Query bus stops filtered by tenant's locality
      let query = supabase
        .from('bus_stop_refs')
        .select(`
          *,
          project:projects!left(id, status, tenant_id)
        `)
        .order('street_name')
      
      // Only filter by locality if tenant has one (Faces doesn't have locality)
      if (tenantLocalityName) {
        query = query.eq('locality', tenantLocalityName)
      }

      const { data, error } = await query
      
      if (error) throw error
      
      // Filter based on stage or no_project, and tenant
      let filtered = (data || []).map(stop => {
        // Filter projects to only show those belonging to this tenant
        if (stop.project && Array.isArray(stop.project)) {
          stop.project = stop.project.filter((p: any) => p.tenant_id === currentTenant.tenant_id)
        }
        return stop
      })
      
      if (noProjectFilter) {
        // Show bus stops with no projects from this tenant
        filtered = filtered.filter(stop => !stop.project || stop.project.length === 0)
      } else if (stageFilter) {
        // Show bus stops with projects in specific stage from this tenant
        filtered = filtered.filter(stop => {
          const project = Array.isArray(stop.project) ? stop.project[0] : stop.project
          return project && project.status === stageFilter
        })
      } else if (statusFilter) {
        // Show bus stops with projects in specific status (installed, in_progress, etc.)
        filtered = filtered.filter(stop => {
          const project = Array.isArray(stop.project) ? stop.project[0] : stop.project
          if (!project) return false
          
          // Map status filter to project statuses
          const statusMap: Record<string, string[]> = {
            'installed': ['COMPLETED'],
            'in_progress': ['INSTALLATION', 'PA_SUBMISSION', 'FACES_REVIEW'],
            'approved': ['APPROVED', 'MAYOR_APPROVAL'],
            'in_application': ['DRAFT', 'SURVEY_REQUESTED', 'SURVEY_COMPLETED']
          }
          
          const matchingStatuses = statusMap[statusFilter] || []
          return matchingStatuses.includes(project.status)
        })
      }
      
      return filtered
    },
    enabled: !!currentTenant?.tenant_id
  })

  // Filter by search query
  const filteredBusStops = React.useMemo(() => {
    if (!busStops) return []
    if (!searchQuery) return busStops
    
    const query = searchQuery.toLowerCase()
    return busStops.filter(stop => 
      stop.tm_ref.toLowerCase().includes(query) ||
      stop.street_name.toLowerCase().includes(query) ||
      stop.locality.toLowerCase().includes(query)
    )
  }, [busStops, searchQuery])

  const getStageLabel = (stage: string | null) => {
    if (!stage) return 'No Project'
    
    const labels: Record<string, string> = {
      'draft': 'Draft',
      'mayor_approval': 'Mayor Approval',
      'survey_requested': 'Survey',
      'survey_completed': 'Survey',
      'faces_review': 'Faces Review',
      'pa_submission': 'PA Submission',
      'installation': 'Installation',
      'completed': 'Completed'
    }
    return labels[stage] || stage
  }

  const getStageColor = (stage: string | null) => {
    if (!stage) return 'bg-gray-100 text-gray-700'
    
    const colors: Record<string, string> = {
      'draft': 'bg-gray-100 text-gray-700',
      'mayor_approval': 'bg-blue-100 text-blue-700',
      'survey_requested': 'bg-purple-100 text-purple-700',
      'survey_completed': 'bg-purple-100 text-purple-700',
      'faces_review': 'bg-indigo-100 text-indigo-700',
      'pa_submission': 'bg-orange-100 text-orange-700',
      'installation': 'bg-yellow-100 text-yellow-700',
      'completed': 'bg-green-100 text-green-700'
    }
    return colors[stage] || 'bg-gray-100 text-gray-700'
  }

  const getFilterTitle = () => {
    if (noProjectFilter) return 'Bus Stops Without Projects'
    if (stageFilter) return `Bus Stops - ${getStageLabel(stageFilter)}`
    if (statusFilter) {
      const statusLabels: Record<string, string> = {
        'installed': 'Installed',
        'in_progress': 'In Progress',
        'approved': 'Approved',
        'in_application': 'In Application'
      }
      return `Bus Stops - ${statusLabels[statusFilter] || statusFilter}`
    }
    return 'All Bus Stops'
  }

  if (isLoading) {
    return (
      <PageLayout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <LoadingSpinner size="lg" />
        </div>
      </PageLayout>
    )
  }

  return (
    <PageLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{getFilterTitle()}</h1>
            <p className="text-xs text-gray-600 mt-1">
              {filteredBusStops.length} bus stop{filteredBusStops.length !== 1 ? 's' : ''}
            </p>
          </div>
          <Button variant="secondary" onClick={() => navigate('/app/dashboard')}>
            Back to Dashboard
          </Button>
        </div>

        {/* Filter Bar */}
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              {/* Status Filters */}
              <div>
                <label className="text-xs font-medium text-gray-600 mb-2 block">Filter by Status</label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={!statusFilter && !stageFilter && !noProjectFilter ? "default" : "secondary"}
                    size="sm"
                    onClick={() => navigate('/app/bus-stops')}
                  >
                    All Bus Stops
                  </Button>
                  <Button
                    variant={statusFilter === 'installed' ? "default" : "secondary"}
                    size="sm"
                    onClick={() => navigate('/app/bus-stops?status=installed')}
                    className={statusFilter === 'installed' ? 'bg-green-600 hover:bg-green-700' : ''}
                  >
                    Installed
                  </Button>
                  <Button
                    variant={statusFilter === 'in_progress' ? "default" : "secondary"}
                    size="sm"
                    onClick={() => navigate('/app/bus-stops?status=in_progress')}
                    className={statusFilter === 'in_progress' ? 'bg-orange-600 hover:bg-orange-700' : ''}
                  >
                    In Progress
                  </Button>
                  <Button
                    variant={statusFilter === 'approved' ? "default" : "secondary"}
                    size="sm"
                    onClick={() => navigate('/app/bus-stops?status=approved')}
                    className={statusFilter === 'approved' ? 'bg-blue-600 hover:bg-blue-700' : ''}
                  >
                    Approved
                  </Button>
                  <Button
                    variant={statusFilter === 'in_application' ? "default" : "secondary"}
                    size="sm"
                    onClick={() => navigate('/app/bus-stops?status=in_application')}
                    className={statusFilter === 'in_application' ? 'bg-purple-600 hover:bg-purple-700' : ''}
                  >
                    Pipeline
                  </Button>
                  <Button
                    variant={noProjectFilter ? "default" : "secondary"}
                    size="sm"
                    onClick={() => navigate('/app/bus-stops?filter=no_project')}
                    className={noProjectFilter ? 'bg-gray-600 hover:bg-gray-700' : ''}
                  >
                    No Project
                  </Button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="flex items-center gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by TM ref, street name, or locality..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bus Stop Cards Grid */}
        {filteredBusStops.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center">
                <MapPin className="h-8 w-8 text-gray-300 mx-auto mb-3" />
                <p className="text-xs text-gray-500">No bus stops found</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBusStops.map((busStop) => {
              const project = Array.isArray(busStop.project) ? busStop.project[0] : busStop.project
              const hasProject = !!project
              const stage = project?.status || null

              const handleClick = () => {
                navigate(`/app/bus-stops/${busStop.id}`)
              }

              return (
                <Card 
                  key={busStop.id}
                  className="overflow-hidden transition-all group cursor-pointer hover:shadow-lg hover:border-primary"
                  onClick={handleClick}
                >
                  {/* Photo Placeholder */}
                  <div className="relative h-32 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                    <ImageIcon className="h-10 w-10 text-gray-400" />
                    
                    {/* Stage Badge */}
                    {hasProject && (
                      <div className="absolute top-3 right-3">
                        <Badge className={cn("text-xs font-medium", getStageColor(stage))}>
                          {getStageLabel(stage)}
                        </Badge>
                      </div>
                    )}
                    
                    {/* No Project Badge */}
                    {!hasProject && (
                      <div className="absolute top-3 right-3">
                        <Badge className="text-xs font-medium bg-white border border-gray-300">
                          Available
                        </Badge>
                      </div>
                    )}
                  </div>

                  {/* Card Content */}
                  <CardContent className="p-3">
                    {/* References */}
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 text-primary" />
                        <span className="text-xs font-mono font-semibold text-primary">
                          {busStop.tm_ref}
                        </span>
                      </div>
                      {busStop.faces_ref && (
                        <span className="text-xs font-mono font-medium text-gray-600">
                          {busStop.faces_ref}
                        </span>
                      )}
                    </div>

                    {/* Street Name */}
                    <h3 className="text-sm font-semibold text-gray-900 mb-1 line-clamp-2 group-hover:text-primary transition-colors">
                      {busStop.street_name}
                    </h3>

                    {/* Locality */}
                    <p className="text-xs text-muted-foreground">
                      {busStop.locality}
                    </p>

                    {/* Coordinates */}
                    {busStop.lat && busStop.lng && (
                      <p className="text-[10px] text-muted-foreground mt-1.5 font-mono">
                        {busStop.lat.toFixed(6)}, {busStop.lng.toFixed(6)}
                      </p>
                    )}

                    {/* Action Hint */}
                    {hasProject && (
                      <div className="mt-2 pt-2 border-t">
                        <p className="text-[10px] text-primary font-medium">
                          Click to view project →
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </PageLayout>
  )
}
