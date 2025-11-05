/**
 * OSM Scoring Engine
 * 
 * Converts raw OSM enrichment data into intelligence scores:
 * - Walkability Score (0-100)
 * - Commercial Intensity Score (0-100)
 * - Tourism Score (0-100)
 * - Transit Connectivity Score (0-100)
 * - Visibility Score (0-100)
 */

import { OSMEnrichmentData } from '../../domain/entities/osm-enrichment';

export interface LocationScores {
  walkability: number;
  commercial_intensity: number;
  tourism: number;
  transit_connectivity: number;
  visibility: number;
  overall: number;
}

export interface ScoreBreakdown {
  score: number;
  factors: {
    name: string;
    value: number;
    weight: number;
    contribution: number;
  }[];
}

/**
 * OSM Scoring Engine
 */
export class OSMScoringEngine {
  /**
   * Calculate all scores for a location
   */
  calculateScores(enrichmentData: OSMEnrichmentData): LocationScores {
    const walkability = this.calculateWalkabilityScore(enrichmentData);
    const commercial = this.calculateCommercialIntensityScore(enrichmentData);
    const tourism = this.calculateTourismScore(enrichmentData);
    const transit = this.calculateTransitConnectivityScore(enrichmentData);
    const visibility = this.calculateVisibilityScore(enrichmentData);

    // Overall score is weighted average
    const overall = (
      walkability * 0.25 +
      commercial * 0.25 +
      tourism * 0.15 +
      transit * 0.20 +
      visibility * 0.15
    );

    return {
      walkability: Math.round(walkability),
      commercial_intensity: Math.round(commercial),
      tourism: Math.round(tourism),
      transit_connectivity: Math.round(transit),
      visibility: Math.round(visibility),
      overall: Math.round(overall)
    };
  }

  /**
   * Calculate Walkability Score (0-100)
   * 
   * Factors:
   * - Sidewalk presence (30%)
   * - Crossings nearby (20%)
   * - Pedestrian amenities (20%)
   * - Lighting (15%)
   * - Intersection distance (15%)
   */
  calculateWalkabilityScore(data: OSMEnrichmentData): number {
    let score = 0;
    const poi500m = data.poi_counts_500m as Record<string, number>;

    // 1. Sidewalk presence (30 points)
    if (data.has_sidewalk) {
      score += 30;
    } else {
      score += 10; // Partial credit if unknown
    }

    // 2. Crossings nearby (20 points)
    const crossings = poi500m['highway:crossing'] || 0;
    score += Math.min(crossings * 5, 20);

    // 3. Pedestrian amenities (20 points)
    const benches = poi500m['amenity:bench'] || 0;
    const shelters = poi500m['amenity:shelter'] || 0;
    const pedestrianAmenities = benches + shelters;
    score += Math.min(pedestrianAmenities * 4, 20);

    // 4. Lighting (15 points)
    if (data.has_lighting) {
      score += 15;
    } else {
      score += 5; // Partial credit if unknown
    }

    // 5. Intersection distance (15 points)
    if (data.nearest_intersection_distance) {
      if (data.nearest_intersection_distance < 50) {
        score += 15;
      } else if (data.nearest_intersection_distance < 100) {
        score += 10;
      } else if (data.nearest_intersection_distance < 200) {
        score += 5;
      }
    }

    return Math.min(score, 100);
  }

  /**
   * Calculate Commercial Intensity Score (0-100)
   * 
   * Factors:
   * - Retail density (30%)
   * - Food & beverage (25%)
   * - Services (20%)
   * - Banking (15%)
   * - Commercial buildings (10%)
   */
  calculateCommercialIntensityScore(data: OSMEnrichmentData): number {
    let score = 0;
    const poi500m = data.poi_counts_500m as Record<string, number>;

    // 1. Retail density (30 points)
    const shops = (poi500m['shop:convenience'] || 0) +
                  (poi500m['shop:supermarket'] || 0) +
                  (poi500m['shop:clothes'] || 0) +
                  (poi500m['shop:mall'] || 0) +
                  (poi500m['shop:department_store'] || 0);
    score += Math.min(shops * 3, 30);

    // 2. Food & beverage (25 points)
    const foodBev = (poi500m['amenity:restaurant'] || 0) +
                    (poi500m['amenity:cafe'] || 0) +
                    (poi500m['amenity:fast_food'] || 0) +
                    (poi500m['amenity:bar'] || 0);
    score += Math.min(foodBev * 2.5, 25);

    // 3. Services (20 points)
    const services = (poi500m['shop:hairdresser'] || 0) +
                     (poi500m['amenity:pharmacy'] || 0) +
                     (poi500m['shop:beauty'] || 0) +
                     (poi500m['amenity:clinic'] || 0);
    score += Math.min(services * 4, 20);

    // 4. Banking (15 points)
    const banking = (poi500m['amenity:bank'] || 0) +
                    (poi500m['amenity:atm'] || 0);
    score += Math.min(banking * 5, 15);

    // 5. Commercial buildings (10 points)
    const commercial = (poi500m['building:commercial'] || 0) +
                       (poi500m['building:retail'] || 0) +
                       (poi500m['office:company'] || 0);
    score += Math.min(commercial * 3, 10);

    return Math.min(score, 100);
  }

  /**
   * Calculate Tourism Score (0-100)
   * 
   * Factors:
   * - Tourist attractions (35%)
   * - Hotels & accommodation (25%)
   * - Cultural sites (20%)
   * - Landmarks (20%)
   */
  calculateTourismScore(data: OSMEnrichmentData): number {
    let score = 0;
    const poi500m = data.poi_counts_500m as Record<string, number>;

    // 1. Tourist attractions (35 points)
    const attractions = (poi500m['tourism:attraction'] || 0) +
                        (poi500m['tourism:viewpoint'] || 0) +
                        (poi500m['tourism:museum'] || 0);
    score += Math.min(attractions * 12, 35);

    // 2. Hotels & accommodation (25 points)
    const accommodation = (poi500m['tourism:hotel'] || 0) +
                          (poi500m['tourism:guest_house'] || 0) +
                          (poi500m['tourism:hostel'] || 0);
    score += Math.min(accommodation * 8, 25);

    // 3. Cultural sites (20 points)
    const cultural = (poi500m['amenity:theatre'] || 0) +
                     (poi500m['amenity:cinema'] || 0) +
                     (poi500m['amenity:arts_centre'] || 0) +
                     (poi500m['historic:monument'] || 0);
    score += Math.min(cultural * 5, 20);

    // 4. Landmarks (20 points)
    if (data.nearest_landmark && data.nearest_landmark !== 'None') {
      score += 20;
    }

    return Math.min(score, 100);
  }

  /**
   * Calculate Transit Connectivity Score (0-100)
   * 
   * Factors:
   * - Bus stops nearby (40%)
   * - Transit platforms (30%)
   * - Transit stations (20%)
   * - Parking availability (10%)
   */
  calculateTransitConnectivityScore(data: OSMEnrichmentData): number {
    let score = 0;
    const poi100m = data.poi_counts_100m as Record<string, number>;
    const poi500m = data.poi_counts_500m as Record<string, number>;

    // 1. Bus stops nearby (40 points)
    const busStops100m = poi100m['highway:bus_stop'] || 0;
    const busStops500m = poi500m['highway:bus_stop'] || 0;
    
    // More weight for closer bus stops
    score += Math.min(busStops100m * 10, 30); // Within 100m
    score += Math.min((busStops500m - busStops100m) * 2, 10); // 100-500m

    // 2. Transit platforms (30 points)
    const platforms = (poi500m['public_transport:platform'] || 0) +
                      (poi500m['public_transport:station'] || 0);
    score += Math.min(platforms * 6, 30);

    // 3. Transit stations (20 points)
    const stations = (poi500m['railway:station'] || 0) +
                     (poi500m['railway:halt'] || 0);
    score += Math.min(stations * 20, 20);

    // 4. Parking availability (10 points)
    const parking = poi500m['amenity:parking'] || 0;
    score += Math.min(parking * 2, 10);

    return Math.min(score, 100);
  }

  /**
   * Calculate Visibility Score (0-100)
   * 
   * Factors:
   * - Road type/classification (40%)
   * - Traffic lanes (20%)
   * - Speed limit (20%)
   * - Intersection proximity (20%)
   */
  calculateVisibilityScore(data: OSMEnrichmentData): number {
    let score = 0;

    // 1. Road type/classification (40 points)
    const roadType = data.road_type?.toLowerCase();
    if (roadType) {
      switch (roadType) {
        case 'motorway':
        case 'trunk':
          score += 40;
          break;
        case 'primary':
          score += 35;
          break;
        case 'secondary':
          score += 28;
          break;
        case 'tertiary':
          score += 20;
          break;
        case 'residential':
        case 'unclassified':
          score += 12;
          break;
        case 'service':
          score += 5;
          break;
        default:
          score += 10;
      }
    } else {
      score += 15; // Unknown road type
    }

    // 2. Traffic lanes (20 points)
    if (data.lanes) {
      score += Math.min(data.lanes * 5, 20);
    } else {
      score += 8; // Unknown lanes
    }

    // 3. Speed limit (20 points)
    if (data.speed_limit) {
      if (data.speed_limit >= 60) {
        score += 20;
      } else if (data.speed_limit >= 40) {
        score += 15;
      } else if (data.speed_limit >= 30) {
        score += 10;
      } else {
        score += 5;
      }
    } else {
      score += 8; // Unknown speed
    }

    // 4. Intersection proximity (20 points)
    if (data.nearest_intersection_distance) {
      if (data.nearest_intersection_distance < 50) {
        score += 20;
      } else if (data.nearest_intersection_distance < 100) {
        score += 15;
      } else if (data.nearest_intersection_distance < 200) {
        score += 10;
      } else if (data.nearest_intersection_distance < 500) {
        score += 5;
      }
    }

    return Math.min(score, 100);
  }

  /**
   * Get detailed breakdown of a specific score
   */
  getScoreBreakdown(
    enrichmentData: OSMEnrichmentData,
    scoreType: keyof LocationScores
  ): ScoreBreakdown {
    // This would return detailed factor-by-factor breakdown
    // For now, just return the score
    const scores = this.calculateScores(enrichmentData);
    
    return {
      score: scores[scoreType],
      factors: [] // TODO: Implement detailed breakdown
    };
  }
}

// Export singleton instance
export const scoringEngine = new OSMScoringEngine();
