/**
 * useTemporalFlow Hook
 * 
 * React hook for accessing temporal flow calculations
 */

import { useQuery } from '@tanstack/react-query'
import { TemporalFlowService, type TemporalAdjustment, type HourlyPrediction } from '@/services/TemporalFlowService'

/**
 * Get temporal adjustment for a specific datetime
 */
export function useTemporalAdjustment(datetime: Date = new Date(), category: string = 'all') {
  return useQuery({
    queryKey: ['temporal-adjustment', datetime.toISOString(), category],
    queryFn: () => TemporalFlowService.calculateTemporalAdjustment(datetime, category),
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Get current temporal multiplier
 */
export function useCurrentMultiplier(category: string = 'all') {
  return useQuery({
    queryKey: ['current-multiplier', category],
    queryFn: () => TemporalFlowService.getCurrentMultiplier(category),
    staleTime: 1 * 60 * 1000, // 1 minute
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  })
}

/**
 * Generate hourly predictions for a 24-hour period
 */
export function useHourlyPredictions(
  baseFlow: number,
  startDate: Date = new Date(),
  category: string = 'all'
) {
  return useQuery({
    queryKey: ['hourly-predictions', baseFlow, startDate.toDateString(), category],
    queryFn: () => TemporalFlowService.generateHourlyPredictions(baseFlow, startDate, category),
    enabled: baseFlow > 0,
    staleTime: 30 * 60 * 1000, // 30 minutes
  })
}

/**
 * Get all temporal patterns
 */
export function useTemporalPatterns() {
  return useQuery({
    queryKey: ['temporal-patterns'],
    queryFn: () => TemporalFlowService.getAllPatterns(),
    staleTime: 60 * 60 * 1000, // 1 hour
  })
}

/**
 * Get patterns by type
 */
export function usePatternsByType(
  patternType: 'hour_of_day' | 'day_of_week' | 'month_of_year',
  category: string = 'all'
) {
  return useQuery({
    queryKey: ['temporal-patterns', patternType, category],
    queryFn: () => TemporalFlowService.getPatternsByType(patternType, category),
    staleTime: 60 * 60 * 1000, // 1 hour
  })
}

/**
 * Get peak hours for a given day
 */
export function usePeakHours(date: Date = new Date(), category: string = 'all') {
  return useQuery({
    queryKey: ['peak-hours', date.toDateString(), category],
    queryFn: () => TemporalFlowService.getPeakHours(date, category),
    staleTime: 60 * 60 * 1000, // 1 hour
  })
}

/**
 * Get off-peak hours for a given day
 */
export function useOffPeakHours(date: Date = new Date(), category: string = 'all') {
  return useQuery({
    queryKey: ['off-peak-hours', date.toDateString(), category],
    queryFn: () => TemporalFlowService.getOffPeakHours(date, category),
    staleTime: 60 * 60 * 1000, // 1 hour
  })
}

/**
 * Get current traffic period (peak/off-peak/normal)
 */
export function useTrafficPeriod(datetime: Date = new Date()) {
  return useQuery({
    queryKey: ['traffic-period', datetime.toISOString()],
    queryFn: () => TemporalFlowService.getTrafficPeriod(datetime),
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  })
}
