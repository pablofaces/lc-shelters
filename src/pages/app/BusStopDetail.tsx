import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapPin, Building2, TrendingUp, ArrowLeft, Eye } from 'lucide-react'
import { DataQualityBadge } from '@/components/bus-stop/DataQualityBadge'
import { BusRoutesDisplay } from '@/components/bus-stop/BusRoutesDisplay'
import { DataDiscrepancyWarning } from '@/components/bus-stop/DataDiscrepancyWarning'
import { supabase } from '@/integrations/supabase/client'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { useAuth } from '@/domain/contexts/AuthContext'
import { useInfrastructure, useInfrastructureScore, useInfrastructureScoreBreakdown } from '@/hooks/useInfrastructure'
import { useCommercialViability, useTrafficImpressionData, useCommercialContextScores } from '@/hooks/useCommercialViability'
import { EnhancedTrafficAnalysisCard } from '@/components/bus-stop/EnhancedTrafficAnalysisCard'
import { CommercialScoreCalculationService } from '@/services/CommercialScoreCalculationService'
import { ConfidenceBadge } from '@/components/ui/ConfidenceBadge'
import { ValidationWarning } from '@/components/ui/ValidationWarning'
import { toast } from 'sonner'
import { useImpressions } from '@/hooks/useImpressions'
import { ImpressionBadge } from '@/components/bus-stops/ImpressionBadge'
import { BusStopPhotoGallery } from '@/components/bus-stops/BusStopPhotoGallery'
import { DataQualityCard } from '@/components/bus-stop/DataQualityCard'
import { useDataQuality } from '@/hooks/useDataQuality'
import { InfrastructureCard } from '@/components/bus-stop/InfrastructureCard'
import { HourlyFlowCard } from '@/components/bus-stop/HourlyFlowCard'
import { TemporalPatternsCard } from '@/components/bus-stop/TemporalPatternsCard'

export default function BusStopDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [isEnriching, setIsEnriching] = useState(false)
  
  // Fetch data quality metrics
  const { data: dataQuality } = useDataQuality(id)
  
  // Debug: Check user object
  console.log('User object:', user)
  console.log('User role:', user?.role)
  
  const isAdmin = user?.role === 'Admin' || user?.role === 'Owner'
  
  // For now, show button to all authenticated users for testing
  const showEnrichButton = !!user

  // Fetch bus stop data
  const { data: busStop, isLoading } = useQuery({
    queryKey: ['bus-stop', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bus_stop_refs')
        .select('*')
        .eq('id', id)
        .single()
      
      if (error) throw error
      return data
    },
    enabled: !!id
  })

  // Fetch location intelligence
  const { data: locationIntelligence, refetch: refetchIntelligence } = useQuery({
    queryKey: ['location-intelligence', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('site_location_intelligence')
        .select(`
          *,
          osm_enrichment_data (*)
        `)
        .eq('site_id', id)
        .single()
      
      if (error) {
        console.log('No location intelligence data yet')
        return null
      }
      
      return data
    },
    enabled: !!id && !!busStop
  })

  // Fetch associated projects
  const { data: projects } = useQuery({
    queryKey: ['bus-stop-projects', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('projects')
        .select(`
          *,
          tenant:tenants(name)
        `)
        .eq('bus_stop_id', id)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data || []
    },
    enabled: !!id
  })

  // Fetch infrastructure data
  const { data: infrastructure } = useInfrastructure(id || undefined)
  const { data: infrastructureScore } = useInfrastructureScore(id || undefined)
  const { data: infrastructureBreakdown } = useInfrastructureScoreBreakdown(id || undefined)

  // Fetch impression data
  const { data: impressions, isLoading: impressionsLoading } = useImpressions(id || '')

  // Fetch commercial viability data
  const { data: commercialViability } = useCommercialViability(id || undefined)
  const { data: trafficData } = useTrafficImpressionData(id || undefined)
  const { data: commercialContext } = useCommercialContextScores(id || undefined)

  // Fetch passenger data from Transport Malta
  const { data: passengerData } = useQuery({
    queryKey: ['passenger-data', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('bus_stop_passenger_data')
        .select('*')
        .eq('bus_stop_id', id)
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .limit(12) // Last 12 months
      
      if (error) throw error
      return data
    },
    enabled: !!id
  })

  // Calculate passenger statistics
  const passengerStats = passengerData && passengerData.length > 0 ? {
    annualTotal: passengerData.reduce((sum, record) => sum + (record.passenger_count || 0), 0),
    monthlyAverage: Math.round(passengerData.reduce((sum, record) => sum + (record.passenger_count || 0), 0) / passengerData.length),
    dailyAverage: Math.round(passengerData.reduce((sum, record) => sum + (record.passenger_count || 0), 0) / passengerData.length / 30),
    latestMonth: passengerData[0]
  } : null

  // Handle unified enrichment (OSM + Google Places)
  const handleEnrichLocation = async () => {
    if (!busStop || !user) {
      alert('You must be logged in to use this feature')
      return
    }

    setIsEnriching(true)
    
    try {
      const latitude = typeof busStop.lat === 'string' ? parseFloat(busStop.lat) : busStop.lat
      const longitude = typeof busStop.lng === 'string' ? parseFloat(busStop.lng) : busStop.lng

      // Step 1: OSM Enrichment
      console.log('Step 1: Enriching with OpenStreetMap data...')
      const { data: osmData, error: osmError } = await supabase.functions.invoke('osm-enrich-site', {
        body: {
          site_id: id,
          latitude,
          longitude,
          radius: 250
        }
      })

      if (osmError) {
        console.error('OSM enrichment error:', osmError)
        throw new Error(`OSM enrichment failed: ${osmError.message}`)
      }

      if (osmData && !osmData.success) {
        console.error('OSM enrichment returned error:', osmData)
        throw new Error(`OSM enrichment error: ${osmData.error || 'Unknown error'}`)
      }

      console.log('✓ OSM enrichment successful')

      // Step 2: Google Places Enrichment
      console.log('Step 2: Enriching with Google Places data...')
      const { data: googleData, error: googleError } = await supabase.functions.invoke('google-places-enrich', {
        body: {
          site_id: id,
          latitude,
          longitude,
          stop_name: busStop.street_name
        }
      })

      if (googleError) {
        console.warn('Google Places enrichment error (non-critical):', googleError)
        // Don't fail the whole process if Google Places fails
      } else if (googleData && googleData.success) {
        console.log('✓ Google Places enrichment successful')
      } else {
        console.warn('Google Places enrichment skipped or failed:', googleData?.error)
      }

      // Step 3: Calculate Commercial Scores
      console.log('Step 3: Calculating commercial scores...')
      const scoreResult = await CommercialScoreCalculationService.calculateScores(id)
      
      if (scoreResult.success) {
        console.log('✓ Commercial scores calculated successfully')
        toast.success('✓ Enrichment completed!\n\nOSM data, Google Places, and commercial scores updated.')
      } else {
        console.warn('Commercial score calculation failed:', scoreResult.error)
        toast.warning('Enrichment completed with warnings\n\nOSM and Google data updated, but commercial scores may be incomplete.')
      }
      
      // Refresh all data
      await refetchIntelligence()
      window.location.reload() // Reload to show new data
    } catch (error) {
      console.error('Failed to enrich location:', error)
      toast.error(`Enrichment failed: ${(error as Error).message}`)
    } finally {
      setIsEnriching(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!busStop) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <p className="text-lg text-gray-600">Bus stop not found</p>
        <Button onClick={() => navigate('/app/bus-stops')} className="mt-4">
          Back to Bus Stops
        </Button>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header with Photo */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/app/bus-stops')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{busStop.street_name || 'Bus Stop'}</h1>
            <p className="text-sm text-muted-foreground mt-1">
              {busStop.tm_ref || busStop.id}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {busStop.google_maps_link && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(busStop.google_maps_link, '_blank')}
            >
              <MapPin className="h-4 w-4 mr-2" />
              View on Google Maps
            </Button>
          )}
        </div>
      </div>

      {/* Photo Gallery from Photos Table */}
      <BusStopPhotoGallery busStopId={id!} busStopName={busStop.street_name} />

      {/* Basic Information Card */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-gray-600">Street Name</label>
            <p className="text-sm text-gray-900 mt-1">{busStop.street_name}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600">TM Number</label>
            <p className="text-sm text-gray-900 mt-1">{busStop.tm_number || 'N/A'}</p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600">Coordinates</label>
            <p className="text-sm text-gray-900 mt-1">
              {busStop.lat}, {busStop.lng}
            </p>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600">Locality</label>
            <p className="text-sm text-gray-900 mt-1">{busStop.locality || 'N/A'}</p>
          </div>
        </CardContent>
      </Card>

      {/* Infrastructure Card */}
      <InfrastructureCard data={busStop} />

      {/* Impression Analysis Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Impression Analysis
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Multi-source impression calculation based on traffic, passengers, and demographics
          </p>
        </CardHeader>
        <CardContent>
          {impressionsLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner />
            </div>
          ) : impressions ? (
            <div className="space-y-6">
              {/* Main Impression Display */}
              <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-6 rounded-lg border-l-4 border-blue-500">
                <ImpressionBadge impressions={impressions} variant="default" />
              </div>

              {/* Breakdown Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-xs text-gray-600 mb-1">Vehicular Traffic</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {impressions.vehicular_traffic.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {impressions.vehicular_pct.toFixed(1)}% of total
                  </p>
                </div>

                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-xs text-gray-600 mb-1">Pedestrian Traffic</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {impressions.pedestrian_traffic.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {impressions.pedestrian_pct.toFixed(1)}% of total
                  </p>
                </div>

                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-xs text-gray-600 mb-1">Bus Passengers</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {impressions.bus_passengers.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {impressions.passenger_pct.toFixed(1)}% of total
                  </p>
                </div>

                <div className="bg-white p-4 rounded-lg border">
                  <p className="text-xs text-gray-600 mb-1">Catchment Area</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {(impressions.catchment_residents + impressions.catchment_tourists).toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {impressions.catchment_pct.toFixed(1)}% of total
                  </p>
                </div>
              </div>

              {/* Daily Volumes */}
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">Daily Volumes</h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Vehicles</p>
                    <p className="font-semibold text-gray-900">{impressions.daily_vehicles.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Pedestrians</p>
                    <p className="font-semibold text-gray-900">{impressions.daily_pedestrians.toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Passengers</p>
                    <p className="font-semibold text-gray-900">{impressions.daily_passengers.toLocaleString()}</p>
                  </div>
                </div>
              </div>

              {/* Data Sources */}
              <div className="flex items-center justify-between text-sm">
                <div>
                  <p className="text-gray-600">Data Sources Used:</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {impressions.data_sources_used.map((source) => (
                      <Badge key={source} variant="outline">
                        {source}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-gray-600">Confidence Score</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {(impressions.confidence_score * 100).toFixed(0)}%
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Eye className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p>No impression data available</p>
              <p className="text-xs mt-1">Locality data may be missing</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Hourly Traffic Patterns */}
      {impressions && (
        <HourlyFlowCard 
          baseFlow={impressions.total} 
          date={new Date()}
        />
      )}

      {/* Temporal Patterns Analysis */}
      <TemporalPatternsCard />

      {/* Infrastructure Scoring Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Infrastructure Scoring
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Physical infrastructure assessment for outdoor advertising viability
          </p>
        </CardHeader>
        <CardContent>
          {infrastructure ? (
            <div className="space-y-6">
              {/* Infrastructure Score Overview */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-lg border-l-4 border-blue-500">
                  <p className="text-xs text-gray-600 mb-1">Infrastructure Score</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {infrastructure.infrastructure_score || infrastructureScore || 0}
                  </p>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-gradient-to-r from-blue-500 to-indigo-600 h-2 rounded-full"
                      style={{ width: `${Math.min(100, infrastructure.infrastructure_score || infrastructureScore || 0)}%` }}
                    />
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border-l-4 border-green-500">
                  <p className="text-xs text-gray-600 mb-1">Data Completeness</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {infrastructure.data_completeness_score ? Math.round(infrastructure.data_completeness_score * 100) : 0}%
                  </p>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-gradient-to-r from-green-500 to-emerald-600 h-2 rounded-full"
                      style={{ width: `${infrastructure.data_completeness_score ? infrastructure.data_completeness_score * 100 : 0}%` }}
                    />
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-violet-50 p-4 rounded-lg border-l-4 border-purple-500">
                  <p className="text-xs text-gray-600 mb-1">Planning Likelihood</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {infrastructure.planning_likelihood_score || 0}%
                  </p>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-gradient-to-r from-purple-500 to-violet-600 h-2 rounded-full"
                      style={{ width: `${infrastructure.planning_likelihood_score || 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Score Breakdown */}
              {infrastructureBreakdown && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Score Breakdown</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-green-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Pavement</p>
                      <p className="text-lg font-bold text-gray-900">{infrastructureBreakdown.pavement_score}</p>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Road Type</p>
                      <p className="text-lg font-bold text-gray-900">{infrastructureBreakdown.road_type_score}</p>
                    </div>
                    <div className="bg-yellow-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Lighting</p>
                      <p className="text-lg font-bold text-gray-900">{infrastructureBreakdown.lighting_score}</p>
                    </div>
                    <div className="bg-orange-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Surface</p>
                      <p className="text-lg font-bold text-gray-900">{infrastructureBreakdown.surface_score}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Infrastructure Details */}
              <div>
                <h3 className="text-sm font-semibold mb-3">Infrastructure Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-gray-600">Road Type</label>
                    <p className="text-sm text-gray-900 mt-1 capitalize">
                      {infrastructure.road_type || 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">Pavement Width</label>
                    <p className="text-sm text-gray-900 mt-1">
                      {infrastructure.pavement_width_m ? `${infrastructure.pavement_width_m}m` : 'Not specified'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">Lighting</label>
                    <p className="text-sm text-gray-900 mt-1">
                      {infrastructure.has_lighting ? '✓ Present' : '✗ Not present'}
                    </p>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-gray-600">Shelter Type</label>
                    <p className="text-sm text-gray-900 mt-1 capitalize">
                      {infrastructure.shelter_type?.replace('_', ' ') || 'Not specified'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Planning & Heritage */}
              {(infrastructure.planning_zone || infrastructure.heritage_designation) && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Planning & Heritage</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {infrastructure.planning_zone && (
                      <div>
                        <label className="text-xs font-medium text-gray-600">Planning Zone</label>
                        <p className="text-sm text-gray-900 mt-1">{infrastructure.planning_zone}</p>
                      </div>
                    )}
                    {infrastructure.heritage_designation && (
                      <div>
                        <label className="text-xs font-medium text-gray-600">Heritage Designation</label>
                        <p className="text-sm text-gray-900 mt-1">{infrastructure.heritage_designation}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Last Surveyed */}
              {infrastructure.last_surveyed_date && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600">
                    Last surveyed: {new Date(infrastructure.last_surveyed_date).toLocaleDateString('en-GB')}
                    {infrastructure.surveyed_by && ` by ${infrastructure.surveyed_by}`}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-sm text-gray-600">No infrastructure data available</p>
              <p className="text-xs text-gray-500 mt-1">
                Infrastructure assessment will be available after data collection
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Commercial Viability Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Commercial Viability
            </div>
            {commercialViability?.confidence_score && (
              <ConfidenceBadge 
                score={commercialViability.confidence_score}
                showDetails={true}
              />
            )}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Revenue potential and commercial attractiveness assessment
          </p>
        </CardHeader>
        <CardContent>
          {commercialViability ? (
            <div className="space-y-6">
              {/* Commercial Viability Score Overview */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 p-4 rounded-lg border-l-4 border-green-500">
                  <p className="text-xs text-gray-600 mb-1">Commercial Viability</p>
                  <p className="text-3xl font-bold text-gray-900">
                    {commercialViability.overall_viability_score || 0}
                  </p>
                  <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                    <div
                      className="bg-gradient-to-r from-green-500 to-emerald-600 h-2 rounded-full"
                      style={{ width: `${Math.min(100, commercialViability.overall_viability_score || 0)}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    {commercialViability.risk_assessment === 'low' && 'Low Risk'}
                    {commercialViability.risk_assessment === 'medium' && 'Medium Risk'}
                    {commercialViability.risk_assessment === 'high' && 'High Risk'}
                    {commercialViability.risk_assessment === 'critical' && 'Critical Risk'}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-cyan-50 p-4 rounded-lg border-l-4 border-blue-500">
                  <p className="text-xs text-gray-600 mb-1">Monthly Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">
                    €{commercialViability.recommended_monthly_rate?.toLocaleString() || 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Recommended rate</p>
                </div>

                <div className="bg-gradient-to-br from-purple-50 to-pink-50 p-4 rounded-lg border-l-4 border-purple-500">
                  <p className="text-xs text-gray-600 mb-1">Annual Revenue</p>
                  <p className="text-2xl font-bold text-gray-900">
                    €{commercialViability.annual_revenue_potential?.toLocaleString() || 0}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Potential earnings</p>
                </div>
              </div>

              {/* CPM and Impression Details */}
              <div>
                <h3 className="text-sm font-semibold mb-3">Revenue Analysis</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">CPM Rate</p>
                    <p className="text-lg font-bold text-gray-900">
                      €{commercialViability.final_cpm?.toFixed(2) || '0.00'}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Monthly Impressions</p>
                    <p className="text-lg font-bold text-gray-900">
                      {commercialViability.total_monthly_impressions?.toLocaleString() || 0}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">ROI Estimate</p>
                    <p className="text-lg font-bold text-gray-900">
                      {commercialViability.roi_estimate || 0}%
                    </p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Action</p>
                    <Badge variant={
                      commercialViability.recommended_action === 'proceed' ? 'default' :
                      commercialViability.recommended_action === 'review' ? 'default' : 'default'
                    } className={
                      commercialViability.recommended_action === 'avoid' ? 'border-red-500 text-red-700' : ''
                    }>
                      {commercialViability.recommended_action === 'proceed' && 'Proceed'}
                      {commercialViability.recommended_action === 'review' && 'Review'}
                      {commercialViability.recommended_action === 'avoid' && 'Avoid'}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Traffic and Impression Data */}
              {trafficData && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Traffic Analysis</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-blue-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Daily Passengers</p>
                      <p className="text-lg font-bold text-gray-900">
                        {trafficData.daily_passengers?.toLocaleString() || 0}
                      </p>
                    </div>
                    <div className="bg-orange-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Vehicular Traffic</p>
                      <p className="text-lg font-bold text-gray-900">
                        {trafficData.vehicular_traffic?.toLocaleString() || 0}
                      </p>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Daily Impressions</p>
                      <p className="text-lg font-bold text-gray-900">
                        {commercialViability.total_daily_impressions?.toLocaleString() || 0}
                      </p>
                    </div>
                    <div className="bg-purple-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Dwell Time</p>
                      <p className="text-lg font-bold text-gray-900">
                        {trafficData.dwell_time_seconds ? Math.round(trafficData.dwell_time_seconds / 60) : 3} min
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Commercial Context */}
              {commercialContext && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Commercial Context</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-gray-600">Competition Level</label>
                      <p className="text-sm text-gray-900 mt-1 capitalize">
                        {commercialContext.competition_level || 'Not assessed'}
                      </p>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-600">Commercial Score</label>
                      <p className="text-sm text-gray-900 mt-1">
                        {commercialContext.overall_commercial_score || 0}/100
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Calculation Date */}
              {commercialViability.calculation_date && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600">
                    Last calculated: {new Date(commercialViability.calculation_date).toLocaleDateString('en-GB')}
                    {commercialViability.calculation_version && ` (v${commercialViability.calculation_version})`}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <TrendingUp className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-sm text-gray-600">No commercial viability data available</p>
              <p className="text-xs text-gray-500 mt-1">
                Commercial assessment will be available after traffic data collection and analysis
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Enhanced Traffic Analysis Card */}
      <EnhancedTrafficAnalysisCard 
        busStopId={id!}
        locality={busStop?.locality}
        poiCount={commercialContext?.total_pois || 0}
      />

      {/* Commercial Context Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Commercial Context
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Points of interest analysis and directional commercial activity
          </p>
        </CardHeader>
        <CardContent>
          {commercialContext ? (
            <div className="space-y-6">
              {/* POI Overview */}
              <div>
                <h3 className="text-sm font-semibold mb-3">Points of Interest Overview</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Total POIs</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {commercialContext.total_pois || 0}
                    </p>
                  </div>
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Commercial Score</p>
                    <p className="text-2xl font-bold text-gray-900">
                      {commercialContext.commercial_score || 0}/100
                    </p>
                  </div>
                  <div className="bg-purple-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Competition Level</p>
                    <Badge variant="default" className={
                      commercialContext.competition_level === 'high' ? 'bg-red-100 text-red-800' :
                      commercialContext.competition_level === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }>
                      {commercialContext.competition_level || 'unknown'}
                    </Badge>
                  </div>
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Footfall Potential</p>
                    <p className="text-lg font-bold text-gray-900">
                      {commercialContext.footfall_potential?.toLocaleString() || 0}
                    </p>
                    <p className="text-xs text-gray-500">daily pedestrians</p>
                  </div>
                </div>
              </div>

              {/* POI by Type */}
              {commercialContext.pois_by_type && Object.keys(commercialContext.pois_by_type).length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">POI Categories (within 500m)</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {commercialContext.pois_by_type &&
                     typeof commercialContext.pois_by_type === 'object' &&
                     Object.entries(commercialContext.pois_by_type)
                       .sort(([, a], [, b]) => b - a)
                       .slice(0, 9)
                       .map(([type, count]) => (
                        <div key={type} className="bg-gray-50 p-3 rounded-lg">
                          <p className="text-xs text-gray-600 capitalize">{type.replace('_', ' ')}</p>
                          <p className="text-lg font-bold text-gray-900">{count}</p>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Directional Analysis */}
              <div>
                <h3 className="text-sm font-semibold mb-3">Directional Commercial Activity</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {['N', 'S', 'E', 'W'].map(direction => {
                    const dirData = commercialContext.directional_data?.[direction];
                    return (
                      <div key={direction} className="bg-gradient-to-br from-slate-50 to-slate-100 p-3 rounded-lg">
                        <p className="text-xs text-gray-600 mb-1 text-center font-medium">{direction}</p>
                        <p className="text-lg font-bold text-gray-900 text-center">
                          {dirData?.poi_count || 0}
                        </p>
                        <p className="text-xs text-gray-500 text-center">POIs</p>
                        <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                          <div
                            className="bg-blue-500 h-1.5 rounded-full"
                            style={{ width: `${dirData?.commercial_score || 0}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-500 text-center mt-1">
                          {dirData?.commercial_score || 0}/100
                        </p>
                      </div>
                    );
                  })}
                </div>
                {commercialContext.analysis_insights && commercialContext.analysis_insights.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {commercialContext.analysis_insights.slice(0, 3).map((insight, index) => (
                      <p key={index} className="text-xs text-gray-600 flex items-start gap-2">
                        <span className="text-blue-500 mt-1">•</span>
                        {insight}
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {/* Business Hours & Activity */}
              {commercialContext.business_hours_score !== undefined && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Activity Patterns</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-yellow-50 p-4 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Business Hours Activity</p>
                      <p className="text-xl font-bold text-gray-900">
                        {commercialContext.business_hours_score}/100
                      </p>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div
                          className="bg-yellow-500 h-2 rounded-full"
                          style={{ width: `${commercialContext.business_hours_score}%` }}
                        />
                      </div>
                    </div>
                    <div className="bg-indigo-50 p-4 rounded-lg">
                      <p className="text-xs text-gray-600 mb-1">Peak Activity Times</p>
                      <div className="space-y-1 mt-2">
                        {commercialContext.peak_flow_times &&
                         Array.isArray(commercialContext.peak_flow_times) &&
                         commercialContext.peak_flow_times.slice(0, 2).map((time, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {time}
                          </Badge>
                        )) || (
                          <p className="text-sm text-gray-500">Analysis pending</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Analysis Date */}
              {commercialContext.analysis_date && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-600">
                    Commercial context analyzed: {new Date(commercialContext.analysis_date).toLocaleDateString('en-GB')}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-sm text-gray-600">No commercial context data available</p>
              <p className="text-xs text-gray-500 mt-1">
                POI analysis will be available after location intelligence processing
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Passenger Data Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Passenger Data
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Official passenger counts from Transport Malta
          </p>
        </CardHeader>
        <CardContent>
          {passengerStats ? (
            <div className="space-y-6">
              {/* Summary Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                  <p className="text-xs text-gray-600 mb-1">Annual Total</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {passengerStats.annualTotal.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">passengers/year</p>
                </div>
                <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-500">
                  <p className="text-xs text-gray-600 mb-1">Monthly Average</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {passengerStats.monthlyAverage.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">passengers/month</p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg border-l-4 border-purple-500">
                  <p className="text-xs text-gray-600 mb-1">Daily Average</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {passengerStats.dailyAverage.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">passengers/day</p>
                </div>
              </div>

              {/* Monthly Breakdown */}
              <div>
                <h3 className="text-sm font-semibold mb-3">Monthly Breakdown (Last 12 Months)</h3>
                <div className="space-y-2">
                  {passengerData?.slice(0, 6).map((record) => (
                    <div 
                      key={`${record.year}-${record.month}`} 
                      className="flex justify-between items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <span className="text-sm font-medium text-gray-700">
                        {new Date(record.year, record.month - 1).toLocaleDateString('en-GB', 
                          { month: 'long', year: 'numeric' })}
                      </span>
                      <span className="text-sm font-bold text-gray-900">
                        {record.passenger_count?.toLocaleString()} passengers
                      </span>
                    </div>
                  ))}
                  {passengerData && passengerData.length > 6 && (
                    <p className="text-xs text-gray-500 text-center mt-2">
                      Showing 6 of {passengerData.length} months
                    </p>
                  )}
                </div>
              </div>

              {/* Data Source Info */}
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                <p className="text-xs text-blue-800 font-medium mb-1">
                  📊 Data Source: Transport Malta
                </p>
                <p className="text-xs text-blue-700">
                  Latest data: {passengerStats.latestMonth && 
                    new Date(passengerStats.latestMonth.year, passengerStats.latestMonth.month - 1)
                      .toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <Building2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-sm text-gray-600">No passenger data available</p>
              <p className="text-xs text-gray-500 mt-1">
                Passenger data will be available after Transport Malta data import
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Quality & Enrichment Status */}
      {dataQuality && (
        <DataQualityCard
          stopId={id!}
          dataSources={dataQuality.dataSources}
          osmPOIs={dataQuality.osmPOIs}
          googlePOIs={dataQuality.googlePOIs}
          reconciledPOIs={dataQuality.reconciledPOIs}
          reconciliation={dataQuality.reconciliation}
          visionProgress={dataQuality.visionProgress}
        />
      )}

      {/* Bus Routes */}
      {busStop && busStop.bus_routes && Array.isArray(busStop.bus_routes) && busStop.bus_routes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Public Transport</CardTitle>
          </CardHeader>
          <CardContent>
            <BusRoutesDisplay routes={busStop.bus_routes as any[]} />
          </CardContent>
        </Card>
      )}

      {/* Location Intelligence Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Location Intelligence</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Comprehensive site analysis powered by OpenStreetMap
              </p>
            </div>
            {showEnrichButton && (
              <Button
                size="sm"
                onClick={handleEnrichLocation}
                disabled={isEnriching}
              >
                {isEnriching ? (
                  <>
                    <LoadingSpinner size="sm" className="mr-2" />
                    Enriching...
                  </>
                ) : (
                  <>
                    <TrendingUp className="h-4 w-4 mr-2" />
                    {locationIntelligence ? 'Refresh Data' : 'Enrich Location'}
                  </>
                )}
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {locationIntelligence ? (
            <div className="space-y-6">
              {/* Location Scores */}
              <div>
                <h3 className="text-sm font-semibold mb-3">Location Scores</h3>
                <div className="grid grid-cols-4 gap-4">
                  {locationIntelligence.walkability_score && (
                    <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-500">
                      <p className="text-xs text-gray-600 mb-1">Walkability</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {Math.round(locationIntelligence.walkability_score)}
                      </p>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div 
                          className="bg-green-500 h-2 rounded-full" 
                          style={{ width: `${locationIntelligence.walkability_score}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {locationIntelligence.commercial_intensity && (
                    <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                      <p className="text-xs text-gray-600 mb-1">Commercial</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {Math.round(locationIntelligence.commercial_intensity)}
                      </p>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full" 
                          style={{ width: `${locationIntelligence.commercial_intensity}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {locationIntelligence.tourism_score && (
                    <div className="bg-yellow-50 p-4 rounded-lg border-l-4 border-yellow-500">
                      <p className="text-xs text-gray-600 mb-1">Tourism</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {Math.round(locationIntelligence.tourism_score)}
                      </p>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div 
                          className="bg-yellow-500 h-2 rounded-full" 
                          style={{ width: `${locationIntelligence.tourism_score}%` }}
                        />
                      </div>
                    </div>
                  )}
                  {locationIntelligence.visibility_score && (
                    <div className="bg-purple-50 p-4 rounded-lg border-l-4 border-purple-500">
                      <p className="text-xs text-gray-600 mb-1">Visibility</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {Math.round(locationIntelligence.visibility_score)}
                      </p>
                      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                        <div 
                          className="bg-purple-500 h-2 rounded-full" 
                          style={{ width: `${locationIntelligence.visibility_score}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Zone & Premium Tier */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-sm font-semibold mb-2">Zone Classification</h3>
                  <Badge className="text-base px-3 py-1 capitalize">
                    {locationIntelligence.zone_type || 'Not classified'}
                  </Badge>
                  {locationIntelligence.zone_subtype && (
                    <p className="text-xs text-gray-600 mt-2 capitalize">
                      {locationIntelligence.zone_subtype.replace('_', ' ')}
                    </p>
                  )}
                </div>

                {locationIntelligence.premium_tier && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="text-sm font-semibold mb-2">Premium Tier</h3>
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, i) => (
                        <div
                          key={i}
                          className={`w-8 h-8 rounded flex items-center justify-center text-xs font-bold ${
                            i < locationIntelligence.premium_tier
                              ? 'bg-primary text-white'
                              : 'bg-gray-200 text-gray-400'
                          }`}
                        >
                          {i + 1}
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-gray-600 mt-2">
                      Tier {locationIntelligence.premium_tier} of 5
                    </p>
                  </div>
                )}
              </div>

              {/* Business Intelligence */}
              {(locationIntelligence.daily_impressions_estimate || locationIntelligence.suggested_cpm) && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Business Intelligence</h3>
                  <div className="grid grid-cols-3 gap-4">
                    {locationIntelligence.daily_impressions_estimate && (
                      <div className="bg-emerald-50 p-4 rounded-lg">
                        <p className="text-xs text-gray-600 mb-1">Daily Impressions</p>
                        <p className="text-xl font-bold text-gray-900">
                          {locationIntelligence.daily_impressions_estimate.toLocaleString()}
                        </p>
                      </div>
                    )}
                    {locationIntelligence.suggested_cpm && (
                      <div className="bg-cyan-50 p-4 rounded-lg">
                        <p className="text-xs text-gray-600 mb-1">Suggested CPM</p>
                        <p className="text-xl font-bold text-gray-900">
                          €{Number(locationIntelligence.suggested_cpm).toFixed(2)}
                        </p>
                      </div>
                    )}
                    {locationIntelligence.dwell_time_seconds && (
                      <div className="bg-amber-50 p-4 rounded-lg">
                        <p className="text-xs text-gray-600 mb-1">Avg Dwell Time</p>
                        <p className="text-xl font-bold text-gray-900">
                          {Math.round(locationIntelligence.dwell_time_seconds / 60)} min
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Audience Analysis */}
              {locationIntelligence.audience_primary && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Audience Analysis</h3>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge className="text-sm capitalize">
                        {locationIntelligence.audience_primary}
                      </Badge>
                      {locationIntelligence.audience_primary_confidence && (
                        <span className="text-xs text-gray-600">
                          {Math.round(locationIntelligence.audience_primary_confidence * 100)}% confidence
                        </span>
                      )}
                    </div>
                    {locationIntelligence.audience_secondary && (
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-gray-600">Secondary:</span>
                        <Badge variant="outline" className="text-xs capitalize">
                          {locationIntelligence.audience_secondary}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* POI Counts at Multiple Radii */}
              {locationIntelligence.osm_enrichment_data && (
                <>
                  {(busStop?.google_nearby_pois ||
                    locationIntelligence.osm_enrichment_data.poi_counts_50m || 
                    locationIntelligence.osm_enrichment_data.poi_counts_100m || 
                    locationIntelligence.osm_enrichment_data.poi_counts_250m || 
                    locationIntelligence.osm_enrichment_data.poi_counts_500m) && (
                    <div>
                      <h3 className="text-sm font-semibold mb-3">Points of Interest by Distance</h3>
                      <div className="space-y-4">
                        
                        {/* Google Places - 100m Radius (Primary Source) */}
                        {busStop?.google_nearby_pois && (
                          <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-600">
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <h4 className="text-sm font-semibold text-green-900">Within 100 meters</h4>
                                <p className="text-xs text-green-700 mt-0.5">Google Places (Primary Source)</p>
                              </div>
                              <Badge className="bg-green-600">
                                {(busStop?.google_nearby_pois as any)?.total || 0} total
                              </Badge>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {busStop?.google_nearby_pois &&
                               typeof busStop?.google_nearby_pois === 'object' &&
                               Object.entries(busStop?.google_nearby_pois as Record<string, number>)
                                .filter(([key]) => key !== 'total')
                                .map(([key, value]) => (
                                value > 0 && (
                                  <div key={key} className="bg-white p-2 rounded text-center border border-green-200">
                                    <p className="text-xs text-gray-600 capitalize">{key}</p>
                                    <p className="text-lg font-bold text-green-700">{value}</p>
                                  </div>
                                )
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* OSM Data - Reference */}
                        {/* 50m Radius */}
                        {locationIntelligence.osm_enrichment_data.poi_counts_50m && (
                          <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-500">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="text-sm font-semibold text-green-900">Within 50 meters</h4>
                              <Badge className="bg-green-600">
                                {locationIntelligence.osm_enrichment_data.poi_counts_50m &&
                                 typeof locationIntelligence.osm_enrichment_data.poi_counts_50m === 'object'
                                  ? Object.values(locationIntelligence.osm_enrichment_data.poi_counts_50m as Record<string, number>).reduce((a: number, b: any) => a + (typeof b === 'number' ? b : 0), 0)
                                  : 0} total
                              </Badge>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {locationIntelligence.osm_enrichment_data.poi_counts_50m &&
                               typeof locationIntelligence.osm_enrichment_data.poi_counts_50m === 'object' &&
                               Object.entries(locationIntelligence.osm_enrichment_data.poi_counts_50m as Record<string, number>).map(([key, value]) => (
                                value > 0 && (
                                  <div key={key} className="bg-white p-2 rounded text-center">
                                    <p className="text-xs text-gray-600 capitalize">{key}</p>
                                    <p className="text-lg font-bold text-gray-900">{value}</p>
                                  </div>
                                )
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 100m Radius - OSM Reference */}
                        {locationIntelligence.osm_enrichment_data.poi_counts_100m && (
                          <div className="bg-gray-50 p-4 rounded-lg border-l-4 border-gray-400">
                            <div className="flex items-center justify-between mb-3">
                              <div>
                                <h4 className="text-sm font-semibold text-gray-900">Within 100 meters</h4>
                                <p className="text-xs text-gray-600 mt-0.5">OpenStreetMap (Reference)</p>
                              </div>
                              <Badge className="bg-gray-600">
                                {locationIntelligence.osm_enrichment_data.poi_counts_100m &&
                                 typeof locationIntelligence.osm_enrichment_data.poi_counts_100m === 'object'
                                  ? Object.values(locationIntelligence.osm_enrichment_data.poi_counts_100m as Record<string, number>).reduce((a: number, b: any) => a + (typeof b === 'number' ? b : 0), 0)
                                  : 0} total
                              </Badge>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {locationIntelligence.osm_enrichment_data.poi_counts_100m &&
                               typeof locationIntelligence.osm_enrichment_data.poi_counts_100m === 'object' &&
                               Object.entries(locationIntelligence.osm_enrichment_data.poi_counts_100m as Record<string, number>).map(([key, value]) => (
                                value > 0 && (
                                  <div key={key} className="bg-white p-2 rounded text-center">
                                    <p className="text-xs text-gray-600 capitalize">{key}</p>
                                    <p className="text-lg font-bold text-gray-900">{value}</p>
                                  </div>
                                )
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 250m Radius */}
                        {locationIntelligence.osm_enrichment_data.poi_counts_250m && (
                          <div className="bg-yellow-50 p-4 rounded-lg border-l-4 border-yellow-500">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="text-sm font-semibold text-yellow-900">Within 250 meters</h4>
                              <Badge className="bg-yellow-600">
                                {locationIntelligence.osm_enrichment_data.poi_counts_250m &&
                                 typeof locationIntelligence.osm_enrichment_data.poi_counts_250m === 'object'
                                  ? Object.values(locationIntelligence.osm_enrichment_data.poi_counts_250m as Record<string, number>).reduce((a: number, b: any) => a + (typeof b === 'number' ? b : 0), 0)
                                  : 0} total
                              </Badge>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {locationIntelligence.osm_enrichment_data.poi_counts_250m &&
                               typeof locationIntelligence.osm_enrichment_data.poi_counts_250m === 'object' &&
                               Object.entries(locationIntelligence.osm_enrichment_data.poi_counts_250m as Record<string, number>).map(([key, value]) => (
                                value > 0 && (
                                  <div key={key} className="bg-white p-2 rounded text-center">
                                    <p className="text-xs text-gray-600 capitalize">{key}</p>
                                    <p className="text-lg font-bold text-gray-900">{value}</p>
                                  </div>
                                )
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 500m Radius */}
                        {locationIntelligence.osm_enrichment_data.poi_counts_500m && (
                          <div className="bg-purple-50 p-4 rounded-lg border-l-4 border-purple-500">
                            <div className="flex items-center justify-between mb-3">
                              <h4 className="text-sm font-semibold text-purple-900">Within 500 meters</h4>
                              <Badge className="bg-purple-600">
                                {locationIntelligence.osm_enrichment_data.poi_counts_500m &&
                                 typeof locationIntelligence.osm_enrichment_data.poi_counts_500m === 'object'
                                  ? Object.values(locationIntelligence.osm_enrichment_data.poi_counts_500m as Record<string, number>).reduce((a: number, b: any) => a + (typeof b === 'number' ? b : 0), 0)
                                  : 0} total
                              </Badge>
                            </div>
                            <div className="grid grid-cols-4 gap-2">
                              {locationIntelligence.osm_enrichment_data.poi_counts_500m &&
                               typeof locationIntelligence.osm_enrichment_data.poi_counts_500m === 'object' &&
                               Object.entries(locationIntelligence.osm_enrichment_data.poi_counts_500m as Record<string, number>).map(([key, value]) => (
                                value > 0 && (
                                  <div key={key} className="bg-white p-2 rounded text-center">
                                    <p className="text-xs text-gray-600 capitalize">{key}</p>
                                    <p className="text-lg font-bold text-gray-900">{value}</p>
                                  </div>
                                )
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Building Analysis */}
                  {locationIntelligence.osm_enrichment_data.buildings && (
                    <div>
                      <h3 className="text-sm font-semibold mb-3">Building Analysis</h3>
                      <div className="grid grid-cols-4 gap-4">
                        <div className="bg-slate-50 p-4 rounded-lg border-l-4 border-slate-500">
                          <p className="text-xs text-gray-600 mb-1">Total Buildings</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {locationIntelligence.osm_enrichment_data.buildings &&
                             typeof locationIntelligence.osm_enrichment_data.buildings === 'object' &&
                             'total' in locationIntelligence.osm_enrichment_data.buildings
                              ? (locationIntelligence.osm_enrichment_data.buildings as any).total
                              : 0}
                          </p>
                        </div>
                        <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                          <p className="text-xs text-gray-600 mb-1">Residential</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {locationIntelligence.osm_enrichment_data.buildings &&
                             typeof locationIntelligence.osm_enrichment_data.buildings === 'object' &&
                             'residential' in locationIntelligence.osm_enrichment_data.buildings
                              ? (locationIntelligence.osm_enrichment_data.buildings as any).residential
                              : 0}
                          </p>
                        </div>
                        <div className="bg-indigo-50 p-4 rounded-lg border-l-4 border-indigo-500">
                          <p className="text-xs text-gray-600 mb-1">Commercial</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {locationIntelligence.osm_enrichment_data.buildings &&
                             typeof locationIntelligence.osm_enrichment_data.buildings === 'object' &&
                             'commercial' in locationIntelligence.osm_enrichment_data.buildings
                              ? (locationIntelligence.osm_enrichment_data.buildings as any).commercial
                              : 0}
                          </p>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-lg border-l-4 border-gray-500">
                          <p className="text-xs text-gray-600 mb-1">Industrial</p>
                          <p className="text-2xl font-bold text-gray-900">
                            {locationIntelligence.osm_enrichment_data.buildings &&
                             typeof locationIntelligence.osm_enrichment_data.buildings === 'object' &&
                             'industrial' in locationIntelligence.osm_enrichment_data.buildings
                              ? (locationIntelligence.osm_enrichment_data.buildings as any).industrial
                              : 0}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Road Infrastructure */}
                  {(locationIntelligence.osm_enrichment_data.road_name || locationIntelligence.osm_enrichment_data.road_type) && (
                    <div>
                      <h3 className="text-sm font-semibold mb-3">Road Infrastructure</h3>
                      <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                        {locationIntelligence.osm_enrichment_data.road_name && (
                          <p className="text-sm">
                            <span className="font-medium">Road:</span> {locationIntelligence.osm_enrichment_data.road_name}
                          </p>
                        )}
                        {locationIntelligence.osm_enrichment_data.road_type && (
                          <p className="text-sm capitalize">
                            <span className="font-medium">Type:</span> {locationIntelligence.osm_enrichment_data.road_type}
                          </p>
                        )}
                        {locationIntelligence.osm_enrichment_data.speed_limit && (
                          <p className="text-sm">
                            <span className="font-medium">Speed Limit:</span> {locationIntelligence.osm_enrichment_data.speed_limit} km/h
                          </p>
                        )}
                        {locationIntelligence.osm_enrichment_data.lanes && (
                          <p className="text-sm">
                            <span className="font-medium">Lanes:</span> {locationIntelligence.osm_enrichment_data.lanes}
                          </p>
                        )}
                        <div className="flex gap-4 pt-2">
                          {locationIntelligence.osm_enrichment_data.has_sidewalk !== null && (
                            <span className={`text-xs ${locationIntelligence.osm_enrichment_data.has_sidewalk ? 'text-green-600' : 'text-red-600'}`}>
                              {locationIntelligence.osm_enrichment_data.has_sidewalk ? '✓ Sidewalk' : '✗ No sidewalk'}
                            </span>
                          )}
                          {locationIntelligence.osm_enrichment_data.has_lighting !== null && (
                            <span className={`text-xs ${locationIntelligence.osm_enrichment_data.has_lighting ? 'text-green-600' : 'text-red-600'}`}>
                              {locationIntelligence.osm_enrichment_data.has_lighting ? '✓ Lighting' : '✗ No lighting'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Data Completeness */}
                  {locationIntelligence.osm_enrichment_data.completeness_score && (
                    <div>
                      <h3 className="text-sm font-semibold mb-3">Data Quality</h3>
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Completeness Score</span>
                          <span className="text-sm font-bold">
                            {Math.round(locationIntelligence.osm_enrichment_data.completeness_score * 100)}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-3">
                          <div
                            className="bg-gradient-to-r from-green-400 to-green-600 h-3 rounded-full"
                            style={{ width: `${locationIntelligence.osm_enrichment_data.completeness_score * 100}%` }}
                          />
                        </div>
                        <p className="text-xs text-gray-600 mt-2">
                          Based on OpenStreetMap data availability
                        </p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Temporal Patterns */}
              {(locationIntelligence.seasonal_variance || locationIntelligence.time_of_day_modifiers || locationIntelligence.peak_hours) && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Activity Patterns</h3>
                  <div className="space-y-4">
                    {/* Seasonal Variance */}
                    {locationIntelligence.seasonal_variance && (
                      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold mb-3">Seasonal Activity</h4>
                        <div className="grid grid-cols-4 gap-3">
                          {Object.entries(locationIntelligence.seasonal_variance).map(([season, multiplier]) => (
                            <div key={season} className="bg-white p-3 rounded text-center">
                              <p className="text-xs text-gray-600 capitalize mb-1">{season}</p>
                              <p className="text-xl font-bold text-gray-900">
                                {Math.round((multiplier as number) * 100)}%
                              </p>
                              <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
                                <div 
                                  className="bg-blue-500 h-1.5 rounded-full" 
                                  style={{ width: `${(multiplier as number) * 100}%` }}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-gray-600 mt-2">Relative to average activity (100%)</p>
                      </div>
                    )}

                    {/* Time of Day Modifiers */}
                    {locationIntelligence.time_of_day_modifiers && (
                      <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold mb-3">Daily Activity Pattern</h4>
                        <div className="grid grid-cols-5 gap-2">
                          {Object.entries(locationIntelligence.time_of_day_modifiers).map(([time, modifier]) => (
                            <div key={time} className="bg-white p-2 rounded text-center">
                              <p className="text-xs text-gray-600 capitalize mb-1">{time}</p>
                              <p className="text-lg font-bold text-gray-900">
                                {Math.round((modifier as number) * 100)}%
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Peak Hours and Days */}
                    {(locationIntelligence.peak_hours || locationIntelligence.peak_days) && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold mb-3">Peak Activity Times</h4>
                        <div className="space-y-3">
                          {locationIntelligence.peak_hours && locationIntelligence.peak_hours.length > 0 && (
                            <div>
                              <p className="text-xs text-gray-600 mb-2">Peak Hours:</p>
                              <div className="flex flex-wrap gap-2">
                                {locationIntelligence.peak_hours.map((hour: any) => (
                                  <Badge key={hour} className="bg-orange-500">
                                    {hour}:00
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                          {locationIntelligence.peak_days && locationIntelligence.peak_days.length > 0 && (
                            <div>
                              <p className="text-xs text-gray-600 mb-2">Peak Days:</p>
                              <div className="flex flex-wrap gap-2">
                                {locationIntelligence.peak_days.map((day: any) => (
                                  <Badge key={day} variant="outline" className="capitalize">
                                    {day}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Demographics & Marketing */}
              {(locationIntelligence.demographic_age_range || locationIntelligence.targeting_tags) && (
                <div>
                  <h3 className="text-sm font-semibold mb-3">Demographics & Marketing</h3>
                  <div className="space-y-4">
                    {/* Demographics */}
                    {locationIntelligence.demographic_age_range && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold mb-3">Demographics</h4>
                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <p className="text-xs text-gray-600 mb-1">Age Range</p>
                            <Badge className="text-sm">{locationIntelligence.demographic_age_range}</Badge>
                          </div>
                          {locationIntelligence.demographic_income_level && (
                            <div>
                              <p className="text-xs text-gray-600 mb-1">Income Level</p>
                              <Badge variant="outline" className="text-sm capitalize">
                                {locationIntelligence.demographic_income_level}
                              </Badge>
                            </div>
                          )}
                          {locationIntelligence.demographic_languages && (
                            <div>
                              <p className="text-xs text-gray-600 mb-1">Languages</p>
                              <div className="flex gap-1">
                                {locationIntelligence.demographic_languages.slice(0, 3).map((lang: any, i: number) => (
                                  <Badge key={i} variant="outline" className="text-xs uppercase">
                                    {lang.code}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Marketing Tags */}
                    {locationIntelligence.targeting_tags && locationIntelligence.targeting_tags.length > 0 && (
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="text-sm font-semibold mb-3">Targeting & Categories</h4>
                        <div className="space-y-3">
                          <div>
                            <p className="text-xs text-gray-600 mb-2">Targeting Tags:</p>
                            <div className="flex flex-wrap gap-1">
                              {locationIntelligence.targeting_tags.map((tag: any, i: number) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          {locationIntelligence.campaign_categories && locationIntelligence.campaign_categories.length > 0 && (
                            <div>
                              <p className="text-xs text-gray-600 mb-2">Campaign Categories:</p>
                              <div className="flex flex-wrap gap-1">
                                {locationIntelligence.campaign_categories.map((category: any, i: number) => (
                                  <Badge key={i} variant="outline" className="text-xs">
                                    {category}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Timestamp */}
              {locationIntelligence.calculated_at && (
                <div className="pt-4 border-t">
                  <p className="text-xs text-gray-500">
                    Last updated: {new Date(locationIntelligence.calculated_at).toLocaleDateString('en-GB', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-12">
              <MapPin className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-900 mb-2">No enrichment data yet</p>
              <p className="text-sm text-gray-600 mb-6">
                OpenStreetMap data has not been fetched for this location
              </p>
              {showEnrichButton && (
                <p className="text-xs text-gray-500">
                  Click the "Enrich Location" button above to fetch comprehensive location intelligence
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Planning Workflow & Associated Projects */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Planning Workflow & Projects</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Track shelter installation projects from preliminary assessment to completion
              </p>
            </div>
            {projects && projects.length > 0 && (
              <Badge className="text-sm">
                {projects.length} {projects.length === 1 ? 'Project' : 'Projects'}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {projects && projects.length > 0 ? (
            <div className="space-y-4">
              {projects.map((project: any) => (
                <div
                  key={project.id}
                  className="border rounded-lg p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => navigate(`/app/projects/${project.id}`)}
                >
                  {/* Project Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">
                          Project #{project.id.slice(0, 8)}
                        </h3>
                        <Badge className="capitalize">
                          {project.status.replace(/_/g, ' ').toLowerCase()}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600">
                        {project.tenant?.name || 'Unknown Council'}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm">
                      View Details →
                    </Button>
                  </div>

                  {/* Workflow Progress Bar */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-600">Workflow Progress</span>
                      <span className="text-xs font-bold text-gray-900">
                        {getWorkflowProgress(project.status)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${getWorkflowProgress(project.status)}%` }}
                      />
                    </div>
                  </div>

                  {/* Key Milestones */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    {project.created_at && (
                      <div className="bg-gray-50 p-2 rounded">
                        <p className="text-xs text-gray-600">Created</p>
                        <p className="text-sm font-medium">
                          {new Date(project.created_at).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short'
                          })}
                        </p>
                      </div>
                    )}
                    {project.survey_requested_date && (
                      <div className="bg-blue-50 p-2 rounded">
                        <p className="text-xs text-gray-600">Survey Requested</p>
                        <p className="text-sm font-medium">
                          {new Date(project.survey_requested_date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short'
                          })}
                        </p>
                      </div>
                    )}
                    {project.planning_submitted_date && (
                      <div className="bg-yellow-50 p-2 rounded">
                        <p className="text-xs text-gray-600">PA Submitted</p>
                        <p className="text-sm font-medium">
                          {new Date(project.planning_submitted_date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short'
                          })}
                        </p>
                      </div>
                    )}
                    {project.planning_decision_date && (
                      <div className="bg-green-50 p-2 rounded">
                        <p className="text-xs text-gray-600">PA Decision</p>
                        <p className="text-sm font-medium">
                          {new Date(project.planning_decision_date).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short'
                          })}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Planning Reference */}
                  {project.planning_reference && (
                    <div className="bg-indigo-50 p-3 rounded">
                      <p className="text-xs text-gray-600 mb-1">Planning Application Reference</p>
                      <p className="text-sm font-semibold text-indigo-900">
                        {project.planning_reference}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <Building2 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-lg font-medium text-gray-900 mb-2">No projects yet</p>
              <p className="text-sm text-gray-600 mb-6">
                No shelter installation projects have been created for this bus stop
              </p>
              <Button onClick={() => navigate('/app/projects/new')}>
                Create New Project
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Helper function to calculate workflow progress percentage
function getWorkflowProgress(status: string): number {
  const workflowStages = {
    'DRAFT': 5,
    'PENDING_MAYOR_APPROVAL': 10,
    'ELIGIBILITY_SUBMITTED': 15,
    'ELIGIBILITY_REVIEW_REQUESTED': 20,
    'ELIGIBILITY_REVIEW_SUBMITTED': 25,
    'SURVEY_REQUESTED': 30,
    'SURVEY_RECEIVED': 35,
    'SURVEY_COMPLETED': 40,
    'POSITIONING_COMPLETED': 45,
    'POSITIONING_APPROVED': 50,
    'ARCHITECT_INVITED': 55,
    'ARCHITECT_ENGAGED': 60,
    'PA_DRAFT_SUBMITTED': 65,
    'PA_DRAFT_APPROVED': 70,
    'PLANNING_APPLICATION_SUBMITTED': 75,
    'PA_SUBMITTED': 80,
    'PA_UNDER_REVIEW': 85,
    'PA_APPROVED': 90,
    'DNO_APPROVED': 95,
    'INSTALLED': 100,
    'COMPLETE': 100
  }
  
  return workflowStages[status as keyof typeof workflowStages] || 0
}
