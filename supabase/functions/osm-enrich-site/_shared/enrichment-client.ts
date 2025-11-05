import type { EnrichmentRequest, EnrichmentResult, OSMResponse } from './types.ts'
import { buildOverpassQuery, validateQueryParams } from './query-builder.ts'
import { parseOSMResponse } from './result-parser.ts'
import { ScoringEngine } from './scoring-engine.ts'
import { ClassificationEngine } from './classification-engine.ts'
import { CacheManager, RateLimiter } from './cache-manager.ts'

/**
 * Main OSM Enrichment Client
 * Orchestrates the complete OSM enrichment process
 */
export class OSMEnrichmentClient {
  private readonly overpassUrl: string
  private readonly cache: CacheManager
  private readonly rateLimiter: RateLimiter
  private readonly defaultTimeout: number = 60
  private readonly defaultRadii = [50, 100, 250, 500]

  constructor(overpassUrl?: string) {
    this.overpassUrl = overpassUrl || 'https://overpass-api.de/api/interpreter'
    this.cache = CacheManager.getInstance()
    this.rateLimiter = RateLimiter.getInstance()
  }

  /**
   * Enrich a single site with OSM data
   */
  async enrichSite(request: EnrichmentRequest): Promise<EnrichmentResult> {
    const startTime = Date.now()

    // Validate request
    this.validateRequest(request)

    const {
      siteId,
      latitude,
      longitude,
      radii = this.defaultRadii,
    } = request

    console.log(`Enriching site ${siteId} at ${latitude}, ${longitude}`)

    // Check cache first (unless force refresh)
    if (!request.forceRefresh) {
      const cached = await this.cache.get(siteId)
      if (cached) {
        console.log(`Using cached OSM data for site ${siteId}`)
        return cached.data
      }
    }

    // Wait for rate limit if necessary
    await this.rateLimiter.waitForRequest()
    this.rateLimiter.recordRequest()

    // Build and execute Overpass query
    const query = buildOverpassQuery({
      latitude,
      longitude,
      radii,
      timeout: this.defaultTimeout,
      includeRoads: true,
      includePOIs: true,
      includeBuildings: true,
      includeNaturalFeatures: true,
    })

    console.log(`Executing Overpass query for site ${siteId}`)

    const osmResponse = await this.executeOverpassQuery(query)
    const processingTime = Date.now() - startTime

    // Parse and analyze OSM data
    console.log(`Parsing OSM response (${osmResponse.elements?.length || 0} elements)`)
    const parsedData = parseOSMResponse(osmResponse, latitude, longitude, radii)

    // Calculate intelligence scores
    console.log(`Calculating intelligence scores for site ${siteId}`)
    const scores = ScoringEngine.calculateScores(parsedData)

    // Generate location intelligence
    console.log(`Generating location intelligence classification`)
    const intelligence = ClassificationEngine.classifyLocation(parsedData, scores)

    // Create result
    const result: EnrichmentResult = {
      siteId,
      parsedData,
      intelligence,
      rawOSMResponse: osmResponse,
      metadata: {
        queryTimestamp: new Date().toISOString(),
        processingTimeMs: processingTime,
        elementsProcessed: osmResponse.elements?.length || 0,
        completenessScore: parsedData.completenessScore,
      },
    }

    // Cache the result
    await this.cache.set(siteId, result)

    console.log(`Enrichment completed for site ${siteId} (${processingTime}ms)`)
    return result
  }

  /**
   * Execute Overpass query
   */
  private async executeOverpassQuery(query: string): Promise<OSMResponse> {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.defaultTimeout * 1000)

    try {
      const response = await fetch(this.overpassUrl, {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent': 'OSM-Enrichment-Service/1.0',
        },
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        throw new Error(`Overpass API error: ${response.status} ${response.statusText}`)
      }

      const data: OSMResponse = await response.json()

      // Validate response
      if (!data.elements) {
        throw new Error('Invalid OSM response: missing elements array')
      }

      return data
    } catch (error) {
      clearTimeout(timeoutId)

      if (error.name === 'AbortError') {
        throw new Error(`Overpass query timeout after ${this.defaultTimeout} seconds`)
      }

      throw error
    }
  }

  /**
   * Validate enrichment request
   */
  private validateRequest(request: EnrichmentRequest): void {
    if (!request.siteId || typeof request.siteId !== 'string') {
      throw new Error('Invalid siteId: must be a non-empty string')
    }

    if (typeof request.latitude !== 'number' || request.latitude < -90 || request.latitude > 90) {
      throw new Error('Invalid latitude: must be a number between -90 and 90')
    }

    if (typeof request.longitude !== 'number' || request.longitude < -180 || request.longitude > 180) {
      throw new Error('Invalid longitude: must be a number between -180 and 180')
    }

    if (request.radii) {
      validateQueryParams(request.latitude, request.longitude, request.radii)
    }
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return this.cache.getStats()
  }

  /**
   * Get rate limiter status
   */
  getRateLimitStatus() {
    return this.rateLimiter.getStatus()
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clearAll()
  }

  /**
   * Clear expired cache entries
   */
  clearExpiredCache(): void {
    this.cache.clearExpired()
  }
}
