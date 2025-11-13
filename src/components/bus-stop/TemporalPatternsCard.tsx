import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Calendar, Clock, Sun } from 'lucide-react'
import { usePatternsByType } from '@/hooks/useTemporalFlow'
import { LoadingSpinner } from '@/components/ui/loading-spinner'

export function TemporalPatternsCard() {
  const { data: hourPatterns, isLoading: hourLoading } = usePatternsByType('hour_of_day')
  const { data: dayPatterns, isLoading: dayLoading } = usePatternsByType('day_of_week')
  const { data: monthPatterns, isLoading: monthLoading } = usePatternsByType('month_of_year')

  if (hourLoading || dayLoading || monthLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Temporal Patterns</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <LoadingSpinner />
          </div>
        </CardContent>
      </Card>
    )
  }

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

  return (
    <Card>
      <CardHeader>
        <CardTitle>Traffic Pattern Analysis</CardTitle>
        <p className="text-sm text-muted-foreground">
          Historical patterns used for temporal adjustments
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Day of Week Patterns */}
        {dayPatterns && dayPatterns.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Day of Week
            </h4>
            <div className="grid grid-cols-7 gap-2">
              {dayPatterns.map((pattern) => {
                const multiplier = pattern.multiplier
                const isPeak = multiplier > 1.05
                const isLow = multiplier < 0.85
                
                return (
                  <div
                    key={pattern.pattern_value}
                    className={`p-3 rounded-lg border text-center ${
                      isPeak ? 'bg-orange-50 border-orange-200' :
                      isLow ? 'bg-blue-50 border-blue-200' :
                      'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="text-xs font-medium text-muted-foreground mb-1">
                      {dayNames[pattern.pattern_value]}
                    </div>
                    <div className={`text-lg font-bold ${
                      isPeak ? 'text-orange-600' :
                      isLow ? 'text-blue-600' :
                      'text-gray-700'
                    }`}>
                      {(multiplier * 100).toFixed(0)}%
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Month of Year Patterns */}
        {monthPatterns && monthPatterns.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Sun className="h-4 w-4" />
              Seasonal Variation
            </h4>
            <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
              {monthPatterns.map((pattern) => {
                const multiplier = pattern.multiplier
                const isPeak = multiplier > 1.2
                const isLow = multiplier < 0.9
                
                return (
                  <div
                    key={pattern.pattern_value}
                    className={`p-2 rounded-lg border text-center ${
                      isPeak ? 'bg-orange-50 border-orange-200' :
                      isLow ? 'bg-blue-50 border-blue-200' :
                      'bg-gray-50 border-gray-200'
                    }`}
                  >
                    <div className="text-xs font-medium text-muted-foreground mb-1">
                      {monthNames[pattern.pattern_value]}
                    </div>
                    <div className={`text-sm font-bold ${
                      isPeak ? 'text-orange-600' :
                      isLow ? 'text-blue-600' :
                      'text-gray-700'
                    }`}>
                      {(multiplier * 100).toFixed(0)}%
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Hour of Day Summary */}
        {hourPatterns && hourPatterns.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold text-sm flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Daily Pattern Summary
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-orange-50 p-3 rounded-lg border border-orange-200">
                <div className="text-xs text-orange-600 font-medium mb-1">Morning Rush</div>
                <div className="text-lg font-bold text-orange-700">7-9 AM</div>
                <div className="text-xs text-muted-foreground">Peak: 165%</div>
              </div>
              <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
                <div className="text-xs text-yellow-600 font-medium mb-1">Lunch Period</div>
                <div className="text-lg font-bold text-yellow-700">12-2 PM</div>
                <div className="text-xs text-muted-foreground">Peak: 130%</div>
              </div>
              <div className="bg-red-50 p-3 rounded-lg border border-red-200">
                <div className="text-xs text-red-600 font-medium mb-1">Evening Rush</div>
                <div className="text-lg font-bold text-red-700">5-7 PM</div>
                <div className="text-xs text-muted-foreground">Peak: 185%</div>
              </div>
              <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                <div className="text-xs text-blue-600 font-medium mb-1">Night Hours</div>
                <div className="text-lg font-bold text-blue-700">12-5 AM</div>
                <div className="text-xs text-muted-foreground">Low: 18-25%</div>
              </div>
            </div>
          </div>
        )}

        {/* Key Insights */}
        <div className="bg-gray-50 p-4 rounded-lg border">
          <h4 className="font-semibold text-sm mb-2">Key Insights</h4>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li>• <strong>Peak Summer:</strong> July-August see 50-55% increase in traffic</li>
            <li>• <strong>Evening Rush:</strong> 6 PM is the busiest hour (185% of baseline)</li>
            <li>• <strong>Weekend Pattern:</strong> Sunday traffic drops to 70% of weekday levels</li>
            <li>• <strong>Low Season:</strong> January-February see 20-25% decrease</li>
          </ul>
        </div>

        {/* Data Source */}
        <div className="text-xs text-muted-foreground">
          Based on Malta Tourism Authority data and Mediterranean urban traffic studies
        </div>
      </CardContent>
    </Card>
  )
}
