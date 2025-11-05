// =====================================================
// DIRECTIONAL POI ANALYSIS SERVICE
// =====================================================
// Analyzes commercial activity and pedestrian flow patterns
// by cardinal and intercardinal directions from bus stops
// =====================================================

export interface DirectionalPOIData {
  direction: 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW';
  angle_range: { min: number; max: number };
  poi_count: number;
  commercial_score: number; // 0-100
  pedestrian_flow_potential: number; // 0-100
  dominant_poi_types: string[];
  average_distance: number;
  key_attractions: string[];
}

export interface PedestrianFlowAnalysis {
  primary_flow_direction: string;
  secondary_flow_direction: string;
  flow_intensity: 'low' | 'medium' | 'high' | 'very_high';
  peak_flow_times: string[];
  seasonal_patterns: Record<string, number>;
  directional_opportunities: string[];
  directional_risks: string[];
}

export interface DirectionalAnalysisResult {
  stop_id: string;
  analysis_date: string;
  directional_data: Record<string, DirectionalPOIData>;
  pedestrian_flow: PedestrianFlowAnalysis;
  visibility_zones: {
    excellent: string[]; // Directions with best visibility
    good: string[];
    poor: string[];
  };
  commercial_opportunity_zones: string[];
  recommended_facing_direction: string;
  analysis_insights: string[];
}

export class DirectionalAnalysisService {
  private readonly DIRECTIONS = [
    { key: 'N', name: 'North', min: -22.5, max: 22.5 },
    { key: 'NE', name: 'Northeast', min: 22.5, max: 67.5 },
    { key: 'E', name: 'East', min: 67.5, max: 112.5 },
    { key: 'SE', name: 'Southeast', min: 112.5, max: 157.5 },
    { key: 'S', name: 'South', min: 157.5, max: -157.5 },
    { key: 'SW', name: 'Southwest', min: -157.5, max: -112.5 },
    { key: 'W', name: 'West', min: -112.5, max: -67.5 },
    { key: 'NW', name: 'Northwest', min: -67.5, max: -22.5 },
  ] as const;

  // POI types that indicate high pedestrian activity
  private readonly HIGH_ACTIVITY_POI_TYPES = [
    'supermarket', 'shopping_mall', 'restaurant', 'cafe', 'bar',
    'fast_food', 'convenience_store', 'bank', 'pharmacy', 'clothes'
  ];

  // POI types that indicate directional flow
  private readonly DIRECTIONAL_ATTRACTION_TYPES = [
    'supermarket', 'shopping_mall', 'restaurant', 'cafe', 'bar',
    'cinema', 'theatre', 'stadium', 'school', 'university', 'hospital'
  ];

  /**
   * Analyze directional commercial activity and pedestrian flow
   */
  async analyzeDirectionalActivity(
    stopId: string,
    stopLat: number,
    stopLng: number,
    poiData: any[] = []
  ): Promise<DirectionalAnalysisResult> {
    console.log(`Analyzing directional activity for bus stop ${stopId}`);

    // Get POI data (in production, this would come from OSM enrichment)
    const pois = poiData.length > 0 ? poiData : this.generateSimulatedPOIData(stopLat, stopLng);

    // Analyze each direction
    const directionalData: Record<string, DirectionalPOIData> = {};
    this.DIRECTIONS.forEach((dir) => {
      directionalData[dir.key] = this.analyzeDirection(dir, pois, stopLat, stopLng);
    });

    // Analyze pedestrian flow patterns
    const pedestrianFlow = this.analyzePedestrianFlow(directionalData);

    // Determine visibility zones
    const visibilityZones = this.determineVisibilityZones(directionalData);

    // Identify commercial opportunity zones
    const commercialOpportunityZones = this.identifyCommercialOpportunities(directionalData);

    // Recommend best facing direction
    const recommendedFacingDirection = this.recommendFacingDirection(directionalData, pedestrianFlow);

    // Generate analysis insights
    const analysisInsights = this.generateAnalysisInsights(directionalData, pedestrianFlow);

    return {
      stop_id: stopId,
      analysis_date: new Date().toISOString(),
      directional_data: directionalData,
      pedestrian_flow: pedestrianFlow,
      visibility_zones: visibilityZones,
      commercial_opportunity_zones: commercialOpportunityZones,
      recommended_facing_direction: recommendedFacingDirection,
      analysis_insights: analysisInsights,
    };
  }

  /**
   * Analyze a specific direction for POI activity
   */
  private analyzeDirection(
    direction: typeof this.DIRECTIONS[0],
    pois: any[],
    stopLat: number,
    stopLng: number
  ): DirectionalPOIData {
    // Filter POIs in this direction within 500m
    const directionPOIs = pois.filter(poi => {
      const distance = this.calculateDistance(stopLat, stopLng, poi.lat, poi.lng);
      if (distance > 500) return false;

      const bearing = this.calculateBearing(stopLat, stopLng, poi.lat, poi.lng);
      return this.isBearingInDirection(bearing, direction.min, direction.max);
    });

    if (directionPOIs.length === 0) {
      return {
        direction: direction.key as DirectionalPOIData['direction'],
        angle_range: { min: direction.min, max: direction.max },
        poi_count: 0,
        commercial_score: 0,
        pedestrian_flow_potential: 0,
        dominant_poi_types: [],
        average_distance: 0,
        key_attractions: [],
      };
    }

    // Calculate commercial score based on POI relevance and proximity
    let commercialScore = 0;
    const poiTypeCounts: Record<string, number> = {};
    const distances: number[] = [];
    const keyAttractions: string[] = [];

    directionPOIs.forEach(poi => {
      const distance = this.calculateDistance(stopLat, stopLng, poi.lat, poi.lng);
      distances.push(distance);

      // Count POI types
      poiTypeCounts[poi.type] = (poiTypeCounts[poi.type] || 0) + 1;

      // Calculate commercial relevance
      const relevanceScore = this.getPOIRelevanceScore(poi.type);
      const distanceFactor = Math.max(0.1, 1 - (distance / 500)); // Closer = higher score
      commercialScore += relevanceScore * distanceFactor;

      // Identify key attractions
      if (this.DIRECTIONAL_ATTRACTION_TYPES.includes(poi.type) && distance < 300) {
        keyAttractions.push(`${poi.type} (${Math.round(distance)}m)`);
      }
    });

    // Normalize commercial score (0-100)
    commercialScore = Math.min(100, commercialScore * 10);

    // Calculate pedestrian flow potential
    const pedestrianFlowPotential = this.calculatePedestrianFlowPotential(directionPOIs, distances);

    // Get dominant POI types (top 3)
    const dominantTypes = Object.entries(poiTypeCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 3)
      .map(([type]) => type);

    // Calculate average distance
    const averageDistance = distances.reduce((a, b) => a + b, 0) / distances.length;

    return {
      direction: direction.key as DirectionalPOIData['direction'],
      angle_range: { min: direction.min, max: direction.max },
      poi_count: directionPOIs.length,
      commercial_score: Math.round(commercialScore),
      pedestrian_flow_potential: pedestrianFlowPotential,
      dominant_poi_types: dominantTypes,
      average_distance: Math.round(averageDistance),
      key_attractions: keyAttractions.slice(0, 5), // Top 5 attractions
    };
  }

  /**
   * Analyze overall pedestrian flow patterns
   */
  private analyzePedestrianFlow(directionalData: Record<string, DirectionalPOIData>): PedestrianFlowAnalysis {
    // Find primary and secondary flow directions
    const sortedDirections = Object.entries(directionalData)
      .sort(([, a], [, b]) => b.pedestrian_flow_potential - a.pedestrian_flow_potential);

    const primaryFlowDirection = sortedDirections[0]?.[0] || 'N';
    const secondaryFlowDirection = sortedDirections[1]?.[0] || 'S';

    // Determine flow intensity
    const maxFlowPotential = Math.max(...Object.values(directionalData).map(d => d.pedestrian_flow_potential));
    let flowIntensity: PedestrianFlowAnalysis['flow_intensity'];

    if (maxFlowPotential >= 80) flowIntensity = 'very_high';
    else if (maxFlowPotential >= 60) flowIntensity = 'high';
    else if (maxFlowPotential >= 40) flowIntensity = 'medium';
    else flowIntensity = 'low';

    // Determine peak flow times based on POI types
    const peakFlowTimes = this.determinePeakFlowTimes(directionalData);

    // Seasonal patterns (Malta tourism)
    const seasonalPatterns: Record<string, number> = {
      'January': 0.6, 'February': 0.65, 'March': 0.7, 'April': 0.8,
      'May': 0.9, 'June': 1.0, 'July': 1.2, 'August': 1.2,
      'September': 1.0, 'October': 0.9, 'November': 0.75, 'December': 0.65
    };

    // Identify opportunities and risks
    const directionalOpportunities: string[] = [];
    const directionalRisks: string[] = [];

    Object.entries(directionalData).forEach(([direction, data]) => {
      if (data.commercial_score >= 70) {
        directionalOpportunities.push(`High commercial activity to the ${direction.toLowerCase()}`);
      }
      if (data.poi_count === 0) {
        directionalRisks.push(`Limited activity to the ${direction.toLowerCase()}`);
      }
    });

    return {
      primary_flow_direction: primaryFlowDirection,
      secondary_flow_direction: secondaryFlowDirection,
      flow_intensity: flowIntensity,
      peak_flow_times: peakFlowTimes,
      seasonal_patterns: seasonalPatterns,
      directional_opportunities: directionalOpportunities,
      directional_risks: directionalRisks,
    };
  }

  /**
   * Determine visibility zones based on commercial activity
   */
  private determineVisibilityZones(directionalData: Record<string, DirectionalPOIData>) {
    const excellent: string[] = [];
    const good: string[] = [];
    const poor: string[] = [];

    Object.entries(directionalData).forEach(([direction, data]) => {
      if (data.commercial_score >= 70 && data.poi_count >= 5) {
        excellent.push(direction);
      } else if (data.commercial_score >= 40 || data.poi_count >= 2) {
        good.push(direction);
      } else {
        poor.push(direction);
      }
    });

    return { excellent, good, poor };
  }

  /**
   * Identify directions with commercial opportunities
   */
  private identifyCommercialOpportunities(directionalData: Record<string, DirectionalPOIData>): string[] {
    const opportunities: string[] = [];

    Object.entries(directionalData).forEach(([direction, data]) => {
      // High commercial score with moderate POI density
      if (data.commercial_score >= 60 && data.poi_count >= 3 && data.poi_count <= 8) {
        opportunities.push(direction);
      }
      // Low competition areas with some activity
      else if (data.commercial_score >= 30 && data.poi_count <= 2) {
        opportunities.push(`${direction} (emerging area)`);
      }
    });

    return opportunities;
  }

  /**
   * Recommend the best facing direction for the billboard
   */
  private recommendFacingDirection(
    directionalData: Record<string, DirectionalPOIData>,
    pedestrianFlow: PedestrianFlowAnalysis
  ): string {
    // Primary criteria: pedestrian flow potential
    const flowBasedDirection = pedestrianFlow.primary_flow_direction;

    // Secondary criteria: commercial score
    const commercialSorted = Object.entries(directionalData)
      .sort(([, a], [, b]) => b.commercial_score - a.commercial_score);

    const commercialDirection = commercialSorted[0]?.[0];

    // If they agree, use that direction
    if (flowBasedDirection === commercialDirection) {
      return flowBasedDirection;
    }

    // Otherwise, weigh the factors
    const flowData = directionalData[flowBasedDirection];
    const commercialData = directionalData[commercialDirection];

    // If commercial score is much higher, prioritize it
    if (commercialData.commercial_score > flowData.pedestrian_flow_potential + 20) {
      return commercialDirection;
    }

    // Otherwise, go with pedestrian flow
    return flowBasedDirection;
  }

  /**
   * Generate key insights from the directional analysis
   */
  private generateAnalysisInsights(
    directionalData: Record<string, DirectionalPOIData>,
    pedestrianFlow: PedestrianFlowAnalysis
  ): string[] {
    const insights: string[] = [];

    // Primary flow insight
    insights.push(`Primary pedestrian flow is ${pedestrianFlow.flow_intensity} intensity from the ${pedestrianFlow.primary_flow_direction.toLowerCase()}`);

    // Commercial hotspots
    const hotspots = Object.entries(directionalData)
      .filter(([, data]) => data.commercial_score >= 60)
      .map(([direction]) => direction);

    if (hotspots.length > 0) {
      insights.push(`Commercial hotspots identified: ${hotspots.join(', ')}`);
    }

    // Visibility assessment
    const excellentVisibility = Object.values(directionalData).filter(d => d.commercial_score >= 70).length;
    if (excellentVisibility >= 3) {
      insights.push('Excellent visibility in multiple directions');
    } else if (excellentVisibility === 0) {
      insights.push('Limited visibility - consider alternative positioning');
    }

    // Opportunity assessment
    const highOpportunityDirections = Object.values(directionalData).filter(d =>
      d.commercial_score >= 40 && d.poi_count <= 5
    ).length;

    if (highOpportunityDirections > 0) {
      insights.push(`${highOpportunityDirections} directions show good development potential`);
    }

    return insights;
  }

  /**
   * Generate simulated POI data for demonstration
   */
  private generateSimulatedPOIData(centerLat: number, centerLng: number): any[] {
    const pois: any[] = [];
    const poiCount = Math.floor(Math.random() * 30) + 20; // 20-50 POIs

    const poiTypes = [
      'supermarket', 'restaurant', 'cafe', 'convenience_store', 'bank',
      'pharmacy', 'clothes', 'bakery', 'bar', 'hairdresser', 'butcher',
      'post_office', 'library', 'school', 'pharmacy'
    ];

    for (let i = 0; i < poiCount; i++) {
      const distance = Math.random() * 800; // 0-800m
      const angle = Math.random() * 2 * Math.PI;
      const lat = centerLat + (distance * Math.cos(angle)) / 111320;
      const lng = centerLng + (distance * Math.sin(angle)) / (111320 * Math.cos(centerLat * Math.PI / 180));

      pois.push({
        id: `poi_${i}`,
        type: poiTypes[Math.floor(Math.random() * poiTypes.length)],
        lat: lat,
        lng: lng,
        name: `Business ${i + 1}`,
      });
    }

    return pois;
  }

  /**
   * Calculate bearing from point A to point B
   */
  private calculateBearing(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;

    const y = Math.sin(dLng) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) -
              Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng);

    let bearing = Math.atan2(y, x) * 180 / Math.PI;
    return (bearing + 360) % 360; // Normalize to 0-360
  }

  /**
   * Check if bearing falls within direction range
   */
  private isBearingInDirection(bearing: number, min: number, max: number): boolean {
    if (max > min) {
      return bearing >= min && bearing < max;
    } else {
      // Handle wrap-around (e.g., South direction)
      return bearing >= min || bearing < max;
    }
  }

  /**
   * Get POI relevance score for commercial analysis
   */
  private getPOIRelevanceScore(poiType: string): number {
    const relevanceMap: Record<string, number> = {
      'supermarket': 1.0, 'shopping_mall': 1.0, 'department_store': 0.95,
      'restaurant': 0.8, 'cafe': 0.8, 'fast_food': 0.75, 'bar': 0.75,
      'convenience_store': 0.7, 'bank': 0.7, 'pharmacy': 0.65,
      'clothes': 0.6, 'electronics': 0.55, 'bakery': 0.4, 'butcher': 0.4,
      'hairdresser': 0.35, 'optician': 0.35, 'post_office': 0.2,
      'library': 0.15, 'school': 0.8, 'hospital': 0.9, // Schools and hospitals attract lots of people
    };

    return relevanceMap[poiType] || 0.1;
  }

  /**
   * Calculate pedestrian flow potential for a direction
   */
  private calculatePedestrianFlowPotential(directionPOIs: any[], distances: number[]): number {
    if (directionPOIs.length === 0) return 0;

    // Base score from POI count and proximity
    let flowPotential = directionPOIs.length * 10; // 10 points per POI

    // Proximity bonus (closer POIs = higher flow)
    const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;
    const proximityBonus = Math.max(0, (500 - avgDistance) / 5); // Up to 100 points for very close POIs
    flowPotential += proximityBonus;

    // High-activity POI bonus
    const highActivityPOIs = directionPOIs.filter(poi =>
      this.HIGH_ACTIVITY_POI_TYPES.includes(poi.type)
    ).length;
    flowPotential += highActivityPOIs * 15;

    return Math.min(100, Math.round(flowPotential));
  }

  /**
   * Determine peak flow times based on POI types
   */
  private determinePeakFlowTimes(directionalData: Record<string, DirectionalPOIData>): string[] {
    const peakTimes: Set<string> = new Set();

    Object.values(directionalData).forEach(direction => {
      // Morning peaks from workplaces and schools
      if (direction.dominant_poi_types.includes('school') ||
          direction.dominant_poi_types.includes('bank') ||
          direction.dominant_poi_types.includes('cafe')) {
        peakTimes.add('07:00-09:00');
        peakTimes.add('08:00-10:00');
      }

      // Lunch peaks from restaurants and cafes
      if (direction.dominant_poi_types.includes('restaurant') ||
          direction.dominant_poi_types.includes('cafe')) {
        peakTimes.add('12:00-14:00');
      }

      // Evening peaks from restaurants and bars
      if (direction.dominant_poi_types.includes('restaurant') ||
          direction.dominant_poi_types.includes('bar')) {
        peakTimes.add('18:00-21:00');
        peakTimes.add('19:00-22:00');
      }

      // Shopping peaks
      if (direction.dominant_poi_types.includes('supermarket') ||
          direction.dominant_poi_types.includes('shopping_mall')) {
        peakTimes.add('17:00-19:00');
        peakTimes.add('10:00-12:00');
      }
    });

    return Array.from(peakTimes).sort();
  }

  /**
   * Calculate distance between two points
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
}
