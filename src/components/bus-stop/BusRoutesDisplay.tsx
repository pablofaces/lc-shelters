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
  routes: (BusRoute | string)[]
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
  
  // Normalize routes to handle both string arrays and route objects
  const normalizedRoutes = routes.map((route, i) => {
    if (typeof route === 'string') {
      return { ref: route }
    }
    return route
  })
  
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Bus className="h-5 w-5 text-blue-600" />
        <h4 className="text-sm font-semibold">Bus Routes Serving This Stop ({normalizedRoutes.length})</h4>
      </div>
      <div className="flex flex-wrap gap-2">
        {normalizedRoutes.map((route, i) => (
          <Badge 
            key={i} 
            className="bg-blue-600 hover:bg-blue-700 text-white text-base font-bold px-4 py-2 cursor-default"
          >
            {route.ref || route.name || `Route ${i + 1}`}
          </Badge>
        ))}
      </div>
      {normalizedRoutes.some(r => r.from || r.to || r.operator || r.network) && (
        <div className="mt-4 space-y-2">
          {normalizedRoutes.filter(r => r.from || r.to || r.operator || r.network).map((route, i) => (
            <div key={i} className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <Badge className="bg-blue-600 text-white text-sm font-bold px-2 py-1">
                  {route.ref || route.name}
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
      )}
      <p className="text-xs text-gray-500 italic">
        Route data from Transport Malta
      </p>
    </div>
  )
}
