import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Armchair, 
  Trash2, 
  Lightbulb, 
  Trees, 
  CircleParking,
  Accessibility,
  Ruler,
  Construction,
  Info
} from 'lucide-react'
import { ConfidenceBadge } from '@/components/ui/ConfidenceBadge'

interface InfrastructureData {
  pavement_width_m?: number | null
  pavement_surface?: string | null
  pavement_smoothness?: string | null
  sidewalk_position?: string | null
  road_width_m?: number | null
  road_lanes?: number | null
  road_surface?: string | null
  road_maxspeed?: number | null
  kerb_height_cm?: number | null
  kerb_type?: string | null
  tactile_paving?: boolean | null
  wheelchair_accessible?: string | null
  bench_count?: number
  bin_count?: number
  lighting_count?: number
  tree_count?: number
  bollard_count?: number
  parking_available?: boolean
  parking_type?: string | null
  infrastructure_confidence?: number | null
  infrastructure_updated_at?: string | null
}

interface InfrastructureCardProps {
  data: InfrastructureData
}

export function InfrastructureCard({ data }: InfrastructureCardProps) {
  if (!data.infrastructure_updated_at) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Construction className="h-5 w-5" />
            Infrastructure
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Info className="h-4 w-4" />
            <span>Infrastructure data is being extracted...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  const hasAccessibilityFeatures = 
    data.wheelchair_accessible === 'yes' || 
    data.tactile_paving === true || 
    data.kerb_type === 'lowered' || 
    data.kerb_type === 'flush'

  const hasAmenities = 
    (data.bench_count && data.bench_count > 0) ||
    (data.lighting_count && data.lighting_count > 0) ||
    (data.bin_count && data.bin_count > 0)

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Construction className="h-5 w-5" />
            Infrastructure
          </CardTitle>
          {data.infrastructure_confidence && (
            <ConfidenceBadge 
              score={data.infrastructure_confidence}
              showDetails={false}
            />
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Accessibility Section */}
        {hasAccessibilityFeatures && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Accessibility className="h-4 w-4" />
              Accessibility
            </h4>
            <div className="grid grid-cols-2 gap-2">
              {data.wheelchair_accessible && (
                <div className="flex items-center gap-2">
                  <Badge variant={data.wheelchair_accessible === 'yes' ? 'default' : 'outline'}>
                    {data.wheelchair_accessible === 'yes' ? '♿ Accessible' : 
                     data.wheelchair_accessible === 'limited' ? '⚠️ Limited' : 
                     '❌ Not accessible'}
                  </Badge>
                </div>
              )}
              {data.tactile_paving !== null && (
                <div className="flex items-center gap-2">
                  <Badge variant={data.tactile_paving ? 'default' : 'outline'}>
                    {data.tactile_paving ? '✓ Tactile paving' : '✗ No tactile paving'}
                  </Badge>
                </div>
              )}
              {data.kerb_type && (
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    Kerb: {data.kerb_type}
                  </Badge>
                </div>
              )}
              {data.kerb_height_cm && (
                <div className="flex items-center gap-2">
                  <Badge variant="outline">
                    Height: {data.kerb_height_cm}cm
                  </Badge>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Amenities Section */}
        {hasAmenities && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Amenities (50m radius)</h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {data.bench_count !== undefined && data.bench_count > 0 && (
                <div className="flex items-center gap-2">
                  <Armchair className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{data.bench_count} bench{data.bench_count > 1 ? 'es' : ''}</span>
                </div>
              )}
              {data.lighting_count !== undefined && data.lighting_count > 0 && (
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{data.lighting_count} light{data.lighting_count > 1 ? 's' : ''}</span>
                </div>
              )}
              {data.bin_count !== undefined && data.bin_count > 0 && (
                <div className="flex items-center gap-2">
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{data.bin_count} bin{data.bin_count > 1 ? 's' : ''}</span>
                </div>
              )}
              {data.tree_count !== undefined && data.tree_count > 0 && (
                <div className="flex items-center gap-2">
                  <Trees className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">{data.tree_count} tree{data.tree_count > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Pavement Section */}
        {(data.pavement_surface || data.pavement_width_m || data.pavement_smoothness) && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Ruler className="h-4 w-4" />
              Pavement
            </h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {data.pavement_surface && (
                <div>
                  <span className="text-muted-foreground">Surface:</span>{' '}
                  <span className="font-medium capitalize">{data.pavement_surface.replace(/_/g, ' ')}</span>
                </div>
              )}
              {data.pavement_width_m && (
                <div>
                  <span className="text-muted-foreground">Width:</span>{' '}
                  <span className="font-medium">{data.pavement_width_m}m</span>
                </div>
              )}
              {data.pavement_smoothness && (
                <div>
                  <span className="text-muted-foreground">Quality:</span>{' '}
                  <Badge 
                    variant={
                      ['excellent', 'good'].includes(data.pavement_smoothness) ? 'default' : 'outline'
                    }
                  >
                    {data.pavement_smoothness}
                  </Badge>
                </div>
              )}
              {data.sidewalk_position && (
                <div>
                  <span className="text-muted-foreground">Sidewalk:</span>{' '}
                  <span className="font-medium capitalize">{data.sidewalk_position}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Road Section */}
        {(data.road_surface || data.road_width_m || data.road_lanes || data.road_maxspeed) && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Road</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {data.road_surface && (
                <div>
                  <span className="text-muted-foreground">Surface:</span>{' '}
                  <span className="font-medium capitalize">{data.road_surface.replace(/_/g, ' ')}</span>
                </div>
              )}
              {data.road_width_m && (
                <div>
                  <span className="text-muted-foreground">Width:</span>{' '}
                  <span className="font-medium">{data.road_width_m}m</span>
                </div>
              )}
              {data.road_lanes && (
                <div>
                  <span className="text-muted-foreground">Lanes:</span>{' '}
                  <span className="font-medium">{data.road_lanes}</span>
                </div>
              )}
              {data.road_maxspeed && (
                <div>
                  <span className="text-muted-foreground">Speed limit:</span>{' '}
                  <span className="font-medium">{data.road_maxspeed} km/h</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Parking Section */}
        {data.parking_available && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <CircleParking className="h-4 w-4" />
              Parking
            </h4>
            <div className="flex items-center gap-2">
              <Badge variant="default">Available</Badge>
              {data.parking_type && (
                <Badge variant="outline" className="capitalize">
                  {data.parking_type.replace(/_/g, ' ')}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Data Source */}
        <div className="pt-2 border-t text-xs text-muted-foreground">
          Data from OpenStreetMap • Updated {new Date(data.infrastructure_updated_at).toLocaleDateString()}
        </div>
      </CardContent>
    </Card>
  )
}
