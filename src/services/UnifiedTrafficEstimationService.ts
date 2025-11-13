// =====================================================
// UNIFIED TRAFFIC ESTIMATION SERVICE
// =====================================================
// Extends CPMCalculationService with advanced traffic estimation
// Combines: Speed-based capacity, Tourism seasonality, POI impact, Locality factors
// Malta-specific implementation
// =====================================================

import { supabase } from '@/integrations/supabase/client';
import { CPMCalculationService } from './CPMCalculationService';

export interface TrafficEstimationParams {
  busStopId: string;
  // Optional overrides (if not provided, will be fetched)
  roadSpeed?: number;
  lanes?: number;
  roadType?: string;
  locality?: string;
  tourismScore?: number;
  commercialScore?: number;
}

export interface TrafficEstimate {
  vehicular_traffic: number;
  pedestrian_footfall: number;
  daily_passengers: number;
  breakdown: {
    tier1_speed: number;
    tier2_tourism: number;
    tier3_poi: number;
    tier4_locality: number;
  };
  confidence: number;
  estimation_method: string;
  data_sources: string[];
}

export interface ValidationResult {
  rule: string;
  passed: boolean;
  severity: 'error' | 'warning' | 'info';
  message: string;
  suggestion?: string;
}

/**
 * Unified Traffic Estimation Service
 * Extends existing CPMCalculationService with multi-tier estimation model
 */
export class UnifiedTrafficEstimationService extends CPMCalculationService {
  
  /**
   * Main estimation function - combines all 4 tiers
   */
  async estimateTraffic(params: TrafficEstimationParams): Promise<TrafficEstimate> {
    const { busStopId } = params;
    
    // 1. Gather all required data
    const [
      busStop,
      osmData,
      intelligence,
      passengerData,
      tourismData,
      localityConfig
    ] = await Promise.all([
      this.getBusStopData(busStopId),
      this.getOSMEnrichmentData(busStopId),
      this.getLocationIntelligence(busStopId),
      this.getPassengerData(busStopId),
      this.getCurrentTourismData(),
      this.getLocalityConfig(params.locality || '')
    ]);
    
    // 2. Extract road characteristics from OSM
    const roadData = this.extractRoadCharacteristics(osmData);
    
    // 3. Identify nearby POIs
    const nearbyPOIs = await this.identifyNearbyPOIs(busStopId, osmData);
    
    // 4. Calculate Tier 1: Speed-based capacity (50% weight)
    const tier1Estimate = this.calculateSpeedBasedTraffic(
      roadData.maxspeed || params.roadSpeed || 50,
      roadData.lanes || params.lanes || 2,
      roadData.type || params.roadType || 'secondary',
      busStop?.locality || params.locality || 'default'
    );
    
    // 5. Calculate Tier 2: Tourism adjustment (20% weight)
    const tier2Estimate = this.calculateTourismAdjustment(
      tier1Estimate,
      intelligence?.tourism_score || params.tourismScore || 50,
      tourismData
    );
    
    // 6. Calculate Tier 3: POI impact (20% weight)
    const tier3Impact = await this.calculatePOIImpact(nearbyPOIs);
    
    // 7. Calculate Tier 4: Locality multiplier (10% weight)
    const tier4Estimate = this.calculateLocalityAdjustment(
      tier1Estimate,
      busStop?.locality || params.locality || 'default',
      intelligence?.commercial_intensity || params.commercialScore || 50,
      localityConfig
    );
    
    // 8. Combine all tiers
    const vehicular_traffic = Math.round(
      tier1Estimate * 0.50 +
      tier2Estimate * 0.20 +
      tier3Impact.vehicleContribution * 0.20 +
      tier4Estimate * 0.10
    );
    
    // 9. Estimate pedestrians from bus passengers
    const daily_passengers = passengerData?.averageDaily || 0;
    const pedestrian_footfall = this.estimatePedestrians(
      daily_passengers,
      busStop?.locality || params.locality || 'default',
      nearbyPOIs.length,
      intelligence?.tourism_score || params.tourismScore || 50,
      localityConfig
    );
    
    // 10. Calculate confidence
    const confidence = this.calculateEstimationConfidence({
      hasSpeed: !!roadData.maxspeed,
      hasLanes: !!roadData.lanes,
      hasTourismData: !!tourismData,
      hasPOIData: nearbyPOIs.length > 0,
      hasPassengerData: !!passengerData,
      hasLocalityConfig: !!localityConfig
    });
    
    const dataSources = this.identifyDataSources({
      hasOSM: !!osmData,
      hasPassenger: !!passengerData,
      hasTourism: !!tourismData,
      hasIntelligence: !!intelligence
    });
    
    return {
      vehicular_traffic,
      pedestrian_footfall,
      daily_passengers,
      breakdown: {
        tier1_speed: Math.round(tier1Estimate * 0.50),
        tier2_tourism: Math.round(tier2Estimate * 0.20),
        tier3_poi: Math.round(tier3Impact.vehicleContribution * 0.20),
        tier4_locality: Math.round(tier4Estimate * 0.10)
      },
      confidence,
      estimation_method: 'unified_v2',
      data_sources: dataSources
    };
  }
  
  /**
   * Tier 1: Speed-based capacity calculation using Highway Capacity Manual
   */
  private calculateSpeedBasedTraffic(
    maxspeed: number,
    lanes: number,
    roadType: string,
    locality: string
  ): number {
    // Theoretical capacity per lane (vehicles/hour)
    const theoreticalCapacity = this.getTheoreticalCapacity(maxspeed);
    
    // Apply efficiency factor based on road type
    const efficiency = this.getEfficiencyFactor(roadType);
    const practicalCapacity = theoreticalCapacity * efficiency;
    
    // Apply Malta congestion factor (70% of practical capacity)
    const peakFlowPerLane = practicalCapacity * 0.70;
    
    // Multiply by lanes
    const totalPeakFlow = peakFlowPerLane * lanes;
    
    // Convert to AADT using locality-specific peak percentage
    const peakPercentage = this.getPeakPercentage(locality);
    const aadt = totalPeakFlow / peakPercentage;
    
    return Math.round(aadt);
  }
  
  private getTheoreticalCapacity(maxspeed: number): number {
    if (maxspeed >= 80) return 2200;
    if (maxspeed >= 70) return 2000;
    if (maxspeed >= 60) return 1900;
    if (maxspeed >= 50) return 1600;
    if (maxspeed >= 40) return 1200;
    if (maxspeed >= 30) return 800;
    return 400;
  }
  
  private getEfficiencyFactor(roadType: string): number {
    const factors: Record<string, number> = {
      motorway: 0.85,
      trunk: 0.85,
      primary: 0.80,
      secondary: 0.75,
      tertiary: 0.70,
      residential: 0.65,
      unclassified: 0.70
    };
    return factors[roadType] || 0.70;
  }
  
  private getPeakPercentage(locality: string): number {
    const percentages: Record<string, number> = {
      'Valletta': 0.12,
      'Sliema': 0.11,
      'St. Julian\'s': 0.11,
      'Birkirkara': 0.10,
      'Mosta': 0.09
    };
    return percentages[locality] || 0.10;
  }
  
  /**
   * Tier 2: Tourism seasonality adjustment
   */
  private calculateTourismAdjustment(
    baseTraffic: number,
    tourismScore: number,
    tourismData: any
  ): number {
    const seasonalMultiplier = tourismData?.traffic_multiplier || 1.0;
    const tourismWeight = tourismScore / 100;
    const effectiveFactor = 1.0 + ((seasonalMultiplier - 1.0) * tourismWeight);
    
    return Math.round(baseTraffic * effectiveFactor);
  }
  
  /**
   * Tier 3: POI impact calculation with distance decay
   */
  private async calculatePOIImpact(
    nearbyPOIs: Array<{type: string, distance: number}>
  ): Promise<{ vehicleContribution: number, pedestrianContribution: number }> {
    let vehicleContribution = 0;
    let pedestrianContribution = 0;
    
    for (const poi of nearbyPOIs) {
      const poiConfig = await this.getPOIConfig(poi.type);
      if (!poiConfig) continue;
      
      // Calculate distance decay (exponential)
      const decay = Math.exp(-2 * (poi.distance / poiConfig.impact_radius_meters));
      if (decay < 0.1) continue; // Ignore if impact is less than 10%
      
      // Add contribution
      vehicleContribution += poiConfig.daily_vehicles * decay;
      pedestrianContribution += poiConfig.daily_pedestrians * decay;
    }
    
    return {
      vehicleContribution: Math.round(vehicleContribution),
      pedestrianContribution: Math.round(pedestrianContribution)
    };
  }
  
  /**
   * Tier 4: Locality adjustment
   */
  private calculateLocalityAdjustment(
    baseTraffic: number,
    locality: string,
    commercialScore: number,
    localityConfig: any
  ): number {
    const localityMultiplier = localityConfig?.traffic_multiplier || 1.0;
    const commercialAdjustment = 1.0 + (commercialScore / 100) * 0.2; // ±20% based on commercial score
    
    return Math.round(baseTraffic * localityMultiplier * commercialAdjustment);
  }
  
  /**
   * Estimate pedestrians from bus passengers using locality-specific ratios
   */
  private estimatePedestrians(
    busPassengers: number,
    locality: string,
    poiCount: number,
    tourismScore: number,
    localityConfig: any
  ): number {
    // Base ratio from locality config or defaults
    const baseRatio = localityConfig?.pedestrian_ratio || 3.0;
    
    // POI multiplier
    const poiMultiplier = 1.0 + (poiCount / 50) * 0.5;
    
    // Tourism multiplier
    const tourismMultiplier = 1.0 + (tourismScore / 100) * 0.3;
    
    return Math.round(busPassengers * baseRatio * poiMultiplier * tourismMultiplier);
  }
  
  /**
   * Calculate confidence score based on data completeness
   */
  private calculateEstimationConfidence(params: {
    hasSpeed: boolean;
    hasLanes: boolean;
    hasTourismData: boolean;
    hasPOIData: boolean;
    hasPassengerData: boolean;
    hasLocalityConfig: boolean;
  }): number {
    let confidence = 0.50; // Base confidence
    
    if (params.hasSpeed) confidence += 0.15;
    if (params.hasLanes) confidence += 0.10;
    if (params.hasTourismData) confidence += 0.10;
    if (params.hasPOIData) confidence += 0.08;
    if (params.hasPassengerData) confidence += 0.05;
    if (params.hasLocalityConfig) confidence += 0.02;
    
    return Math.min(0.95, confidence); // Cap at 95%
  }
  
  /**
   * Identify data sources used in estimation
   */
  private identifyDataSources(params: {
    hasOSM: boolean;
    hasPassenger: boolean;
    hasTourism: boolean;
    hasIntelligence: boolean;
  }): string[] {
    const sources: string[] = ['highway_capacity_manual'];
    
    if (params.hasOSM) sources.push('openstreetmap');
    if (params.hasPassenger) sources.push('transport_malta');
    if (params.hasTourism) sources.push('malta_nso');
    if (params.hasIntelligence) sources.push('location_intelligence');
    
    return sources;
  }
  
  // =====================================================
  // DATA FETCHING METHODS
  // =====================================================
  
  private async getBusStopData(busStopId: string) {
    const { data, error } = await supabase
      .from('bus_stop_refs')
      .select('*')
      .eq('id', busStopId)
      .single();
    
    if (error) {
      console.error('Error fetching bus stop:', error);
      return null;
    }
    return data;
  }
  
  private async getOSMEnrichmentData(busStopId: string) {
    const { data, error } = await supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('site_id', busStopId)
      .maybeSingle();
    
    if (error) {
      console.error('Error fetching OSM data:', error);
      return null;
    }
    return data;
  }
  
  private async getLocationIntelligence(busStopId: string) {
    const { data, error } = await supabase
      .from('site_location_intelligence')
      .select('*')
      .eq('site_id', busStopId)
      .single();
    
    if (error) return null;
    return data;
  }
  
  private async getPassengerData(busStopId: string) {
    const { data, error } = await supabase
      .from('bus_stop_passenger_data')
      .select('*')
      .eq('bus_stop_id', busStopId)
      .order('year', { ascending: false })
      .order('month', { ascending: false })
      .limit(12);
    
    if (error || !data || data.length === 0) return null;
    
    const totalPassengers = data.reduce((sum, record) => sum + (record.passenger_count || 0), 0);
    const averageMonthly = totalPassengers / data.length;
    const averageDaily = averageMonthly / 30;
    
    return {
      totalAnnual: totalPassengers,
      averageMonthly,
      averageDaily
    };
  }
  
  private async getCurrentTourismData() {
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    const { data, error } = await supabase
      .from('tourism_seasonal_data')
      .select('*')
      .eq('month', currentMonth)
      .eq('year', currentYear)
      .maybeSingle();
    
    if (error) return null;
    return data;
  }
  
  private async getLocalityConfig(locality: string) {
    if (!locality) return null;
    
    const { data, error } = await supabase
      .from('malta_locality_config')
      .select('*')
      .eq('locality_name', locality)
      .single();
    
    if (error) return null;
    return data;
  }
  
  private extractRoadCharacteristics(osmData: any) {
    if (!osmData || !osmData.roads || osmData.roads.length === 0) {
      return { maxspeed: null, lanes: null, type: null };
    }
    
    // Get the nearest road (first in array, assuming sorted by distance)
    const nearestRoad = osmData.roads[0];
    
    return {
      maxspeed: nearestRoad.maxspeed ? parseInt(nearestRoad.maxspeed) : null,
      lanes: nearestRoad.lanes ? parseInt(nearestRoad.lanes) : null,
      type: nearestRoad.highway || null
    };
  }
  
  private async identifyNearbyPOIs(busStopId: string, osmData: any) {
    const pois: Array<{type: string, distance: number}> = [];
    
    if (!osmData || !osmData.pois) return pois;
    
    for (const poi of osmData.pois) {
      const poiType = this.mapOSMTagToPOIType(poi.tags);
      if (poiType) {
        pois.push({
          type: poiType,
          distance: poi.distance || 0
        });
      }
    }
    
    return pois;
  }
  
  private mapOSMTagToPOIType(tags: any): string | null {
    // Educational
    if (tags.amenity === 'university') return 'university';
    if (tags.amenity === 'school') return 'secondary_school';
    
    // Healthcare
    if (tags.amenity === 'hospital') return 'hospital';
    if (tags.amenity === 'clinic') return 'clinic';
    if (tags.amenity === 'pharmacy') return 'pharmacy';
    
    // Commercial
    if (tags.shop === 'mall' || tags.shop === 'shopping_centre') return 'shopping_mall';
    if (tags.shop === 'supermarket') return 'supermarket';
    if (tags.shop === 'convenience') return 'convenience_store';
    
    // Transport
    if (tags.aeroway === 'aerodrome') return 'airport';
    if (tags.amenity === 'ferry_terminal') return 'ferry_terminal';
    
    // Leisure
    if (tags.natural === 'beach') return 'beach';
    if (tags.tourism === 'attraction') return 'tourist_attraction';
    
    return null;
  }
  
  private async getPOIConfig(poiType: string) {
    const { data, error } = await supabase
      .from('poi_traffic_config')
      .select('*')
      .eq('poi_type', poiType)
      .single();
    
    if (error) return null;
    return data;
  }
}
