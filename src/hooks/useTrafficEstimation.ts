// =====================================================
// TRAFFIC ESTIMATION HOOKS
// =====================================================
// React hooks for unified traffic estimation and validation
// =====================================================

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UnifiedTrafficEstimationService } from '../services/UnifiedTrafficEstimationService';
import { TrafficValidationService } from '../services/TrafficValidationService';
import { supabase } from '@/integrations/supabase/client';
import type { TrafficEstimationParams, TrafficEstimate } from '../services/UnifiedTrafficEstimationService';
import type { ValidationReport, TrafficMetrics } from '../services/TrafficValidationService';

const estimationService = new UnifiedTrafficEstimationService();
const validationService = new TrafficValidationService();

/**
 * Hook to estimate traffic for a bus stop using unified model
 */
export function useTrafficEstimation(params: TrafficEstimationParams | undefined) {
  return useQuery({
    queryKey: ['traffic-estimation', params?.busStopId],
    queryFn: async () => {
      if (!params) throw new Error('No parameters provided');
      return estimationService.estimateTraffic(params);
    },
    enabled: !!params?.busStopId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Hook to validate traffic metrics
 */
export function useTrafficValidation(
  busStopId: string | undefined,
  metrics: TrafficMetrics | undefined,
  locality: string | undefined,
  poiCount: number = 0
) {
  return useQuery({
    queryKey: ['traffic-validation', busStopId, metrics],
    queryFn: async () => {
      if (!busStopId || !metrics || !locality) {
        throw new Error('Missing required parameters');
      }
      return validationService.validateBusStopMetrics(
        busStopId,
        metrics,
        locality,
        poiCount
      );
    },
    enabled: !!(busStopId && metrics && locality),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Hook to get tourism seasonal data
 */
export function useTourismSeasonalData(month?: number, year?: number) {
  return useQuery({
    queryKey: ['tourism-seasonal-data', month, year],
    queryFn: async () => {
      const currentMonth = month || new Date().getMonth() + 1;
      const currentYear = year || new Date().getFullYear();
      
      const { data, error } = await supabase
        .from('tourism_seasonal_data')
        .select('*')
        .eq('month', currentMonth)
        .eq('year', currentYear)
        .maybeSingle();
      
      if (error) throw error;
      return data || null;
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

/**
 * Hook to get Malta locality configuration
 */
export function useMaltaLocalityConfig(localityName: string | undefined) {
  return useQuery({
    queryKey: ['malta-locality-config', localityName],
    queryFn: async () => {
      if (!localityName) throw new Error('No locality name provided');
      
      const { data, error } = await supabase
        .from('malta_locality_config')
        .select('*')
        .eq('locality_name', localityName)
        .single();
      
      if (error) throw error;
      return data;
    },
    enabled: !!localityName,
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

/**
 * Hook to get POI traffic configuration
 */
export function usePOITrafficConfig(poiType?: string) {
  return useQuery({
    queryKey: ['poi-traffic-config', poiType],
    queryFn: async () => {
      let query = supabase.from('poi_traffic_config').select('*');
      
      if (poiType) {
        query = query.eq('poi_type', poiType);
        const { data, error } = await query.single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await query;
        if (error) throw error;
        return data;
      }
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

/**
 * Hook to get traffic estimates history
 */
export function useTrafficEstimatesHistory(
  busStopId: string | undefined,
  days: number = 30
) {
  return useQuery({
    queryKey: ['traffic-estimates-history', busStopId, days],
    queryFn: async () => {
      if (!busStopId) throw new Error('No bus stop ID provided');
      
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      
      const { data, error } = await supabase
        .from('traffic_estimates_history')
        .select('*')
        .eq('stop_id', busStopId)
        .gte('estimate_date', startDate.toISOString().split('T')[0])
        .order('estimate_date', { ascending: true });
      
      if (error) throw error;
      return data;
    },
    enabled: !!busStopId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * Mutation to save traffic estimate
 */
export function useSaveTrafficEstimate() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({
      busStopId,
      estimate
    }: {
      busStopId: string;
      estimate: TrafficEstimate;
    }) => {
      // Update traffic_impression_data
      const { data: trafficData, error: trafficError } = await supabase
        .from('traffic_impression_data')
        .upsert({
          stop_id: busStopId,
          vehicular_traffic: estimate.vehicular_traffic,
          pedestrian_footfall: estimate.pedestrian_footfall,
          daily_passengers: estimate.daily_passengers,
          estimation_method: estimate.estimation_method,
          tier1_speed_contribution: estimate.breakdown.tier1_speed,
          tier2_tourism_contribution: estimate.breakdown.tier2_tourism,
          tier3_poi_contribution: estimate.breakdown.tier3_poi,
          tier4_locality_contribution: estimate.breakdown.tier4_locality,
          data_quality_score: estimate.confidence,
          traffic_data_source: 'unified_estimation',
          updated_at: new Date().toISOString()
        }, { onConflict: 'stop_id' })
        .select()
        .single();
      
      if (trafficError) throw trafficError;
      
      // Save to history
      const { error: historyError } = await supabase
        .from('traffic_estimates_history')
        .insert({
          stop_id: busStopId,
          estimate_date: new Date().toISOString().split('T')[0],
          vehicular_traffic: estimate.vehicular_traffic,
          pedestrian_footfall: estimate.pedestrian_footfall,
          daily_passengers: estimate.daily_passengers,
          confidence: estimate.confidence,
          estimation_method: estimate.estimation_method
        });
      
      if (historyError && historyError.code !== '23505') { // Ignore duplicate key errors
        console.error('Error saving to history:', historyError);
      }
      
      return trafficData;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['traffic-impression-data', data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ['traffic-estimates-history', data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ['commercial-viability', data.stop_id] });
    },
  });
}

/**
 * Hook to get all Malta localities
 */
export function useMaltaLocalities() {
  return useQuery({
    queryKey: ['malta-localities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('malta_locality_config')
        .select('*')
        .order('locality_name');
      
      if (error) throw error;
      return data;
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

/**
 * Hook to get tourism data for all months (for charts)
 */
export function useTourismSeasonalDataAll(year?: number) {
  return useQuery({
    queryKey: ['tourism-seasonal-data-all', year],
    queryFn: async () => {
      const currentYear = year || new Date().getFullYear();
      
      const { data, error } = await supabase
        .from('tourism_seasonal_data')
        .select('*')
        .eq('year', currentYear)
        .order('month');
      
      if (error) throw error;
      return data;
    },
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}
