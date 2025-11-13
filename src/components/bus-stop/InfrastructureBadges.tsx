import { Badge } from '@/components/ui/badge'
import { 
  Armchair, 
  Lightbulb, 
  Accessibility,
  CircleParking
} from 'lucide-react'

interface InfrastructureBadgesProps {
  benchCount?: number
  lightingCount?: number
  wheelchairAccessible?: string | null
  parkingAvailable?: boolean
  className?: string
}

export function InfrastructureBadges({
  benchCount = 0,
  lightingCount = 0,
  wheelchairAccessible,
  parkingAvailable,
  className
}: InfrastructureBadgesProps) {
  const badges = []

  // Wheelchair accessible
  if (wheelchairAccessible === 'yes') {
    badges.push(
      <Badge key="wheelchair" variant="default" className="gap-1">
        <Accessibility className="h-3 w-3" />
        <span className="text-xs">Accessible</span>
      </Badge>
    )
  }

  // Benches
  if (benchCount > 0) {
    badges.push(
      <Badge key="bench" variant="outline" className="gap-1">
        <Armchair className="h-3 w-3" />
        <span className="text-xs">{benchCount}</span>
      </Badge>
    )
  }

  // Lighting
  if (lightingCount > 0) {
    badges.push(
      <Badge key="lighting" variant="outline" className="gap-1">
        <Lightbulb className="h-3 w-3" />
        <span className="text-xs">{lightingCount}</span>
      </Badge>
    )
  }

  // Parking
  if (parkingAvailable) {
    badges.push(
      <Badge key="parking" variant="outline" className="gap-1">
        <CircleParking className="h-3 w-3" />
        <span className="text-xs">Parking</span>
      </Badge>
    )
  }

  if (badges.length === 0) {
    return null
  }

  return (
    <div className={`flex flex-wrap gap-1 ${className || ''}`}>
      {badges}
    </div>
  )
}

// Compact version showing just icons with counts
export function InfrastructureIcons({
  benchCount = 0,
  lightingCount = 0,
  wheelchairAccessible,
  parkingAvailable,
  className
}: InfrastructureBadgesProps) {
  return (
    <div className={`flex items-center gap-2 text-muted-foreground ${className || ''}`}>
      {wheelchairAccessible === 'yes' && (
        <div className="flex items-center gap-0.5" title="Wheelchair accessible">
          <Accessibility className="h-4 w-4 text-green-600" />
        </div>
      )}
      {benchCount > 0 && (
        <div className="flex items-center gap-0.5" title={`${benchCount} bench${benchCount > 1 ? 'es' : ''}`}>
          <Armchair className="h-4 w-4" />
          <span className="text-xs">{benchCount}</span>
        </div>
      )}
      {lightingCount > 0 && (
        <div className="flex items-center gap-0.5" title={`${lightingCount} light${lightingCount > 1 ? 's' : ''}`}>
          <Lightbulb className="h-4 w-4" />
          <span className="text-xs">{lightingCount}</span>
        </div>
      )}
      {parkingAvailable && (
        <div className="flex items-center gap-0.5" title="Parking available">
          <CircleParking className="h-4 w-4" />
        </div>
      )}
    </div>
  )
}
