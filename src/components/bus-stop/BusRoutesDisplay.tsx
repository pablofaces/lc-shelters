import { Badge } from '@/components/ui/badge'
import { Bus } from 'lucide-react'

interface BusRoute {
  ref?: string
  name?: string
  operator?: string
  network?: string
  from?: string
  to?: string
}

interface BusRoutesDisplayProps {
  routes: BusRoute[]
}

export function BusRoutesDisplay({ routes }: BusRoutesDisplayProps) {
  if (!routes || routes.length === 0) {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <Bus className="h-4 w-4" />
        <p className="text-sm">No bus routes data available</p>
      </div>
    )
  }
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Bus className="h-5 w-5 text-blue-600" />
        <h4 className="text-sm font-semibold">Bus Routes Serving This Stop</h4>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {routes.map((route, i) => (
          <div key={i} className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3 hover:shadow-md transition-shadow">
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-blue-600 text-white text-base font-bold px-3 py-1">
                {route.ref || route.name || `Route ${i + 1}`}
              </Badge>
              {route.name && route.ref && (
                <span className="text-sm font-medium text-gray-700">{route.name}</span>
              )}
            </div>
            {(route.from || route.to) && (
              <div className="flex items-center gap-1 text-xs text-gray-600 mb-1">
                <span className="font-medium">{route.from || '?'}</span>
                <span>→</span>
                <span className="font-medium">{route.to || '?'}</span>
              </div>
            )}
            {route.operator && (
              <p className="text-xs text-gray-500">
                <span className="font-medium">Operator:</span> {route.operator}
              </p>
            )}
            {route.network && (
              <p className="text-xs text-gray-500">
                <span className="font-medium">Network:</span> {route.network}
              </p>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-500 italic">
        Route data from OpenStreetMap
      </p>
    </div>
  )
}
