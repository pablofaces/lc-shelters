import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Clock, TrendingUp, TrendingDown } from 'lucide-react'
import { useHourlyPredictions, useTemporalAdjustment } from '@/hooks/useTemporalFlow'
import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { TemporalFlowService } from '@/services/TemporalFlowService'

interface HourlyFlowCardProps {
  baseFlow: number
  date?: Date
  category?: string
}

export function HourlyFlowCard({ baseFlow, date = new Date(), category = 'all' }: HourlyFlowCardProps) {
  const { data: predictions, isLoading } = useHourlyPredictions(baseFlow, date, category)
  const { data: currentAdjustment } = useTemporalAdjustment(new Date(), category)

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Hourly Traffic Patterns
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!predictions || predictions.length === 0) {
    return null
  }

  // Find peak and off-peak hours
  const peakHours = predictions.filter(p => p.multiplier > 1.5)
  const offPeakHours = predictions.filter(p => p.multiplier < 0.7)
  const maxFlow = Math.max(...predictions.map(p => p.adjusted_flow))

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Hourly Traffic Patterns
          </CardTitle>
          {currentAdjustment && (
            <Badge variant="outline">
              Current: {TemporalFlowService.formatAdjustment(currentAdjustment)}
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Predicted traffic flow by hour of day
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Hourly Chart */}
        <div className="space-y-2">
          {predictions.map((prediction) => {
            const percentage = (prediction.adjusted_flow / maxFlow) * 100
            const isPeak = prediction.multiplier > 1.5
            const isOffPeak = prediction.multiplier < 0.7
            const isCurrent = new Date().getHours() === prediction.hour

            return (
              <div key={prediction.hour} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className={`font-medium ${isCurrent ? 'text-primary' : 'text-muted-foreground'}`}>
                    {prediction.hour.toString().padStart(2, '0')}:00
                    {isCurrent && ' (now)'}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">
                      {prediction.adjusted_flow.toLocaleString()}
                    </span>
                    {isPeak && <TrendingUp className="h-3 w-3 text-orange-500" />}
                    {isOffPeak && <TrendingDown className="h-3 w-3 text-blue-500" />}
                  </div>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      isPeak ? 'bg-orange-500' :
                      isOffPeak ? 'bg-blue-500' :
                      isCurrent ? 'bg-primary' :
                      'bg-gray-400'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* Peak Hours Summary */}
        {peakHours.length > 0 && (
          <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
            <h4 className="font-semibold text-sm text-orange-900 mb-2 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Peak Hours
            </h4>
            <div className="flex flex-wrap gap-2">
              {peakHours.map((p) => (
                <Badge key={p.hour} variant="outline" className="bg-white">
                  {p.hour.toString().padStart(2, '0')}:00 
                  <span className="ml-1 text-orange-600">
                    ({p.adjusted_flow.toLocaleString()})
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Off-Peak Hours Summary */}
        {offPeakHours.length > 0 && (
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
            <h4 className="font-semibold text-sm text-blue-900 mb-2 flex items-center gap-2">
              <TrendingDown className="h-4 w-4" />
              Off-Peak Hours
            </h4>
            <div className="flex flex-wrap gap-2">
              {offPeakHours.map((p) => (
                <Badge key={p.hour} variant="outline" className="bg-white">
                  {p.hour.toString().padStart(2, '0')}:00
                  <span className="ml-1 text-blue-600">
                    ({p.adjusted_flow.toLocaleString()})
                  </span>
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2 border-t">
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-orange-500" />
            <span>Peak (1.5x+)</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-gray-400" />
            <span>Normal</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-blue-500" />
            <span>Off-Peak (0.7x-)</span>
          </div>
        </div>

        {/* Data Source */}
        <div className="text-xs text-muted-foreground">
          Based on Malta traffic patterns • Updated daily
        </div>
      </CardContent>
    </Card>
  )
}
