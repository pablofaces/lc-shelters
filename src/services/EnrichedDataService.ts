/**
 * Enriched Data Service
 * Fetches and reconciles data from multiple sources (OSM, Google Places, etc.)
 * before passing to impression calculations
 */

import { supabase } from '@/integrations/supabase/client';
import { DataReconciliationService, type ReconciledPOIData } from './DataReconciliationService';

export interface EnrichedBusStopData {
  id: string;
  street_name: string;
  lat: number;
  lng: number;
  locality: string;
  annual_passengers?: number;
  
  // Reconciled POI data
  pois: ReconciledPOIData;
  
  // OSM data
  osm_data?: {
    road_name?: string;
    road_type?: string;
    speed_limit?: number;
    lanes?: number;
    has_sidewalk?: boolean;
    has_lighting?: boolean;
    buildings?: any;
  };
  
  // Google Places data
  google_data?: {
    place_id?: string;
    rating?: number;
    reviews_count?: number;
    business_density?: number;
  };
  
  // Data quality
  data_confidence: {
    score: number;
    level: 'high' | 'medium' | 'low';
    sources: number;
  };
}

export class EnrichedDataService {
  
  /**
   * Fetch and reconcile all data for a bus stop
   */
  static async getEnrichedBusStopData(stopId: string): Promise<EnrichedBusStopData | null> {
    try {
      // Fetch bus stop basic data
      const { data: busStop, error: busStopError } = await supabase
        .from('bus_stop_refs')
        .select('*')
        .eq('id', stopId)
        .single();
      
      if (busStopError || !busStop) {
        console.error('[EnrichedDataService] Error fetching bus stop:', busStopError);
        return null;
      }
      
      // Fetch OSM enrichment data
      const { data: osmData } = await supabase
        .from('osm_enrichment_data')
        .select('*')
        .eq('site_id', stopId)
        .maybeSingle();
      
      // Extract POI data from both sources
      const osmPOIs = osmData ? {
        poi_counts_100m: osmData.poi_counts_100m,
        poi_counts_50m: osmData.poi_counts_50m,
        poi_counts_250m: osmData.poi_counts_250m,
        poi_counts_500m: osmData.poi_counts_500m
      } : null;
      
      const googlePOIs = busStop.google_nearby_pois || null;
      
      // Reconcile POI data
      const reconciledPOIs = DataReconciliationService.reconcilePOICounts(
        osmPOIs,
        googlePOIs
      );
      
      // Calculate overall confidence
      const dataConfidence = DataReconciliationService.calculateOverallConfidence(
        !!osmData,
        !!busStop.google_place_id,
        !!busStop.annual_passengers,
        reconciledPOIs.discrepancy
      );
      
      // Build enriched data object
      const enrichedData: EnrichedBusStopData = {
        id: busStop.id,
        street_name: busStop.street_name,
        lat: parseFloat(busStop.lat),
        lng: parseFloat(busStop.lng),
        locality: busStop.locality,
        annual_passengers: busStop.annual_passengers,
        
        // Reconciled POI data
        pois: reconciledPOIs,
        
        // OSM data
        osm_data: osmData ? {
          road_name: osmData.road_name,
          road_type: osmData.road_type,
          speed_limit: osmData.speed_limit,
          lanes: osmData.lanes,
          has_sidewalk: osmData.has_sidewalk,
          has_lighting: osmData.has_lighting,
          buildings: osmData.buildings
        } : undefined,
        
        // Google Places data
        google_data: busStop.google_place_id ? {
          place_id: busStop.google_place_id,
          rating: busStop.google_rating,
          reviews_count: busStop.google_reviews_count,
          business_density: busStop.google_business_density
        } : undefined,
        
        // Data quality
        data_confidence: dataConfidence
      };
      
      console.log('[EnrichedDataService] Enriched data for', busStop.street_name, {
        pois: reconciledPOIs.total,
        confidence: dataConfidence.level,
        sources: dataConfidence.sources,
        discrepancy: Math.round(reconciledPOIs.discrepancy * 100) + '%'
      });
      
      return enrichedData;
      
    } catch (error) {
      console.error('[EnrichedDataService] Error:', error);
      return null;
    }
  }
  
  /**
   * Get POI bonus for impression calculations
   * Uses reconciled POI data
   */
  static calculatePOIBonus(pois: ReconciledPOIData): number {
    const weights = {
      restaurants: 10,
      cafes: 8,
      bars: 6,
      retail: 5,
      hotels: 15,
      entertainment: 12,
      services: 4,
      transit: 3
    };
    
    const bonus = 
      (pois.restaurants * weights.restaurants) +
      (pois.cafes * weights.cafes) +
      (pois.bars * weights.bars) +
      (pois.retail * weights.retail) +
      (pois.hotels * weights.hotels) +
      (pois.entertainment * weights.entertainment) +
      (pois.services * weights.services) +
      (pois.transit * weights.transit);
    
    return bonus;
  }
  
  /**
   * Get business density bonus
   */
  static calculateBusinessDensityBonus(density?: number): number {
    if (!density) return 0;
    
    // Higher density = more foot traffic
    return density * 20;
  }
  
  /**
   * Adjust confidence based on data quality
   */
  static adjustConfidenceForDataQuality(
    baseConfidence: number,
    dataQuality: { score: number; level: string }
  ): number {
    // Scale base confidence by data quality score
    const qualityMultiplier = dataQuality.score / 100;
    return baseConfidence * qualityMultiplier;
  }
}
