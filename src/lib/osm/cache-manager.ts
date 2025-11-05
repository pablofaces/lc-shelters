import { CacheEntry, RateLimitConfig, DEFAULT_RATE_LIMIT } from './types';

/**
 * Manages caching and rate limiting for OSM API requests
 */
export class CacheManager<T = any> {
  private cache: Map<string, CacheEntry<T>> = new Map();
  private requestTimestamps: number[] = [];
  private rateLimitConfig: RateLimitConfig;

  constructor(rateLimitConfig: Partial<RateLimitConfig> = {}) {
    this.rateLimitConfig = { ...DEFAULT_RATE_LIMIT, ...rateLimitConfig };
  }

  /**
   * Get cached data if available and not expired
   */
  get(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) return null;
    
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data;
  }

  /**
   * Set cache entry with TTL
   */
  set(key: string, data: T, ttlMs: number = 3600000): void {
    // Default TTL: 1 hour
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      expiresAt: Date.now() + ttlMs
    };
    
    this.cache.set(key, entry);
  }

  /**
   * Clear specific cache entry
   */
  delete(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Clean up expired entries
   */
  cleanup(): number {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        removed++;
      }
    }

    return removed;
  }

  /**
   * Check if rate limit allows request
   */
  canMakeRequest(): boolean {
    const now = Date.now();
    
    // Clean up old timestamps (older than 1 day)
    this.requestTimestamps = this.requestTimestamps.filter(
      ts => now - ts < 86400000 // 24 hours
    );

    // Check per-minute limit
    const recentRequests = this.requestTimestamps.filter(
      ts => now - ts < 60000 // 1 minute
    );
    
    if (recentRequests.length >= this.rateLimitConfig.requestsPerMinute) {
      return false;
    }

    // Check per-day limit
    if (this.requestTimestamps.length >= this.rateLimitConfig.requestsPerDay) {
      return false;
    }

    // Check minimum delay
    if (this.requestTimestamps.length > 0) {
      const lastRequest = this.requestTimestamps[this.requestTimestamps.length - 1];
      if (now - lastRequest < this.rateLimitConfig.minDelayMs) {
        return false;
      }
    }

    return true;
  }

  /**
   * Record a request timestamp
   */
  recordRequest(): void {
    this.requestTimestamps.push(Date.now());
  }

  /**
   * Get time until next request is allowed (in ms)
   */
  getTimeUntilNextRequest(): number {
    if (this.canMakeRequest()) return 0;

    const now = Date.now();
    
    // Check minimum delay
    if (this.requestTimestamps.length > 0) {
      const lastRequest = this.requestTimestamps[this.requestTimestamps.length - 1];
      const minDelayRemaining = this.rateLimitConfig.minDelayMs - (now - lastRequest);
      if (minDelayRemaining > 0) return minDelayRemaining;
    }

    // Check per-minute limit
    const recentRequests = this.requestTimestamps.filter(
      ts => now - ts < 60000
    );
    
    if (recentRequests.length >= this.rateLimitConfig.requestsPerMinute) {
      const oldestRecent = Math.min(...recentRequests);
      return 60000 - (now - oldestRecent);
    }

    return 0;
  }

  /**
   * Wait until rate limit allows request
   */
  async waitForRateLimit(): Promise<void> {
    const waitTime = this.getTimeUntilNextRequest();
    if (waitTime > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }

  /**
   * Get rate limit statistics
   */
  getRateLimitStats(): {
    requestsLastMinute: number;
    requestsLastHour: number;
    requestsLastDay: number;
    canMakeRequest: boolean;
    timeUntilNextRequest: number;
  } {
    const now = Date.now();
    
    return {
      requestsLastMinute: this.requestTimestamps.filter(ts => now - ts < 60000).length,
      requestsLastHour: this.requestTimestamps.filter(ts => now - ts < 3600000).length,
      requestsLastDay: this.requestTimestamps.length,
      canMakeRequest: this.canMakeRequest(),
      timeUntilNextRequest: this.getTimeUntilNextRequest()
    };
  }

  /**
   * Generate cache key from query parameters
   */
  static generateCacheKey(params: Record<string, any>): string {
    const sorted = Object.keys(params)
      .sort()
      .map(key => `${key}=${JSON.stringify(params[key])}`)
      .join('&');
    
    return sorted;
  }
}
