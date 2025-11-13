/**
 * Impression Calculation Service
 * Fetches data and calculates impressions for bus stops
 */

import { supabase } from '@/integrations/supabase/client';
import { 
  calculateCompleteStopImpressions,
  getMappedLocalityName,
  type CompleteImpressionBreakdown 
} from '@/calculations/stop-impressions-complete';
import type { LocalityTourismData, Month } from '@/types/tourism';

interface BusStopWithEnrichment {
  id: string;
  street_name: string;
  locality: string;
  lat: number;
  lng: number;
  annual_passengers?: number;
  osm_data?: any;
  tomtom_data?: any;
  google_data?: any;
}

/**
 * Fetch complete bus stop data with all enrichments
 */
export async function fetchBusStopWithEnrichments(
  stopId: string
): Promise<BusStopWithEnrichment | null> {
  // Get bus stop basic data (without annual_passengers for now since column might not exist)
  const { data: stop, error: stopError } = await supabase
    .from('bus_stop_refs')
    .select('id, street_name, locality, lat, lng')
    .eq('id', stopId)
    .single();
  
  if (stopError || !stop) {
    console.error('[ImpressionService] Error fetching stop:', stopError);
    return null;
  }
  
  console.log('[ImpressionService] Fetched stop:', stop.street_name, stop.locality);
  
  // Get OSM enrichment data (latest)
  const { data: osmData } = await supabase
    .from('osm_enrichment_data')
    .select('*')
    .eq('site_id', stopId)
    .order('query_timestamp', { ascending: false })
    .limit(1)
    .maybeSingle();
  
  // Get TomTom traffic data (latest completed job)
  const { data: tomtomData } = await supabase
    .from('tomtom_traffic_jobs')
    .select('response_data')
    .eq('site_id', stopId)
    .eq('job_status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  
  // Get Google Places data
  const { data: googleData } = await supabase
    .from('bus_stop_refs')
    .select('google_place_id, google_rating, google_reviews_count')
    .eq('id', stopId)
    .single();
  
  // Fetch real passenger data
  const { data: passengerData } = await supabase
    .from('bus_stop_passenger_data')
    .select('passenger_count, year, month')
    .eq('bus_stop_id', stopId)
    .gte('year', 2022);
  
  // Calculate annual passengers from monthly data
  let annual_passengers: number | undefined;
  if (passengerData && passengerData.length > 0) {
    // Calculate average monthly passengers
    const avgMonthly = passengerData.reduce((sum, r) => sum + r.passenger_count, 0) / passengerData.length;
    // Extrapolate to annual
    annual_passengers = Math.round(avgMonthly * 12);
    console.log('[ImpressionService] Calculated annual passengers:', annual_passengers, 'from', passengerData.length, 'months');
  } else {
    console.log('[ImpressionService] No passenger data available for stop:', stopId);
  }
  
  const result = {
    ...stop,
    annual_passengers,
    osm_data: osmData ? {
      road_name: osmData.road_name,
      road_type: osmData.road_type,
      speed_limit: osmData.speed_limit,
      lanes: osmData.lanes,
      has_sidewalk: osmData.has_sidewalk,
      has_lighting: osmData.has_lighting,
      poi_counts_250m: osmData.poi_counts_250m,
      buildings: osmData.buildings
    } : undefined,
    tomtom_data: tomtomData?.response_data ? {
      avg_daily_vehicles: tomtomData.response_data.avg_daily_vehicles,
      traffic_density: tomtomData.response_data.traffic_density
    } : undefined,
    google_data: googleData ? {
      place_id: googleData.google_place_id,
      rating: googleData.google_rating,
      nearby_pois: googleData.google_reviews_count
    } : undefined
  };
  
  console.log('[ImpressionService] Returning stop with OSM:', !!osmData);
  return result;
}

/**
 * Fetch monthly passenger data for a stop
 */
export async function fetchMonthlyPassengerData(
  stopId: string,
  year?: number
): Promise<{ month: number; passengers: number; year: number }[]> {
  const query = supabase
    .from('bus_stop_passenger_data')
    .select('passenger_count, year, month')
    .eq('bus_stop_id', stopId)
    .order('year', { ascending: false })
    .order('month', { ascending: false });
  
  if (year) {
    query.eq('year', year);
  } else {
    query.gte('year', 2022); // Last 2 years
  }
  
  const { data, error } = await query;
  
  if (error || !data) {
    console.error('[ImpressionService] Error fetching monthly passenger data:', error);
    return [];
  }
  
  return data.map(d => ({
    month: d.month,
    passengers: d.passenger_count,
    year: d.year
  }));
}

/**
 * Fetch locality tourism data with name mapping
 */
export async function fetchLocalityTourismData(
  busStopLocality: string
): Promise<LocalityTourismData | null> {
  console.log('[ImpressionService] Fetching locality data for:', busStopLocality);
  
  // Use locality_name_mapping table to get NSO name
  const { data: mapping } = await supabase
    .from('locality_name_mapping')
    .select('nso_name')
    .eq('bus_stop_name', busStopLocality)
    .maybeSingle();
  
  const nsoName = mapping?.nso_name || busStopLocality;
  console.log('[ImpressionService] Mapped to NSO name:', nsoName);
  
  // Fetch from NSO data using mapped name
  const { data, error } = await supabase
    .from('nso_locality_data')
    .select('*')
    .eq('locality', nsoName)
    .maybeSingle();
  
  if (error) {
    console.error('[ImpressionService] Error fetching locality data:', error);
    return null;
  }
  
  if (!data) {
    console.warn('[ImpressionService] No locality data found for:', nsoName);
    return null;
  }
  
  console.log('[ImpressionService] Successfully fetched locality data');
  return data as LocalityTourismData;
}

/**
 * Calculate impressions for a bus stop
 */
export async function calculateBusStopImpressions(
  stopId: string,
  month?: Month
): Promise<CompleteImpressionBreakdown | null> {
  console.log('[ImpressionService] Calculating impressions for stop:', stopId);
  
  // Fetch stop data
  const stop = await fetchBusStopWithEnrichments(stopId);
  if (!stop) {
    console.error('[ImpressionService] Failed to fetch stop data');
    return null;
  }
  
  // Fetch locality data
  const locality = await fetchLocalityTourismData(stop.locality);
  if (!locality) {
    console.error('[ImpressionService] Failed to fetch locality data');
    return null;
  }
  
  // Calculate impressions
  console.log('[ImpressionService] Calculating with stop and locality data...');
  const result = calculateCompleteStopImpressions(stop, locality, month);
  console.log('[ImpressionService] Result:', result.total, 'impressions');
  return result;
}

/**
 * Calculate impressions for multiple stops (batch)
 */
export async function calculateBulkImpressions(
  stopIds: string[],
  month?: Month
): Promise<Map<string, CompleteImpressionBreakdown>> {
  const results = new Map<string, CompleteImpressionBreakdown>();
  
  // Process in parallel
  const promises = stopIds.map(async (stopId) => {
    const impressions = await calculateBusStopImpressions(stopId, month);
    if (impressions) {
      results.set(stopId, impressions);
    }
  });
  
  await Promise.all(promises);
  
  return results;
}

/**
 * Get impression summary for display
 */
export function getImpressionSummary(impressions: CompleteImpressionBreakdown): {
  total: string;
  confidence: string;
  quality: 'excellent' | 'good' | 'fair' | 'poor';
  breakdown: string;
} {
  const quality = 
    impressions.confidence_score >= 0.9 ? 'excellent' :
    impressions.confidence_score >= 0.7 ? 'good' :
    impressions.confidence_score >= 0.5 ? 'fair' : 'poor';
  
  const breakdown = `${impressions.vehicular_pct.toFixed(0)}% vehicular, ${impressions.pedestrian_pct.toFixed(0)}% pedestrian`;
  
  return {
    total: impressions.total.toLocaleString(),
    confidence: `${(impressions.confidence_score * 100).toFixed(0)}%`,
    quality,
    breakdown
  };
}
