import type { CacheEntry } from './types.ts'

/**
 * Cache Manager
 * Handles OSM data caching to reduce API calls and improve performance
 */
export class CacheManager {
  private static instance: CacheManager
  private cache: Map<string, CacheEntry> = new Map()
  private readonly defaultTtlMinutes = 30 * 24 * 60 // 30 days in minutes

  static getInstance(): CacheManager {
    if (!CacheManager.instance) {
      CacheManager.instance = new CacheManager()
    }
    return CacheManager.instance
  }

  /**
   * Get cached data for a site
   */
  async get(siteId: string): Promise<CacheEntry | null> {
    const entry = this.cache.get(siteId)

    if (!entry) {
      return null
    }

    // Check if expired
    if (this.isExpired(entry)) {
      this.cache.delete(siteId)
      return null
    }

    return entry
  }

  /**
   * Store data in cache
   */
  async set(siteId: string, data: any, ttlMinutes?: number): Promise<void> {
    const entry: CacheEntry = {
      siteId,
      data,
      cachedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + (ttlMinutes || this.defaultTtlMinutes) * 60 * 1000).toISOString(),
    }

    this.cache.set(siteId, entry)
  }

  /**
   * Check if cache entry is expired
   */
  isExpired(entry: CacheEntry): boolean {
    return new Date() > new Date(entry.expiresAt)
  }

  /**
   * Clear expired entries
   */
  clearExpired(): void {
    const now = new Date()
    for (const [siteId, entry] of this.cache.entries()) {
      if (now > new Date(entry.expiresAt)) {
        this.cache.delete(siteId)
      }
    }
  }

  /**
   * Clear all cache
   */
  clearAll(): void {
    this.cache.clear()
  }

  /**
   * Get cache statistics
   */
  getStats(): { totalEntries: number; expiredEntries: number } {
    let expiredEntries = 0
    const now = new Date()

    for (const entry of this.cache.values()) {
      if (now > new Date(entry.expiresAt)) {
        expiredEntries++
      }
    }

    return {
      totalEntries: this.cache.size,
      expiredEntries,
    }
  }

  /**
   * Get cache size in bytes (rough estimate)
   */
  getSizeBytes(): number {
    let totalSize = 0

    for (const entry of this.cache.values()) {
      // Rough size calculation
      totalSize += JSON.stringify(entry).length * 2 // UTF-16 characters
    }

    return totalSize
  }
}

/**
 * Rate Limiter for Overpass API
 */
export class RateLimiter {
  private static instance: RateLimiter
  private requestTimes: number[] = []
  private readonly maxRequestsPerMinute = 30
  private readonly maxRequestsPerHour = 1000

  static getInstance(): RateLimiter {
    if (!RateLimiter.instance) {
      RateLimiter.instance = new RateLimiter()
    }
    return RateLimiter.instance
  }

  /**
   * Check if we can make a request
   */
  canMakeRequest(): boolean {
    const now = Date.now()
    const oneMinuteAgo = now - 60 * 1000
    const oneHourAgo = now - 60 * 60 * 1000

    // Clean old entries
    this.requestTimes = this.requestTimes.filter(time => time > oneHourAgo)

    // Check minute limit
    const requestsInLastMinute = this.requestTimes.filter(time => time > oneMinuteAgo).length
    if (requestsInLastMinute >= this.maxRequestsPerMinute) {
      return false
    }

    // Check hour limit
    const requestsInLastHour = this.requestTimes.length
    if (requestsInLastHour >= this.maxRequestsPerHour) {
      return false
    }

    return true
  }

  /**
   * Record a request
   */
  recordRequest(): void {
    this.requestTimes.push(Date.now())
  }

  /**
   * Get time to wait until next request is allowed
   */
  getTimeToWait(): number {
    if (this.canMakeRequest()) {
      return 0
    }

    const now = Date.now()
    const oneMinuteAgo = now - 60 * 1000
    const recentRequests = this.requestTimes.filter(time => time > oneMinuteAgo)

    if (recentRequests.length >= this.maxRequestsPerMinute) {
      const oldestRecentRequest = Math.min(...recentRequests)
      return (oldestRecentRequest + 60 * 1000) - now
    }

    return 1000 // Default 1 second wait
  }

  /**
   * Wait until we can make a request
   */
  async waitForRequest(): Promise<void> {
    const waitTime = this.getTimeToWait()
    if (waitTime > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
  }

  /**
   * Get rate limit status
   */
  getStatus(): { canMakeRequest: boolean; requestsInLastMinute: number; requestsInLastHour: number; timeToWait: number } {
    const now = Date.now()
    const oneMinuteAgo = now - 60 * 1000
    const oneHourAgo = now - 60 * 60 * 1000

    // Clean old entries
    this.requestTimes = this.requestTimes.filter(time => time > oneHourAgo)

    const requestsInLastMinute = this.requestTimes.filter(time => time > oneMinuteAgo).length
    const requestsInLastHour = this.requestTimes.length

    return {
      canMakeRequest: this.canMakeRequest(),
      requestsInLastMinute,
      requestsInLastHour,
      timeToWait: this.getTimeToWait(),
    }
  }
}
