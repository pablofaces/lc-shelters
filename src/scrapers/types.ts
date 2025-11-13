/**
 * Types for Event Scraping System
 */

/**
 * Raw event data scraped from external sources
 */
export interface ScrapedEvent {
  // Basic info
  name: string;
  description?: string;
  eventType: string; // festival, concert, sports, religious, market, campaign
  category?: string; // music, food, culture, sports, seasonal, commercial
  
  // Event classification
  eventImpactType: 'traffic' | 'campaign' | 'both';
  
  // Traffic impact (for traffic events)
  affectsTraffic?: boolean;
  expectedAttendance?: number;
  affectedRadius?: number; // meters
  trafficMultiplier?: number; // 1.5 = +50% traffic
  
  // Campaign impact (for campaign events)
  affectsCampaigns?: boolean;
  campaignRelevanceScore?: number; // 0-1
  targetDemographics?: string[];
  relevantCategories?: string[];
  
  // Location
  location?: {
    lat: number;
    lng: number;
  };
  venueName?: string;
  locality?: string;
  address?: string;
  isNationwide?: boolean;
  
  // Timing
  startTime: Date;
  endTime?: Date;
  durationHours?: number;
  isMultiDay?: boolean;
  isRecurring?: boolean;
  recurrenceRule?: string;
  
  // Source metadata
  source: string; // visitmalta, showshappening, festa_calendar, sports_events, manual
  sourceUrl?: string;
  sourceId?: string;
  
  // Additional metadata
  imageUrl?: string;
  ticketPriceMin?: number;
  ticketPriceMax?: number;
  isFree?: boolean;
  
  // Status
  status?: 'confirmed' | 'cancelled' | 'postponed' | 'draft';
}

/**
 * Event after database insertion
 */
export interface Event extends ScrapedEvent {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string;
  isManual: boolean;
  verified: boolean;
  lastVerified?: Date;
}

/**
 * Scraper statistics
 */
export interface ScraperStats {
  source: string;
  totalScraped: number;
  successful: number;
  failed: number;
  duplicates: number;
  startTime: Date;
  endTime?: Date;
  durationMs?: number;
  errors: Array<{
    message: string;
    count: number;
  }>;
}

/**
 * Scraper configuration
 */
export interface ScraperConfig {
  source: string;
  enabled: boolean;
  maxRetries: number;
  retryDelayMs: number;
  timeoutMs: number;
  rateLimit?: {
    requestsPerMinute: number;
    requestsPerHour: number;
  };
}

/**
 * Date range for scraping
 */
export interface DateRange {
  start: Date;
  end: Date;
}

/**
 * Scraper result
 */
export interface ScraperResult {
  events: ScrapedEvent[];
  stats: ScraperStats;
  errors: Error[];
}
