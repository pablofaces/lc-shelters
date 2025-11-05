import { OverpassQueryBuilder } from './query-builder';
import { OverpassResultParser } from './result-parser';
import { CacheManager } from './cache-manager';
import {
  EnrichmentQuery,
  EnrichmentResult,
  OverpassResponse,
  OverpassQueryOptions,
  RateLimitConfig
} from './types';

export interface OSMEnrichmentClientConfig {
  baseUrl?: string;
  queryOptions?: Partial<OverpassQueryOptions>;
  rateLimitConfig?: Partial<RateLimitConfig>;
  cacheTTL?: number; // milliseconds
  enableCache?: boolean;
}

const DEFAULT_CONFIG: Required<OSMEnrichmentClientConfig> = {
  baseUrl: 'https://overpass-api.de/api/interpreter',
  queryOptions: {},
  rateLimitConfig: {},
  cacheTTL: 3600000, // 1 hour
  enableCache: true
};

/**
 * Main client for OSM data enrichment
 */
export class OSMEnrichmentClient {
  private config: Required<OSMEnrichmentClientConfig>;
  private queryBuilder: OverpassQueryBuilder;
  private resultParser: OverpassResultParser;
  private cacheManager: CacheManager<OverpassResponse>;

  constructor(config: OSMEnrichmentClientConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.queryBuilder = new OverpassQueryBuilder(this.config.queryOptions);
    this.resultParser = new OverpassResultParser();
    this.cacheManager = new CacheManager<OverpassResponse>(this.config.rateLimitConfig);
  }

  /**
   * Enrich a location with OSM data
   */
  async enrichLocation(query: EnrichmentQuery): Promise<EnrichmentResult> {
    // Validate query
    const validation = OverpassQueryBuilder.validateQuery(query);
    if (!validation.valid) {
      throw new Error(`Invalid query: ${validation.errors.join(', ')}`);
    }

    // Check cache
    const cacheKey = CacheManager.generateCacheKey(query);
    if (this.config.enableCache) {
      const cached = this.cacheManager.get(cacheKey);
      if (cached) {
        console.log('Using cached OSM data');
        return this.resultParser.parseEnrichmentResult(cached, query);
      }
    }

    // Wait for rate limit
    await this.cacheManager.waitForRateLimit();

    // Build query
    const overpassQuery = this.queryBuilder.buildEnrichmentQuery(query);

    // Execute query
    const response = await this.executeQuery(overpassQuery);

    // Record request
    this.cacheManager.recordRequest();

    // Cache response
    if (this.config.enableCache) {
      this.cacheManager.set(cacheKey, response, this.config.cacheTTL);
    }

    // Parse and return result
    return this.resultParser.parseEnrichmentResult(response, query);
  }

  /**
   * Execute Overpass QL query
   */
  private async executeQuery(query: string): Promise<OverpassResponse> {
    try {
      const response = await fetch(this.config.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: `data=${encodeURIComponent(query)}`,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Overpass API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return data as OverpassResponse;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to execute OSM query: ${error.message}`);
      }
      throw new Error('Failed to execute OSM query: Unknown error');
    }
  }

  /**
   * Enrich multiple locations in batch
   */
  async enrichBatch(queries: EnrichmentQuery[]): Promise<EnrichmentResult[]> {
    const results: EnrichmentResult[] = [];

    for (const query of queries) {
      try {
        const result = await this.enrichLocation(query);
        results.push(result);
      } catch (error) {
        console.error(`Failed to enrich location ${query.latitude},${query.longitude}:`, error);
        // Continue with next query
      }
    }

    return results;
  }

  /**
   * Get POI counts for a location (lighter query)
   */
  async getPOICounts(
    latitude: number,
    longitude: number,
    radius: number
  ): Promise<Record<string, number>> {
    const query = this.queryBuilder.buildPOICountQuery(latitude, longitude, radius);
    
    await this.cacheManager.waitForRateLimit();
    const response = await this.executeQuery(query);
    this.cacheManager.recordRequest();

    const poiCounts = this.resultParser.countPOIsInRadius(
      response.elements,
      latitude,
      longitude,
      radius
    );

    return this.resultParser.groupPOIsByCategory(poiCounts);
  }

  /**
   * Get nearest road information
   */
  async getNearestRoad(
    latitude: number,
    longitude: number,
    maxDistance: number = 100
  ) {
    const query = this.queryBuilder.buildNearestRoadQuery(latitude, longitude, maxDistance);
    
    await this.cacheManager.waitForRateLimit();
    const response = await this.executeQuery(query);
    this.cacheManager.recordRequest();

    return this.resultParser.extractRoadInfo(response.elements, latitude, longitude);
  }

  /**
   * Test connection to Overpass API
   */
  async testConnection(): Promise<boolean> {
    try {
      const testQuery = '[out:json][timeout:10];node(1);out;';
      await this.executeQuery(testQuery);
      return true;
    } catch (error) {
      console.error('Overpass API connection test failed:', error);
      return false;
    }
  }

  /**
   * Get rate limit statistics
   */
  getRateLimitStats() {
    return this.cacheManager.getRateLimitStats();
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cacheManager.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      size: this.cacheManager.size(),
      ...this.getRateLimitStats()
    };
  }

  /**
   * Cleanup expired cache entries
   */
  cleanupCache(): number {
    return this.cacheManager.cleanup();
  }
}

// Export a default instance
export const osmClient = new OSMEnrichmentClient();
