# OSM Enrichment Service - Overpass API Integration

**Document:** 03-osm-enrichment-service.md  
**Status:** Design Complete  
**Last Updated:** 2025-10-31

---

## 🎯 Service Overview

The **OSM Enrichment Service** is responsible for:
1. Querying OpenStreetMap Overpass API for contextual data
2. Parsing and structuring raw OSM responses
3. Calculating derived metrics and scores
4. Managing async job processing and caching
5. Handling rate limiting and error recovery

**Architecture Pattern:** Following the existing `TomTomTrafficDensityClient` pattern for consistency.

---

## 📁 File Structure

```
src/lib/osm/
├── enrichment-client.ts          # Main Overpass API client
├── query-builder.ts              # Overpass QL query construction
├── result-parser.ts              # Parse OSM responses
├── scoring-engine.ts             # Calculate intelligence scores
├── classification-engine.ts      # Audience & zone classification
├── cache-manager.ts              # OSM data caching layer
└── types.ts                      # TypeScript interfaces

src/infrastructure/repositories/
└── OSMEnrichmentRepository.ts    # Database operations

src/services/
└── LocationIntelligenceService.ts # Orchestration service
```

---

## 🔧 Core Components

### 1. OSMEnrichmentClient (Overpass API Communication)

**File:** `src/lib/osm/enrichment-client.ts`

```typescript
import { OverpassQuery, OverpassResponse, OSMEnrichmentRequest } from './types';
import { buildOverpassQuery } from './query-builder';
import { CacheManager } from './cache-manager';

/**
 * OpenStreetMap Overpass API Client
 * Handles queries to Overpass API with caching and rate limiting
 */
export class OSMEnrichmentClient {
  private readonly baseUrl: string;
  private readonly timeout: number = 180; // seconds
  private readonly cache: CacheManager;
  private requestQueue: Promise<any>[] = [];
  private lastRequestTime: number = 0;
  private minRequestInterval: number = 1000; // 1 second between requests

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl || process.env.OVERPASS_API_URL || 
      'https://overpass-api.de/api/interpreter';
    this.cache = new CacheManager();
  }

  /**
   * Enrich a single site with OSM data
   */
  async enrichSite(
    siteId: string,
    latitude: number,
    longitude: number,
    options: {
      radii?: number[];           // [50, 100, 250, 500]
      poiTypes?: string[];        // Filter POI types
      includeRoadData?: boolean;
      forceRefresh?: boolean;
    } = {}
  ): Promise<OSMEnrichmentResult> {
    const {
      radii = [50, 100, 250, 500],
      poiTypes = [],
      includeRoadData = true,
      forceRefresh = false
    } = options;

    try {
      // Check cache first (unless force refresh)
      if (!forceRefresh) {
        const cached = await this.cache.get(siteId);
        if (cached && !this.cache.isExpired(cached)) {
          console.log(`Using cached OSM data for site ${siteId}`);
          return cached;
        }
      }

      // Execute queries for each radius
      const results = await Promise.all(
        radii.map(radius => this.queryRadius(latitude, longitude, radius, poiTypes))
      );

      // Query immediate road context
      const roadContext = includeRoadData 
        ? await this.queryRoadContext(latitude, longitude)
        : null;

      // Combine results
      const enrichmentData: OSMEnrichmentResult = {
        siteId,
        coordinates: { lat: latitude, lng: longitude },
        queryTimestamp: new Date().toISOString(),
        radiusResults: radii.reduce((acc, radius, index) => {
          acc[`${radius}m`] = results[index];
          return acc;
        }, {} as Record<string, RadiusQueryResult>),
        roadContext,
        rawResponses: results.map(r => r.rawResponse)
      };

      // Cache the results
      await this.cache.set(siteId, enrichmentData, 30 * 24 * 60 * 60); // 30 days

      return enrichmentData;

    } catch (error) {
      console.error(`Failed to enrich site ${siteId}:`, error);
      throw new Error(`OSM enrichment failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Query OSM data within a radius
   */
  private async queryRadius(
    lat: number,
    lng: number,
    radiusMeters: number,
    poiTypes: string[]
  ): Promise<RadiusQueryResult> {
    // Build Overpass QL query
    const query = buildOverpassQuery({
      center: { lat, lng },
      radius: radiusMeters,
      poiTypes,
      timeout: this.timeout
    });

    // Execute query with rate limiting
    await this.enforceRateLimit();
    const response = await this.executeQuery(query);

    // Parse POI counts
    const poiCounts = this.parsePOICounts(response);

    return {
      radius: radiusMeters,
      poiCounts,
      totalPOIs: Object.values(poiCounts).reduce((sum, count) => sum + count, 0),
      rawResponse: response
    };
  }

  /**
   * Query immediate road context (50m)
   */
  private async queryRoadContext(
    lat: number,
    lng: number
  ): Promise<RoadContext> {
    const query = buildOverpassQuery({
      center: { lat, lng },
      radius: 50,
      elementTypes: ['way'],
      tags: {
        highway: '*',
        surface: '*',
        lanes: '*',
        maxspeed: '*',
        lit: '*',
        sidewalk: '*'
      },
      timeout: this.timeout
    });

    await this.enforceRateLimit();
    const response = await this.executeQuery(query);

    return this.parseRoadContext(response, lat, lng);
  }

  /**
   * Execute Overpass query with retry logic
   */
  private async executeQuery(
    query: string,
    retries: number = 3
  ): Promise<OverpassResponse> {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const response = await fetch(this.baseUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: `data=${encodeURIComponent(query)}`
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data: OverpassResponse = await response.json();
        return data;

      } catch (error) {
        if (attempt === retries - 1) throw error;
        
        // Exponential backoff
        const delay = Math.pow(2, attempt) * 1000;
        console.warn(`Overpass query failed (attempt ${attempt + 1}/${retries}), retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw new Error('All retry attempts exhausted');
  }

  /**
   * Enforce rate limiting (max 1 request per second)
   */
  private async enforceRateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;

    if (timeSinceLastRequest < this.minRequestInterval) {
      const waitTime = this.minRequestInterval - timeSinceLastRequest;
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }

    this.lastRequestTime = Date.now();
  }

  /**
   * Parse POI counts from Overpass response
   */
  private parsePOICounts(response: OverpassResponse): Record<string, number> {
    const counts: Record<string, number> = {
      hotels: 0,
      restaurants: 0,
      cafes: 0,
      retail: 0,
      schools: 0,
      healthcare: 0,
      banks: 0,
      tourist_attractions: 0,
      entertainment: 0,
      offices: 0,
      parking: 0,
      beaches: 0,
      worship: 0,
      nightlife: 0
    };

    for (const element of response.elements) {
      const tags = element.tags || {};

      // Hotels
      if (tags.tourism === 'hotel' || tags.tourism === 'hostel' || tags.tourism === 'guest_house') {
        counts.hotels++;
      }

      // Restaurants & Cafes
      if (tags.amenity === 'restaurant') counts.restaurants++;
      if (tags.amenity === 'cafe' || tags.amenity === 'fast_food') counts.cafes++;

      // Retail
      if (tags.shop) counts.retail++;

      // Education
      if (tags.amenity === 'school' || tags.amenity === 'university' || tags.amenity === 'college') {
        counts.schools++;
      }

      // Healthcare
      if (tags.amenity === 'hospital' || tags.amenity === 'clinic' || tags.amenity === 'doctors') {
        counts.healthcare++;
      }

      // Banks & ATMs
      if (tags.amenity === 'bank' || tags.amenity === 'atm') counts.banks++;

      // Tourist attractions
      if (tags.tourism === 'attraction' || tags.tourism === 'museum' || tags.tourism === 'viewpoint') {
        counts.tourist_attractions++;
      }

      // Entertainment
      if (tags.amenity === 'cinema' || tags.amenity === 'theatre' || tags.leisure === 'park') {
        counts.entertainment++;
      }

      // Nightlife
      if (tags.amenity === 'nightclub' || tags.amenity === 'bar' || tags.amenity === 'pub') {
        counts.nightlife++;
      }

      // Offices
      if (tags.office || tags.building === 'office') counts.offices++;

      // Parking
      if (tags.amenity === 'parking') counts.parking++;

      // Beaches
      if (tags.natural === 'beach' || tags.leisure === 'beach_resort') counts.beaches++;

      // Places of worship
      if (tags.amenity === 'place_of_worship') counts.worship++;
    }

    return counts;
  }

  /**
   * Parse road context from nearest highway
   */
  private parseRoadContext(
    response: OverpassResponse,
    targetLat: number,
    targetLng: number
  ): RoadContext {
    // Find nearest highway element
    let nearestRoad: any = null;
    let minDistance = Infinity;

    for (const element of response.elements) {
      if (element.type !== 'way') continue;
      if (!element.tags?.highway) continue;

      // Calculate distance to road (simplified - use first node)
      if (element.geometry && element.geometry.length > 0) {
        const firstNode = element.geometry[0];
        const distance = this.calculateDistance(
          targetLat, targetLng,
          firstNode.lat, firstNode.lon
        );

        if (distance < minDistance) {
          minDistance = distance;
          nearestRoad = element;
        }
      }
    }

    if (!nearestRoad) {
      return {
        roadName: null,
        roadType: null,
        speedLimit: null,
        lanes: null,
        hasSidewalk: false,
        hasLighting: false,
        nearestIntersectionDistance: null
      };
    }

    const tags = nearestRoad.tags;

    return {
      roadName: tags.name || null,
      roadType: tags.highway || null,
      speedLimit: tags.maxspeed ? parseInt(tags.maxspeed) : null,
      lanes: tags.lanes ? parseInt(tags.lanes) : null,
      hasSidewalk: tags.sidewalk === 'yes' || tags.sidewalk === 'both',
      hasLighting: tags.lit === 'yes',
      nearestIntersectionDistance: minDistance
    };
  }

  /**
   * Calculate distance between two coordinates (Haversine formula)
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371e3; // Earth radius in meters
    const φ1 = lat1 * Math.PI / 180;
    const φ2 = lat2 * Math.PI / 180;
    const Δφ = (lat2 - lat1) * Math.PI / 180;
    const Δλ = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Calculate distance to coastline
   */
  async getDistanceToCoast(lat: number, lng: number): Promise<number | null> {
    const query = buildOverpassQuery({
      center: { lat, lng },
      radius: 5000, // Search within 5km
      elementTypes: ['way', 'relation'],
      tags: { natural: 'coastline' },
      timeout: this.timeout
    });

    await this.enforceRateLimit();
    const response = await this.executeQuery(query);

    if (response.elements.length === 0) return null;

    // Find closest coastline point
    let minDistance = Infinity;
    for (const element of response.elements) {
      if (element.geometry) {
        for (const node of element.geometry) {
          const distance = this.calculateDistance(lat, lng, node.lat, node.lon);
          if (distance < minDistance) {
            minDistance = distance;
          }
        }
      }
    }

    return minDistance < 5000 ? minDistance : null;
  }

  /**
   * Batch enrich multiple sites
   */
  async enrichBatch(
    sites: Array<{ id: string; lat: number; lng: number }>,
    options: {
      concurrency?: number;
      onProgress?: (completed: number, total: number) => void;
    } = {}
  ): Promise<Map<string, OSMEnrichmentResult>> {
    const { concurrency = 3, onProgress } = options;
    const results = new Map<string, OSMEnrichmentResult>();
    const queue = [...sites];
    let completed = 0;

    // Process in batches with concurrency limit
    while (queue.length > 0) {
      const batch = queue.splice(0, concurrency);
      const batchResults = await Promise.allSettled(
        batch.map(site => this.enrichSite(site.id, site.lat, site.lng))
      );

      batchResults.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          results.set(batch[index].id, result.value);
        } else {
          console.error(`Failed to enrich site ${batch[index].id}:`, result.reason);
        }
      });

      completed += batch.length;
      if (onProgress) {
        onProgress(completed, sites.length);
      }
    }

    return results;
  }
}

// Export singleton instance
export const osmEnrichmentClient = new OSMEnrichmentClient();
```

---

### 2. Query Builder (Overpass QL Construction)

**File:** `src/lib/osm/query-builder.ts`

```typescript
import { OverpassQueryConfig } from './types';

/**
 * Build Overpass QL query string
 */
export function buildOverpassQuery(config: OverpassQueryConfig): string {
  const {
    center,
    radius,
    poiTypes = [],
    elementTypes = ['node', 'way', 'relation'],
    tags = {},
    timeout = 180
  } = config;

  const { lat, lng } = center;

  // Start query with timeout and output format
  let query = `[out:json][timeout:${timeout}];\n`;
  query += `(\n`;

  // If specific POI types requested
  if (poiTypes.length > 0) {
    for (const poiType of poiTypes) {
      const tagFilter = getPOITagFilter(poiType);
      for (const elementType of elementTypes) {
        query += `  ${elementType}${tagFilter}(around:${radius},${lat},${lng});\n`;
      }
    }
  }
  // Otherwise query with custom tags
  else if (Object.keys(tags).length > 0) {
    const tagFilter = buildTagFilter(tags);
    for (const elementType of elementTypes) {
      query += `  ${elementType}${tagFilter}(around:${radius},${lat},${lng});\n`;
    }
  }
  // Default: query all amenities and shops
  else {
    for (const elementType of elementTypes) {
      query += `  ${elementType}["amenity"](around:${radius},${lat},${lng});\n`;
      query += `  ${elementType}["shop"](around:${radius},${lat},${lng});\n`;
      query += `  ${elementType}["tourism"](around:${radius},${lat},${lng});\n`;
      query += `  ${elementType}["leisure"](around:${radius},${lat},${lng});\n`;
    }
  }

  query += `);\n`;
  query += `out geom;\n`;

  return query;
}

/**
 * Get tag filter for specific POI type
 */
function getPOITagFilter(poiType: string): string {
  const filters: Record<string, string> = {
    hotels: '["tourism"~"hotel|hostel|guest_house"]',
    restaurants: '["amenity"="restaurant"]',
    cafes: '["amenity"~"cafe|fast_food"]',
    retail: '["shop"]',
    schools: '["amenity"~"school|university|college"]',
    healthcare: '["amenity"~"hospital|clinic|doctors"]',
    banks: '["amenity"~"bank|atm"]',
    tourist_attractions: '["tourism"~"attraction|museum|viewpoint"]',
    entertainment: '["amenity"~"cinema|theatre"]["leisure"="park"]',
    nightlife: '["amenity"~"nightclub|bar|pub"]',
    offices: '["office"]',
    parking: '["amenity"="parking"]',
    beaches: '["natural"="beach"]["leisure"="beach_resort"]',
    worship: '["amenity"="place_of_worship"]'
  };

  return filters[poiType] || '';
}

/**
 * Build tag filter from tags object
 */
function buildTagFilter(tags: Record<string, string>): string {
  const filters = Object.entries(tags)
    .map(([key, value]) => {
      if (value === '*') return `["${key}"]`;
      return `["${key}"="${value}"]`;
    })
    .join('');

  return filters;
}

/**
 * Build query for coastline detection
 */
export function buildCoastlineQuery(lat: number, lng: number, searchRadius: number = 5000): string {
  return `
    [out:json][timeout:60];
    (
      way["natural"="coastline"](around:${searchRadius},${lat},${lng});
      relation["natural"="coastline"](around:${searchRadius},${lat},${lng});
    );
    out geom;
  `;
}
```

---

### 3. Scoring Engine (Calculate Intelligence Metrics)

**File:** `src/lib/osm/scoring-engine.ts`

```typescript
import { OSMEnrichmentResult, LocationIntelligenceScores } from './types';

/**
 * Calculate derived intelligence scores from OSM data
 */
export class ScoringEngine {
  /**
   * Calculate all intelligence scores
   */
  static calculateScores(
    enrichment: OSMEnrichmentResult,
    trafficData?: { daily_traffic: number; road_class: number },
    passengerData?: { annual_passengers: number }
  ): LocationIntelligenceScores {
    const poi250m = enrichment.radiusResults['250m']?.poiCounts || {};
    const poi500m = enrichment.radiusResults['500m']?.poiCounts || {};
    const roadContext = enrichment.roadContext;

    return {
      walkability: this.calculateWalkabilityScore(roadContext, poi250m),
      commercialIntensity: this.calculateCommercialIntensity(poi250m, poi500m),
      tourismScore: this.calculateTourismScore(enrichment, poi250m, poi500m),
      transitConnectivity: this.calculateTransitConnectivity(passengerData, roadContext),
      visibilityScore: this.calculateVisibilityScore(roadContext, trafficData)
    };
  }

  /**
   * Walkability Score (0-100)
   * Based on: sidewalks, crossings, POI density, pedestrian infrastructure
   */
  private static calculateWalkabilityScore(
    road: any,
    poi250m: Record<string, number>
  ): number {
    let score = 0;

    // Sidewalk presence (40 points)
    if (road?.hasSidewalk) score += 40;

    // Street lighting (20 points)
    if (road?.hasLighting) score += 20;

    // POI density within walking distance (30 points)
    const totalPOIs = Object.values(poi250m).reduce((sum, count) => sum + count, 0);
    if (totalPOIs > 50) score += 30;
    else if (totalPOIs > 25) score += 20;
    else if (totalPOIs > 10) score += 10;

    // Road type penalty (10 points)
    if (road?.roadType === 'residential' || road?.roadType === 'pedestrian') {
      score += 10;
    }

    return Math.min(100, score);
  }

  /**
   * Commercial Intensity (0-100)
   * Retail + restaurants + offices density
   */
  private static calculateCommercialIntensity(
    poi250m: Record<string, number>,
    poi500m: Record<string, number>
  ): number {
    const commercial250 = (poi250m.retail || 0) + (poi250m.restaurants || 0) + 
                          (poi250m.cafes || 0) + (poi250m.offices || 0);
    const commercial500 = (poi500m.retail || 0) + (poi500m.restaurants || 0) + 
                          (poi500m.cafes || 0) + (poi500m.offices || 0);

    // Weighted score (250m more important)
    const score = (commercial250 * 2 + commercial500) / 3;

    // Normalize to 0-100 scale
    // Assume 50+ commercial POIs within 250m = 100 score
    return Math.min(100, (score / 50) * 100);
  }

  /**
   * Tourism Score (0-100)
   * Hotels + attractions + beaches + coastal proximity
   */
  private static calculateTourismScore(
    enrichment: OSMEnrichmentResult,
    poi250m: Record<string, number>,
    poi500m: Record<string, number>
  ): number {
    let score = 0;

    // Hotels presence (30 points)
    const hotels = (poi250m.hotels || 0) + (poi500m.hotels || 0);
    if (hotels > 10) score += 30;
    else if (hotels > 5) score += 20;
    else if (hotels > 0) score += 10;

    // Tourist attractions (25 points)
    const attractions = (poi250m.tourist_attractions || 0) + (poi500m.tourist_attractions || 0);
    if (attractions > 5) score += 25;
    else if (attractions > 2) score += 15;
    else if (attractions > 0) score += 5;

    // Beaches nearby (25 points)
    if ((poi500m.beaches || 0) > 0) score += 25;

    // Coastal proximity (20 points)
    const distanceToCoast = enrichment.distanceToCoast;
    if (distanceToCoast !== null) {
      if (distanceToCoast < 200) score += 20;
      else if (distanceToCoast < 500) score += 15;
      else if (distanceToCoast < 1000) score += 10;
    }

    return Math.min(100, score);
  }

  /**
   * Transit Connectivity (0-100)
   * Bus routes + frequency + nearby stops
   */
  private static calculateTransitConnectivity(
    passengerData: any,
    roadContext: any
  ): number {
    let score = 0;

    // Annual passenger volume (70 points)
    const passengers = passengerData?.annual_passengers || 0;
    if (passengers > 500000) score += 70;
    else if (passengers > 250000) score += 50;
    else if (passengers > 100000) score += 30;
    else if (passengers > 25000) score += 15;

    // Road classification (30 points - better roads = better transit)
    if (roadContext?.roadType === 'primary') score += 30;
    else if (roadContext?.roadType === 'secondary') score += 20;
    else if (roadContext?.roadType === 'tertiary') score += 10;

    return Math.min(100, score);
  }

  /**
   * Visibility Score (0-100)
   * Road classification + speed limit + intersection proximity
   */
  private static calculateVisibilityScore(
    roadContext: any,
    trafficData: any
  ): number {
    let score = 0;

    // Road classification (40 points)
    const roadType = roadContext?.roadType;
    if (roadType === 'motorway' || roadType === 'trunk') score += 40;
    else if (roadType === 'primary') score += 35;
    else if (roadType === 'secondary') score += 25;
    else if (roadType === 'tertiary') score += 15;

    // Speed limit (30 points - slower = more viewing time)
    const speedLimit = roadContext?.speedLimit || trafficData?.speed_limit;
    if (speedLimit) {
      if (speedLimit <= 30) score += 30;
      else if (speedLimit <= 50) score += 25;
      else if (speedLimit <= 80) score += 15;
      else score += 5;
    }

    // Traffic volume (30 points)
    const dailyTraffic = trafficData?.daily_traffic || 0;
    if (dailyTraffic > 20000) score += 30;
    else if (dailyTraffic > 10000) score += 20;
    else if (dailyTraffic > 5000) score += 10;

    return Math.min(100, score);
  }
}
```

---

## ⚙️ TypeScript Interfaces

**File:** `src/lib/osm/types.ts`

```typescript
export interface OverpassQueryConfig {
  center: { lat: number; lng: number };
  radius: number;
  poiTypes?: string[];
  elementTypes?: ('node' | 'way' | 'relation')[];
  tags?: Record<string, string>;
  timeout?: number;
}

export interface OverpassResponse {
  version: number;
  generator: string;
  elements: OverpassElement[];
}

export interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
  nodes?: number[];
  members?: any[];
}

export interface OSMEnrichmentResult {
  siteId: string;
  coordinates: { lat: number; lng: number };
  queryTimestamp: string;
  radiusResults: Record<string, RadiusQueryResult>;
  roadContext: RoadContext | null;
  distanceToCoast?: number | null;
  rawResponses: OverpassResponse[];
}

export interface RadiusQueryResult {
  radius: number;
  poiCounts: Record<string, number>;
  totalPOIs: number;
  rawResponse: OverpassResponse;
}

export interface RoadContext {
  roadName: string | null;
  roadType: string | null;
  speedLimit: number | null;
  lanes: number | null;
  hasSidewalk: boolean;
  hasLighting: boolean;
  nearestIntersectionDistance: number | null;
}

export interface LocationIntelligenceScores {
  walkability: number;          // 0-100
  commercialIntensity: number;  // 0-100
  tourismScore: number;         // 0-100
  transitConnectivity: number;  // 0-100
  visibilityScore: number;      // 0-100
}
```

---

## ✅ Service Implementation Checklist

- [x] OSM Enrichment Client architecture
- [x] Overpass query builder
- [x] Result parser with POI extraction
- [x] Scoring engine for derived metrics
- [x] Rate limiting and caching
- [x] Batch processing support
- [x] Error handling and retries
- [ ] Classification engine (next doc)
- [ ] Cache manager implementation
- [ ] Integration tests
- [ ] Performance benchmarks

---

**Next Document:** [04-api-specification.md](./04-api-specification.md) - REST API endpoints and programmatic integration
