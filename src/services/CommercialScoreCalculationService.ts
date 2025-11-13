import { supabase } from '@/integrations/supabase/client';
import { CALCULATION_CONSTANTS } from '@/config/calculation-constants';
import { ValidationService } from './ValidationService';
import { ConfidenceScoreService } from './ConfidenceScoreService';
import { NSOCSVImportService } from './NSOCSVImportService';

/**
 * Service to automatically calculate and populate commercial scores
 * after OSM enrichment completes
 */
export class CommercialScoreCalculationService {
  /**
   * Calculate and save all commercial scores for a bus stop
   */
  static async calculateScores(busStopId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      console.log(`Calculating commercial scores for bus stop: ${busStopId}`);

      // Step 1: Get all required data
      const data = await this.fetchRequiredData(busStopId);
      
      if (!data) {
        return { success: false, error: 'Missing required data for calculation' };
      }

      // Step 2: Calculate and save infrastructure scores
      await this.saveInfrastructureData(busStopId, data);

      // Step 3: Calculate and save commercial viability
      await this.saveCommercialViability(busStopId, data);

      // Step 4: Calculate and save commercial context
      await this.saveCommercialContext(busStopId, data);

      console.log('✓ Commercial scores calculated successfully');
      return { success: true };
    } catch (error) {
      console.error('Failed to calculate commercial scores:', error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }

  /**
   * Fetch all required data for calculations
   */
  private static async fetchRequiredData(busStopId: string) {
    // Get bus stop basic info
    const { data: busStop } = await supabase
      .from('bus_stop_refs')
      .select('id, tenant_id, street_name, locality')
      .eq('id', busStopId)
      .single();

    if (!busStop) return null;

    // Get NSO data for locality
    let nsoData = null;
    if (busStop.locality) {
      try {
        nsoData = await NSOCSVImportService.getDataForLocality(busStop.locality);
      } catch (error) {
        console.warn('Failed to fetch NSO data:', error);
      }
    }

    // Get OSM enrichment data
    const { data: osmData } = await supabase
      .from('osm_enrichment_data')
      .select('*')
      .eq('site_id', busStopId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // Get location intelligence
    const { data: locationIntel } = await supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('site_id', busStopId)
      .maybeSingle();

    // Get traffic data
    const { data: trafficData } = await supabase
      .from('traffic_impression_data')
      .select('*')
      .eq('stop_id', busStopId)
      .maybeSingle();

    // Get passenger data
    const { data: passengerData } = await supabase
      .from('bus_stop_passenger_data')
      .select('passenger_count')
      .eq('bus_stop_id', busStopId)
      .maybeSingle();

    return {
      busStop,
      osmData,
      locationIntel,
      trafficData,
      passengerData,
      nsoData
    };
  }

  /**
   * Save infrastructure data
   */
  private static async saveInfrastructureData(busStopId: string, data: any) {
    if (!data.osmData) return;

    const { error } = await supabase
      .from('stop_infrastructure')
      .upsert({
        stop_id: busStopId,
        tenant_id: data.busStop.tenant_id,
        road_type: data.osmData.road_type,
        road_type_source: 'osm',
        road_name: data.osmData.road_name,
        lane_count: data.osmData.lanes,
        lane_count_source: data.osmData.lanes ? 'osm' : null,
        has_lighting: data.osmData.has_lighting,
        speed_limit_kmh: data.osmData.speed_limit,
        updated_at: new Date().toISOString()
      }, { onConflict: 'stop_id' });

    if (error) {
      console.error('Failed to save infrastructure data:', error);
      throw error;
    }
  }

  /**
   * Calculate and save commercial viability
   */
  private static async saveCommercialViability(busStopId: string, data: any) {
    if (!data.locationIntel || !data.trafficData) {
      console.warn('Missing location intelligence or traffic data for commercial viability');
      return;
    }

    const dailyPassengers = data.passengerData?.passenger_count 
      ? data.passengerData.passenger_count / 30 
      : CALCULATION_CONSTANTS.MIN_DAILY_PEDESTRIANS;

    // Calculate impressions
    const busImpressions = dailyPassengers * CALCULATION_CONSTANTS.BUS_PASSENGER_MULTIPLIER;
    const vehicularImpressions = (data.trafficData.vehicular_traffic || 0) * CALCULATION_CONSTANTS.VIEW_RATE;
    const pedestrianImpressions = (data.trafficData.pedestrian_footfall || 0) * CALCULATION_CONSTANTS.VIEW_RATE;
    const totalDaily = busImpressions + vehicularImpressions + pedestrianImpressions;
    const totalMonthly = totalDaily * 30.44;

    // Calculate multipliers
    const commercialMultiplier = (data.locationIntel.commercial_intensity / 100) * 1.5 + 0.5;
    const infrastructureMultiplier = data.infrastructureScore 
      ? (data.infrastructureScore / 100) * 0.5 + 0.5 
      : 0.85;

    // Calculate CPM and revenue
    const baseCPM = CALCULATION_CONSTANTS.BASE_CPM;
    const calculatedCPM = baseCPM * commercialMultiplier * infrastructureMultiplier;
    
    // Validate CPM
    const cpmValidation = ValidationService.validateCPM(calculatedCPM);
    const finalCPM = cpmValidation.value;
    const monthlyRate = (totalMonthly / 1000) * finalCPM;
    const annualRevenue = monthlyRate * 12;

    // Calculate viability score
    const calculatedViability = Math.max(50, Math.min(100, data.locationIntel.commercial_intensity));
    const viabilityValidation = ValidationService.validateScore(calculatedViability, 'Viability Score');
    const viabilityScore = viabilityValidation.value;

    // Determine risk and action
    const riskAssessment = 
      data.locationIntel.commercial_intensity >= CALCULATION_CONSTANTS.VIABILITY_SCORE.EXCELLENT ? 'low' :
      data.locationIntel.commercial_intensity >= CALCULATION_CONSTANTS.VIABILITY_SCORE.GOOD ? 'medium' : 'high';

    const recommendedAction = 
      data.locationIntel.commercial_intensity >= CALCULATION_CONSTANTS.COMMERCIAL_INTENSITY.HIGH ? 'proceed' :
      data.locationIntel.commercial_intensity >= CALCULATION_CONSTANTS.VIABILITY_SCORE.FAIR ? 'review' : 'avoid';
    
    // Calculate confidence score (now includes NSO data!)
    const confidence = ConfidenceScoreService.calculateConfidence(
      {
        hasOSMData: !!data.osmData,
        hasGoogleData: false,
        hasNSOData: !!data.nsoData,
        hasTrafficData: !!data.trafficData,
        hasBusPassengerData: !!data.passengerData,
        hasInfrastructureData: false
      },
      {
        trafficUpdated: data.trafficData?.updated_at ? new Date(data.trafficData.updated_at) : undefined,
        busPassengerUpdated: data.passengerData?.updated_at ? new Date(data.passengerData.updated_at) : undefined,
        nsoUpdated: data.nsoData?.last_updated ? new Date(data.nsoData.last_updated) : undefined
      }
    );

    const { error } = await supabase
      .from('commercial_viability')
      .upsert({
        stop_id: busStopId,
        bus_passenger_daily_impressions: Math.round(busImpressions),
        vehicular_daily_impressions: Math.round(vehicularImpressions),
        pedestrian_daily_impressions: Math.round(pedestrianImpressions),
        total_daily_impressions: Math.round(totalDaily),
        total_monthly_impressions: Math.round(totalMonthly),
        base_cpm: baseCPM,
        commercial_multiplier: commercialMultiplier,
        infrastructure_multiplier: infrastructureMultiplier,
        final_cpm: finalCPM,
        recommended_monthly_rate: monthlyRate,
        annual_revenue_potential: annualRevenue,
        overall_viability_score: viabilityScore,
        risk_assessment: riskAssessment,
        roi_estimate: 245,
        recommended_action: recommendedAction,
        confidence_score: confidence.score,
        calculation_date: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'stop_id' });

    if (error) {
      console.error('Failed to save commercial viability:', error);
      throw error;
    }
  }

  /**
   * Calculate and save commercial context
   */
  private static async saveCommercialContext(busStopId: string, data: any) {
    if (!data.osmData?.poi_counts_500m || !data.locationIntel) {
      console.warn('Missing POI data for commercial context');
      return;
    }

    const pois = data.osmData.poi_counts_500m;
    
    // Calculate total POIs
    const totalPois = 
      (pois.retail || 0) +
      (pois.restaurants || 0) +
      (pois.hotels || 0) +
      (pois.cafes || 0) +
      (pois.transit || 0) +
      (pois.healthcare || 0) +
      (pois.parking || 0) +
      (pois.banks || 0) +
      (pois.offices || 0) +
      (pois.schools || 0) +
      (pois.entertainment || 0);

    // Calculate proximity scores (POI count * weight, capped at 100)
    const retailScore = Math.min(CALCULATION_CONSTANTS.MAX_COMMERCIAL_INTENSITY, (pois.retail || 0) * 4);
    const diningScore = Math.min(CALCULATION_CONSTANTS.MAX_COMMERCIAL_INTENSITY, ((pois.restaurants || 0) + (pois.cafes || 0)) * 5);

    // Determine competition level
    const competitionLevel = 
      data.locationIntel.commercial_intensity >= CALCULATION_CONSTANTS.COMMERCIAL_INTENSITY.HIGH ? 'high' :
      data.locationIntel.commercial_intensity >= CALCULATION_CONSTANTS.COMMERCIAL_INTENSITY.MEDIUM ? 'medium' : 'low';

    const { error } = await supabase
      .from('commercial_context_scores')
      .upsert({
        stop_id: busStopId,
        total_pois: totalPois,
        commercial_score: data.locationIntel.commercial_intensity,
        competition_level: competitionLevel,
        footfall_potential: data.trafficData?.pedestrian_footfall || 0,
        pois_by_type: pois,
        retail_proximity_score: retailScore,
        dining_proximity_score: diningScore,
        business_hours_score: 80,
        peak_flow_times: ['12:00', '13:00', '18:00', '19:00'],
        overall_commercial_score: data.locationIntel.commercial_intensity,
        restaurants_500m: pois.restaurants || 0,
        retail_500m: pois.retail || 0,
        hotels_500m: pois.hotels || 0,
        analysis_date: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }, { onConflict: 'stop_id' });

    if (error) {
      console.error('Failed to save commercial context:', error);
      throw error;
    }
  }
}
