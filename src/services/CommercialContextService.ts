// =====================================================
// COMMERCIAL CONTEXT ANALYSIS SERVICE
// =====================================================
// Analyzes points of interest, competition levels, and commercial
// attractiveness of bus stop locations
// =====================================================

export interface POIData {
  type: string;
  count: number;
  distance: number; // meters from bus stop
  direction?: 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';
  relevance_score: number; // 0-1 commercial relevance
}

export interface POIAnalysisResult {
  total_pois: number;
  pois_by_type: Record<string, number>;
  pois_by_radius: {
    radius_50m: POIData[];
    radius_100m: POIData[];
    radius_250m: POIData[];
    radius_500m: POIData[];
  };
  directional_distribution: Record<string, number>;
  commercial_density_score: number; // 0-100
  competition_level: 'low' | 'medium' | 'high';
  footfall_potential: number; // estimated daily pedestrian footfall
  business_hours_score: number; // 0-100 based on business density
}

export interface CommercialContextAnalysis {
  stop_id: string;
  analysis_date: string;
  poi_analysis: POIAnalysisResult;
  competition_assessment: {
    level: 'low' | 'medium' | 'high';
    reasoning: string[];
    impact_on_cpm: number; // multiplier 0.9-1.1
  };
  footfall_estimation: {
    daily_pedestrians: number;
    peak_hours: string[];
    seasonal_variation: Record<string, number>;
  };
  commercial_attractiveness: {
    overall_score: number; // 0-100
    strengths: string[];
    weaknesses: string[];
    opportunities: string[];
  };
}

export class CommercialContextService {
  private readonly ANALYSIS_RADII = [50, 100, 250, 500]; // meters

  // POI categories and their commercial relevance scores (0-1)
  private readonly POI_RELEVANCE: Record<string, number> = {
    // High relevance (0.9-1.0)
    'supermarket': 1.0,
    'shopping_mall': 1.0,
    'department_store': 0.95,
    'convenience_store': 0.9,

    // Medium-high relevance (0.7-0.8)
    'restaurant': 0.8,
    'cafe': 0.8,
    'fast_food': 0.75,
    'bar': 0.75,
    'pub': 0.75,
    'bank': 0.7,
    'pharmacy': 0.7,

    // Medium relevance (0.5-0.6)
    'clothes': 0.6,
    'shoes': 0.6,
    'electronics': 0.55,
    'books': 0.55,
    'hairdresser': 0.5,
    'beauty': 0.5,

    // Low-medium relevance (0.3-0.4)
    'bakery': 0.4,
    'butcher': 0.4,
    'florist': 0.4,
    'laundry': 0.35,
    'optician': 0.35,

    // Low relevance (0.1-0.2)
    'post_office': 0.2,
    'library': 0.15,
    'community_centre': 0.15,
    'place_of_worship': 0.1,

    // No relevance (0)
    'parking': 0,
    'fuel': 0,
    'car_wash': 0,
    'veterinary': 0,
  };

  /**
   * Analyze commercial context for a bus stop
   */
  async analyzeCommercialContext(
    stopId: string,
    latitude: number,
    longitude: number
  ): Promise<CommercialContextAnalysis> {
    console.log(`Analyzing commercial context for bus stop ${stopId}`);

    // Get POI data from OSM enrichment data
    const poiData = await this.fetchPOIData(latitude, longitude);
    const poiAnalysis = this.analyzePOIs(poiData, latitude, longitude);

    // Assess competition level
    const competitionAssessment = this.assessCompetitionLevel(poiAnalysis);

    // Estimate footfall
    const footfallEstimation = this.estimateFootfall(poiAnalysis);

    // Calculate overall commercial attractiveness
    const commercialAttractiveness = this.calculateCommercialAttractiveness(poiAnalysis);

    return {
      stop_id: stopId,
      analysis_date: new Date().toISOString(),
      poi_analysis: poiAnalysis,
      competition_assessment: competitionAssessment,
      footfall_estimation: footfallEstimation,
      commercial_attractiveness: commercialAttractiveness,
    };
  }

  /**
   * Fetch POI data from OSM enrichment
   */
  private async fetchPOIData(latitude: number, longitude: number): Promise<any[]> {
    try {
      // In a real implementation, this would query the OSM enrichment data
      // For now, we'll simulate POI data based on typical Malta urban patterns

      // This would be replaced with actual OSM Overpass API calls
      // or queries to the site_location_intelligence.osm_enrichment_data

      // Simulate POI data based on location characteristics
      const pois = this.generateSimulatedPOIData(latitude, longitude);
      return pois;
    } catch (error) {
      console.error('Error fetching POI data:', error);
      return [];
    }
  }

  /**
   * Generate simulated POI data for demonstration
   * In production, this would be replaced with real OSM data
   */
  private generateSimulatedPOIData(lat: number, lng: number): any[] {
    const pois: any[] = [];

    // Simulate different densities based on location
    const isUrbanCenter = Math.random() > 0.5;
    const poiCount = isUrbanCenter ? 45 : 15;

    const poiTypes = [
      'supermarket', 'restaurant', 'cafe', 'convenience_store', 'bank',
      'pharmacy', 'clothes', 'bakery', 'bar', 'hairdresser', 'butcher'
    ];

    for (let i = 0; i < poiCount; i++) {
      const distance = Math.random() * 500; // 0-500m
      const angle = Math.random() * 2 * Math.PI;
      const poiLat = lat + (distance * Math.cos(angle)) / 111320; // Convert to degrees
      const poiLng = lng + (distance * Math.sin(angle)) / (111320 * Math.cos(lat * Math.PI / 180));

      pois.push({
        id: `poi_${i}`,
        type: poiTypes[Math.floor(Math.random() * poiTypes.length)],
        lat: poiLat,
        lng: poiLng,
        distance: distance,
        name: `Business ${i + 1}`,
      });
    }

    return pois;
  }

  /**
   * Analyze POI distribution and characteristics
   */
  private analyzePOIs(poiData: any[], stopLat: number, stopLng: number): POIAnalysisResult {
    const poisByRadius = {
      radius_50m: [] as POIData[],
      radius_100m: [] as POIData[],
      radius_250m: [] as POIData[],
      radius_500m: [] as POIData[],
    };

    const directionalDistribution: Record<string, number> = {
      'N': 0, 'S': 0, 'E': 0, 'W': 0,
      'NE': 0, 'NW': 0, 'SE': 0, 'SW': 0
    };

    const poisByType: Record<string, number> = {};

    poiData.forEach(poi => {
      const distance = this.calculateDistance(stopLat, stopLng, poi.lat, poi.lng);
      const direction = this.calculateDirection(stopLat, stopLng, poi.lat, poi.lng);
      const relevanceScore = this.POI_RELEVANCE[poi.type] || 0.1;

      const poiInfo: POIData = {
        type: poi.type,
        count: 1,
        distance: Math.round(distance),
        direction: direction,
        relevance_score: relevanceScore,
      };

      // Categorize by radius
      if (distance <= 50) poisByRadius.radius_50m.push(poiInfo);
      if (distance <= 100) poisByRadius.radius_100m.push(poiInfo);
      if (distance <= 250) poisByRadius.radius_250m.push(poiInfo);
      if (distance <= 500) poisByRadius.radius_500m.push(poiInfo);

      // Count by type
      poisByType[poi.type] = (poisByType[poi.type] || 0) + 1;

      // Count by direction
      if (direction) {
        directionalDistribution[direction]++;
      }
    });

    // Calculate commercial density score (0-100)
    const totalRelevantPOIs = Object.entries(poisByType)
      .reduce((sum, [type, count]) => sum + (count * (this.POI_RELEVANCE[type] || 0)), 0);

    const commercialDensityScore = Math.min(100, Math.max(0,
      (totalRelevantPOIs / 20) * 100 // 20 relevant POIs = 100 score
    ));

    // Determine competition level
    const competitionLevel: 'low' | 'medium' | 'high' =
      commercialDensityScore >= 70 ? 'high' :
      commercialDensityScore >= 40 ? 'medium' : 'low';

    // Estimate footfall potential
    const footfallPotential = this.calculateFootfallPotential(poiData, poisByType);

    // Business hours score based on business density
    const businessHoursScore = Math.min(100, poisByType.restaurant || 0 * 5 +
                                           (poisByType.cafe || 0) * 4 +
                                           (poisByType.bar || 0) * 6);

    return {
      total_pois: poiData.length,
      pois_by_type: poisByType,
      pois_by_radius: poisByRadius,
      directional_distribution: directionalDistribution,
      commercial_density_score: Math.round(commercialDensityScore),
      competition_level: competitionLevel,
      footfall_potential: footfallPotential,
      business_hours_score: Math.min(100, businessHoursScore),
    };
  }

  /**
   * Assess competition level and impact
   */
  private assessCompetitionLevel(poiAnalysis: POIAnalysisResult): CommercialContextAnalysis['competition_assessment'] {
    const { competition_level, commercial_density_score, pois_by_type } = poiAnalysis;

    const reasoning: string[] = [];
    let impactMultiplier = 1.0;

    switch (competition_level) {
      case 'low':
        reasoning.push(`Low commercial density (${commercial_density_score}/100)`);
        reasoning.push('Limited competition allows for premium pricing');
        impactMultiplier = 1.05; // 5% premium
        break;

      case 'medium':
        reasoning.push(`Moderate commercial density (${commercial_density_score}/100)`);
        reasoning.push('Balanced market with some competition');
        impactMultiplier = 1.0; // No adjustment
        break;

      case 'high':
        reasoning.push(`High commercial density (${commercial_density_score}/100)`);
        reasoning.push('Strong competition may require competitive pricing');
        impactMultiplier = 0.95; // 5% discount
        break;
    }

    // Add specific insights
    if ((pois_by_type.restaurant || 0) > 10) {
      reasoning.push('High restaurant density suggests good evening footfall');
    }
    if ((pois_by_type.supermarket || 0) > 0) {
      reasoning.push('Supermarket presence indicates daily essential shopping traffic');
    }

    return {
      level: competition_level,
      reasoning,
      impact_on_cpm: impactMultiplier,
    };
  }

  /**
   * Estimate daily footfall based on POI analysis
   */
  private estimateFootfall(poiAnalysis: POIAnalysisResult): CommercialContextAnalysis['footfall_estimation'] {
    const { pois_by_type, commercial_density_score } = poiAnalysis;

    // Base footfall calculation
    let dailyPedestrians = commercial_density_score * 10; // Base calculation

    // Adjust for business types
    dailyPedestrians += (pois_by_type.supermarket || 0) * 500; // Supermarkets attract crowds
    dailyPedestrians += (pois_by_type.restaurant || 0) * 150; // Restaurants
    dailyPedestrians += (pois_by_type.cafe || 0) * 100; // Cafes
    dailyPedestrians += (pois_by_type.bar || 0) * 200; // Bars (evening)
    dailyPedestrians += (pois_by_type.convenience_store || 0) * 300; // Corner shops

    // Peak hours based on business types
    const peakHours: string[] = [];
    if ((pois_by_type.restaurant || 0) > 5) peakHours.push('12:00-14:00', '19:00-21:00');
    if ((pois_by_type.cafe || 0) > 3) peakHours.push('08:00-10:00', '15:00-17:00');
    if ((pois_by_type.bar || 0) > 2) peakHours.push('18:00-23:00');
    if ((pois_by_type.supermarket || 0) > 0) peakHours.push('17:00-19:00');

    // Seasonal variation (Malta tourism patterns)
    const seasonalVariation: Record<string, number> = {
      'January': 0.7,   // Low season
      'February': 0.75,
      'March': 0.8,
      'April': 0.9,     // Shoulder season
      'May': 1.0,       // Start of high season
      'June': 1.2,      // High season
      'July': 1.3,      // Peak season
      'August': 1.3,    // Peak season
      'September': 1.2, // End of high season
      'October': 1.0,   // Shoulder season
      'November': 0.8,
      'December': 0.75, // Low season
    };

    return {
      daily_pedestrians: Math.round(dailyPedestrians),
      peak_hours: peakHours,
      seasonal_variation: seasonalVariation,
    };
  }

  /**
   * Calculate overall commercial attractiveness
   */
  private calculateCommercialAttractiveness(poiAnalysis: POIAnalysisResult): CommercialContextAnalysis['commercial_attractiveness'] {
    const { commercial_density_score, competition_level, footfall_potential } = poiAnalysis;

    // Calculate overall score
    let overallScore = commercial_density_score;

    // Adjust for footfall potential
    const footfallBonus = Math.min(20, footfall_potential / 100);
    overallScore += footfallBonus;

    // Adjust for competition (high competition slightly reduces score)
    if (competition_level === 'high') overallScore *= 0.95;
    if (competition_level === 'low') overallScore *= 1.05;

    overallScore = Math.min(100, Math.max(0, overallScore));

    // Generate insights
    const strengths: string[] = [];
    const weaknesses: string[] = [];
    const opportunities: string[] = [];

    if (commercial_density_score >= 70) {
      strengths.push('High commercial density');
      strengths.push('Strong business ecosystem');
    } else if (commercial_density_score >= 40) {
      strengths.push('Moderate commercial presence');
    } else {
      weaknesses.push('Limited commercial activity');
    }

    if (footfall_potential > 500) {
      strengths.push('High pedestrian traffic potential');
    } else if (footfall_potential < 200) {
      weaknesses.push('Low footfall potential');
    }

    if (competition_level === 'low') {
      opportunities.push('Low competition allows for premium positioning');
    } else if (competition_level === 'high') {
      opportunities.push('High competition indicates proven market demand');
    }

    return {
      overall_score: Math.round(overallScore),
      strengths,
      weaknesses,
      opportunities,
    };
  }

  /**
   * Calculate distance between two points using Haversine formula
   */
  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lng2 - lng1) * Math.PI / 180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  /**
   * Calculate cardinal direction from point A to point B
   */
  private calculateDirection(fromLat: number, fromLng: number, toLat: number, toLng: number): POIData['direction'] {
    const dLat = toLat - fromLat;
    const dLng = toLng - fromLng;

    // Convert to cardinal directions
    const angle = Math.atan2(dLng, dLat) * 180 / Math.PI;

    if (angle >= -22.5 && angle < 22.5) return 'N';
    if (angle >= 22.5 && angle < 67.5) return 'NE';
    if (angle >= 67.5 && angle < 112.5) return 'E';
    if (angle >= 112.5 && angle < 157.5) return 'SE';
    if (angle >= 157.5 || angle < -157.5) return 'S';
    if (angle >= -157.5 && angle < -112.5) return 'SW';
    if (angle >= -112.5 && angle < -67.5) return 'W';
    if (angle >= -67.5 && angle < -22.5) return 'NW';

    return undefined;
  }

  /**
   * Calculate footfall potential from POI data
   */
  private calculateFootfallPotential(poiData: any[], poisByType: Record<string, number>): number {
    let footfall = 0;

    // Each POI type contributes different footfall amounts
    const footfallMultipliers: Record<string, number> = {
      'supermarket': 800,
      'shopping_mall': 1200,
      'restaurant': 120,
      'cafe': 80,
      'fast_food': 150,
      'bar': 100,
      'convenience_store': 200,
      'bank': 150,
      'pharmacy': 100,
      'clothes': 80,
      'bakery': 60,
      'butcher': 50,
    };

    Object.entries(poisByType).forEach(([type, count]) => {
      footfall += (footfallMultipliers[type] || 20) * count;
    });

    return Math.round(footfall);
  }
}
