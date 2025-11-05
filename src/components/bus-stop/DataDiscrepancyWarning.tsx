import { AlertTriangle } from 'lucide-react'

interface DataDiscrepancyWarningProps {
  coordinateDiscrepancy?: number
  poiDiscrepancy?: number
}

export function DataDiscrepancyWarning({ 
  coordinateDiscrepancy, 
  poiDiscrepancy 
}: DataDiscrepancyWarningProps) {
  if (!coordinateDiscrepancy && !poiDiscrepancy) return null
  
  const hasLargeDiscrepancy = 
    (coordinateDiscrepancy && coordinateDiscrepancy > 50) ||
    (poiDiscrepancy && poiDiscrepancy > 50)
  
  return (
    <div className={`p-4 rounded-lg border ${
      hasLargeDiscrepancy 
        ? 'bg-red-50 border-red-200' 
        : 'bg-yellow-50 border-yellow-200'
    }`}>
      <div className="flex items-start gap-3">
        <AlertTriangle className={`h-5 w-5 flex-shrink-0 mt-0.5 ${
          hasLargeDiscrepancy ? 'text-red-600' : 'text-yellow-600'
        }`} />
        <div className="flex-1">
          <h4 className={`text-sm font-semibold mb-2 ${
            hasLargeDiscrepancy ? 'text-red-900' : 'text-yellow-900'
          }`}>
            Data Discrepancy Detected
          </h4>
          <div className="space-y-1">
            {coordinateDiscrepancy && (
              <p className="text-sm text-gray-700">
                • Coordinates differ by <span className="font-semibold">{coordinateDiscrepancy.toFixed(0)}m</span> between OpenStreetMap and Google Places
              </p>
            )}
            {poiDiscrepancy && (
              <p className="text-sm text-gray-700">
                • POI counts differ by <span className="font-semibold">{poiDiscrepancy.toFixed(0)}%</span> between data sources
              </p>
            )}
          </div>
          <p className="text-xs text-gray-600 mt-3 italic">
            ℹ️ Using highest quality data from each source. Google coordinates are prioritized for accuracy.
          </p>
        </div>
      </div>
    </div>
  )
}
