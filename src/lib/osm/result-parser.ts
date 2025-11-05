import {
  OverpassResponse,
  OSMElement,
  OSMNode,
  OSMWay,
  POICounts,
  RoadInfo,
  EnrichmentResult,
  EnrichmentQuery,
  POI_CATEGORIES
} from './types';

/**
 * Parses OSM Overpass API responses and extracts enrichment data
 */
export class OverpassResultParser {
  /**
   * Parse full enrichment result
   */
  parseEnrichmentResult(
    response: OverpassResponse,
    query: EnrichmentQuery
  ): EnrichmentResult {
    const { latitude, longitude, radius } = query;

    return {
      query,
      timestamp: new Date().toISOString(),
      raw_response: response,
      poi_counts_50m: this.countPOIsInRadius(response.elements, latitude, longitude, 50),
      poi_counts_100m: this.countPOIsInRadius(response.elements, latitude, longitude, 100),
      poi_counts_250m: this.countPOIsInRadius(response.elements, latitude, longitude, 250),
      poi_counts_500m: this.countPOIsInRadius(response.elements, latitude, longitude, 500),
      road_info: this.extractRoadInfo(response.elements, latitude, longitude),
      nearest_intersection_distance: this.findNearestIntersection(response.elements, latitude, longitude),
      distance_to_coast: this.findDistanceToCoast(response.elements, latitude, longitude),
      nearest_landmark: this.findNearestLandmark(response.elements, latitude, longitude),
      locality: this.extractLocality(response.elements),
      district: this.extractDistrict(response.elements),
      completeness_score: this.calculateCompletenessScore(response.elements)
    };
  }

  /**
   * Count POIs within a specific radius
   */
  countPOIsInRadius(
    elements: OSMElement[],
    centerLat: number,
    centerLon: number,
    radius: number
  ): POICounts {
    const counts: POICounts = {};

    elements.forEach(element => {
      if (!element.tags) return;

      const distance = this.getElementDistance(element, centerLat, centerLon);
      if (distance === null || distance > radius) return;

      // Check each POI category
      Object.entries(POI_CATEGORIES).forEach(([category, values]) => {
        const tagValue = element.tags![category];
        if (tagValue && values.includes(tagValue)) {
          const key = `${category}:${tagValue}`;
          counts[key] = (counts[key] || 0) + 1;
        }
      });
    });

    return counts;
  }

  /**
   * Extract road information from nearest road
   */
  extractRoadInfo(
    elements: OSMElement[],
    centerLat: number,
    centerLon: number
  ): RoadInfo | undefined {
    // Find nearest road
    const roads = elements.filter(e => e.type === 'way' && e.tags?.highway);
    if (roads.length === 0) return undefined;

    const nearestRoad = roads.reduce((nearest, road) => {
      const distNearest = this.getElementDistance(nearest, centerLat, centerLon) || Infinity;
      const distCurrent = this.getElementDistance(road, centerLat, centerLon) || Infinity;
      return distCurrent < distNearest ? road : nearest;
    });

    const tags = nearestRoad.tags!;

    return {
      name: tags.name,
      type: tags.highway,
      speed_limit: tags.maxspeed ? parseInt(tags.maxspeed) : undefined,
      lanes: tags.lanes ? parseInt(tags.lanes) : undefined,
      has_sidewalk: tags.sidewalk ? tags.sidewalk !== 'no' : undefined,
      has_lighting: tags.lit ? tags.lit === 'yes' : undefined
    };
  }

  /**
   * Find nearest intersection distance
   */
  private findNearestIntersection(
    elements: OSMElement[],
    centerLat: number,
    centerLon: number
  ): number | undefined {
    const intersections = elements.filter(e => 
      e.type === 'node' && 
      (e.tags?.highway === 'crossing' || e.tags?.highway === 'traffic_signals')
    );

    if (intersections.length === 0) return undefined;

    const distances = intersections
      .map(i => this.getElementDistance(i, centerLat, centerLon))
      .filter((d): d is number => d !== null);

    return distances.length > 0 ? Math.min(...distances) : undefined;
  }

  /**
   * Find distance to nearest coastline
   */
  private findDistanceToCoast(
    elements: OSMElement[],
    centerLat: number,
    centerLon: number
  ): number | undefined {
    const coastlines = elements.filter(e => e.tags?.natural === 'coastline');
    if (coastlines.length === 0) return undefined;

    const distances = coastlines
      .map(c => this.getElementDistance(c, centerLat, centerLon))
      .filter((d): d is number => d !== null);

    return distances.length > 0 ? Math.min(...distances) : undefined;
  }

  /**
   * Find nearest landmark
   */
  private findNearestLandmark(
    elements: OSMElement[],
    centerLat: number,
    centerLon: number
  ): string | undefined {
    const landmarks = elements.filter(e => 
      e.tags?.historic || 
      e.tags?.tourism === 'attraction'
    );

    if (landmarks.length === 0) return undefined;

    const nearest = landmarks.reduce((nearest, landmark) => {
      const distNearest = this.getElementDistance(nearest, centerLat, centerLon) || Infinity;
      const distCurrent = this.getElementDistance(landmark, centerLat, centerLon) || Infinity;
      return distCurrent < distNearest ? landmark : nearest;
    });

    return nearest.tags?.name || nearest.tags?.historic || 'Unknown landmark';
  }

  /**
   * Extract locality (city/town name)
   */
  private extractLocality(elements: OSMElement[]): string | undefined {
    // Look for admin_level 8 or 9 (city/town)
    const locality = elements.find(e => 
      e.tags?.admin_level === '8' || 
      e.tags?.admin_level === '9'
    );

    return locality?.tags?.name;
  }

  /**
   * Extract district
   */
  private extractDistrict(elements: OSMElement[]): string | undefined {
    // Look for admin_level 6 or 7 (district/region)
    const district = elements.find(e => 
      e.tags?.admin_level === '6' || 
      e.tags?.admin_level === '7'
    );

    return district?.tags?.name;
  }

  /**
   * Calculate data completeness score (0-1)
   */
  private calculateCompletenessScore(elements: OSMElement[]): number {
    let score = 0;
    const maxScore = 10;

    // Has POIs (2 points)
    const hasPOIs = elements.some(e => e.tags?.amenity || e.tags?.shop);
    if (hasPOIs) score += 2;

    // Has roads (2 points)
    const hasRoads = elements.some(e => e.tags?.highway);
    if (hasRoads) score += 2;

    // Has road names (1 point)
    const hasRoadNames = elements.some(e => e.tags?.highway && e.tags?.name);
    if (hasRoadNames) score += 1;

    // Has road details (1 point)
    const hasRoadDetails = elements.some(e => 
      e.tags?.highway && (e.tags?.maxspeed || e.tags?.lanes)
    );
    if (hasRoadDetails) score += 1;

    // Has landmarks (1 point)
    const hasLandmarks = elements.some(e => e.tags?.historic || e.tags?.tourism);
    if (hasLandmarks) score += 1;

    // Has admin boundaries (1 point)
    const hasAdmin = elements.some(e => e.tags?.admin_level);
    if (hasAdmin) score += 1;

    // Has sidewalk info (1 point)
    const hasSidewalk = elements.some(e => e.tags?.sidewalk);
    if (hasSidewalk) score += 1;

    // Has lighting info (1 point)
    const hasLighting = elements.some(e => e.tags?.lit);
    if (hasLighting) score += 1;

    return score / maxScore;
  }

  /**
   * Get distance from element to point
   */
  private getElementDistance(
    element: OSMElement,
    lat: number,
    lon: number
  ): number | null {
    if (element.type === 'node') {
      return this.haversineDistance(lat, lon, element.lat, element.lon);
    } else if (element.type === 'way' && element.center) {
      return this.haversineDistance(lat, lon, element.center.lat, element.center.lon);
    }
    return null;
  }

  /**
   * Calculate haversine distance between two points (in meters)
   */
  private haversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number
  ): number {
    const R = 6371000; // Earth's radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Group POI counts by category
   */
  groupPOIsByCategory(poiCounts: POICounts): Record<string, number> {
    const grouped: Record<string, number> = {};

    Object.entries(poiCounts).forEach(([key, count]) => {
      const [category] = key.split(':');
      grouped[category] = (grouped[category] || 0) + count;
    });

    return grouped;
  }

  /**
   * Get top POI types
   */
  getTopPOIs(poiCounts: POICounts, limit = 10): Array<{ type: string; count: number }> {
    return Object.entries(poiCounts)
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }
}
