import { Badge } from '@/components/ui/badge'

interface DataQualityBadgeProps {
  sources: { osm: boolean; google: boolean }
  confidence: 'high' | 'medium' | 'low'
  lastUpdated: string
}

export function DataQualityBadge({ sources, confidence, lastUpdated }: DataQualityBadgeProps) {
  const confidenceColors = {
    high: 'bg-green-100 text-green-800 border-green-300',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    low: 'bg-red-100 text-red-800 border-red-300'
  }
  
  return (
    <div className="flex flex-wrap items-center gap-2">
      {sources.google && (
        <Badge className="bg-blue-100 text-blue-800 border border-blue-300">
          ✓ Google Verified
        </Badge>
      )}
      {sources.osm && (
        <Badge className="bg-gray-100 text-gray-800 border border-gray-300">
          OSM Data
        </Badge>
      )}
      <Badge className={`border ${confidenceColors[confidence]}`}>
        {confidence.toUpperCase()} Confidence
      </Badge>
      <span className="text-xs text-gray-500">
        Updated {new Date(lastUpdated).toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })}
      </span>
    </div>
  )
}
