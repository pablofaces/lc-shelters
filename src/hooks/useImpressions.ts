/**
 * Hook for fetching and managing impression calculations
 */

import { useQuery } from '@tanstack/react-query';
import { calculateBusStopImpressions } from '@/services/ImpressionCalculationService';
import type { Month } from '@/types/tourism';

/**
 * Fetch impressions for a single bus stop
 */
export function useImpressions(stopId: string, month?: Month) {
  return useQuery({
    queryKey: ['impressions', stopId, month],
    queryFn: () => calculateBusStopImpressions(stopId, month),
    enabled: !!stopId,
    staleTime: 1000 * 60 * 30, // 30 minutes
    retry: 1
  });
}

/**
 * Fetch impressions for multiple stops
 */
export function useBulkImpressions(stopIds: string[], month?: Month) {
  return useQuery({
    queryKey: ['impressions-bulk', stopIds, month],
    queryFn: async () => {
      const results = new Map();
      
      // Fetch in parallel
      await Promise.all(
        stopIds.map(async (stopId) => {
          const impressions = await calculateBusStopImpressions(stopId, month);
          if (impressions) {
            results.set(stopId, impressions);
          }
        })
      );
      
      return results;
    },
    enabled: stopIds.length > 0,
    staleTime: 1000 * 60 * 30, // 30 minutes
    retry: 1
  });
}
