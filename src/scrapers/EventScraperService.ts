/**
 * Event Scraper Service
 * Orchestrates multiple event scrapers and manages event data
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { ScrapedEvent, ScraperResult, ScraperStats, DateRange } from './types';

/**
 * Interface that all event scrapers must implement
 */
export interface EventScraper {
  source: string;
  scrape(startDate: Date, endDate: Date): Promise<ScrapedEvent[]>;
}

/**
 * Service for managing event scrapers
 */
export class EventScraperService {
  private scrapers: EventScraper[];
  private supabase: SupabaseClient;

  constructor(
    supabaseUrl: string = process.env.VITE_SUPABASE_URL!,
    supabaseKey: string = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY!
  ) {
    this.scrapers = [];
    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  /**
   * Register a scraper
   */
  registerScraper(scraper: EventScraper): void {
    console.log(`[EventScraperService] Registering scraper: ${scraper.source}`);
    this.scrapers.push(scraper);
  }

  /**
   * Scrape events from all registered scrapers
   */
  async scrapeAll(dateRange?: DateRange): Promise<ScraperResult[]> {
    const startDate = dateRange?.start || new Date();
    const endDate = dateRange?.end || this.getDefaultEndDate();

    console.log(`[EventScraperService] Scraping events from ${startDate.toISOString()} to ${endDate.toISOString()}`);
    console.log(`[EventScraperService] Active scrapers: ${this.scrapers.length}`);

    const results: ScraperResult[] = [];

    for (const scraper of this.scrapers) {
      try {
        const result = await this.scrapeFromSource(scraper, startDate, endDate);
        results.push(result);
      } catch (error) {
        console.error(`[EventScraperService] Scraper ${scraper.source} failed:`, error);
        results.push({
          events: [],
          stats: this.createFailedStats(scraper.source, error as Error),
          errors: [error as Error]
        });
      }
    }

    return results;
  }

  /**
   * Scrape from a single source
   */
  private async scrapeFromSource(
    scraper: EventScraper,
    startDate: Date,
    endDate: Date
  ): Promise<ScraperResult> {
    const stats: ScraperStats = {
      source: scraper.source,
      totalScraped: 0,
      successful: 0,
      failed: 0,
      duplicates: 0,
      startTime: new Date(),
      errors: []
    };

    console.log(`[EventScraperService] Starting scraper: ${scraper.source}`);

    try {
      const events = await scraper.scrape(startDate, endDate);
      stats.totalScraped = events.length;
      stats.successful = events.length;
      stats.endTime = new Date();
      stats.durationMs = stats.endTime.getTime() - stats.startTime.getTime();

      console.log(`[EventScraperService] ${scraper.source} scraped ${events.length} events in ${stats.durationMs}ms`);

      return {
        events,
        stats,
        errors: []
      };
    } catch (error) {
      stats.failed = 1;
      stats.endTime = new Date();
      stats.durationMs = stats.endTime.getTime() - stats.startTime.getTime();
      stats.errors.push({
        message: (error as Error).message,
        count: 1
      });

      console.error(`[EventScraperService] ${scraper.source} failed:`, error);

      return {
        events: [],
        stats,
        errors: [error as Error]
      };
    }
  }

  /**
   * Upsert events to database
   */
  async upsertEvents(events: ScrapedEvent[]): Promise<{
    inserted: number;
    updated: number;
    failed: number;
    errors: Array<{ event: string; error: string }>;
  }> {
    console.log(`[EventScraperService] Upserting ${events.length} events to database`);

    let inserted = 0;
    let updated = 0;
    let failed = 0;
    const errors: Array<{ event: string; error: string }> = [];

    for (const event of events) {
      try {
        const { data, error } = await this.supabase
          .from('events')
          .upsert({
            name: event.name,
            description: event.description,
            event_type: event.eventType,
            category: event.category,
            event_impact_type: event.eventImpactType,
            affects_traffic: event.affectsTraffic ?? (event.eventImpactType === 'traffic' || event.eventImpactType === 'both'),
            expected_attendance: event.expectedAttendance,
            affected_radius_meters: event.affectedRadius || 500,
            traffic_multiplier: event.trafficMultiplier,
            affects_campaigns: event.affectsCampaigns ?? (event.eventImpactType === 'campaign' || event.eventImpactType === 'both'),
            campaign_relevance_score: event.campaignRelevanceScore,
            target_demographics: event.targetDemographics,
            relevant_categories: event.relevantCategories,
            location: event.location ? `POINT(${event.location.lng} ${event.location.lat})` : null,
            venue_name: event.venueName,
            locality: event.locality,
            address: event.address,
            is_nationwide: event.isNationwide || false,
            start_time: event.startTime.toISOString(),
            end_time: event.endTime?.toISOString(),
            duration_hours: event.durationHours,
            is_multi_day: event.isMultiDay || false,
            is_recurring: event.isRecurring || false,
            recurrence_rule: event.recurrenceRule,
            source: event.source,
            source_url: event.sourceUrl,
            source_id: event.sourceId,
            image_url: event.imageUrl,
            ticket_price_min: event.ticketPriceMin,
            ticket_price_max: event.ticketPriceMax,
            is_free: event.isFree || false,
            status: event.status || 'confirmed',
            is_manual: false,
            verified: false,
            updated_at: new Date().toISOString()
          }, {
            onConflict: 'name,start_time',
            ignoreDuplicates: false
          })
          .select();

        if (error) {
          failed++;
          errors.push({
            event: event.name,
            error: error.message
          });
          console.error(`[EventScraperService] Failed to upsert event "${event.name}":`, error);
        } else {
          // Check if it was an insert or update
          if (data && data.length > 0) {
            inserted++;
          } else {
            updated++;
          }
        }
      } catch (error) {
        failed++;
        errors.push({
          event: event.name,
          error: (error as Error).message
        });
        console.error(`[EventScraperService] Exception upserting event "${event.name}":`, error);
      }
    }

    console.log(`[EventScraperService] Upsert complete: ${inserted} inserted, ${updated} updated, ${failed} failed`);

    return { inserted, updated, failed, errors };
  }

  /**
   * Get events from database
   */
  async getEvents(filters?: {
    startDate?: Date;
    endDate?: Date;
    eventType?: string;
    locality?: string;
    source?: string;
  }) {
    let query = this.supabase
      .from('events')
      .select('*')
      .order('start_time', { ascending: true });

    if (filters?.startDate) {
      query = query.gte('start_time', filters.startDate.toISOString());
    }

    if (filters?.endDate) {
      query = query.lte('start_time', filters.endDate.toISOString());
    }

    if (filters?.eventType) {
      query = query.eq('event_type', filters.eventType);
    }

    if (filters?.locality) {
      query = query.eq('locality', filters.locality);
    }

    if (filters?.source) {
      query = query.eq('source', filters.source);
    }

    const { data, error } = await query;

    if (error) {
      console.error('[EventScraperService] Error fetching events:', error);
      throw error;
    }

    return data || [];
  }

  /**
   * Get scraper statistics
   */
  async getScraperStatistics() {
    const { data, error } = await this.supabase
      .from('events')
      .select('source, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[EventScraperService] Error fetching statistics:', error);
      return {};
    }

    const stats: Record<string, { total: number; lastScraped?: Date }> = {};

    for (const event of data || []) {
      if (!stats[event.source]) {
        stats[event.source] = {
          total: 0,
          lastScraped: new Date(event.created_at)
        };
      }
      stats[event.source].total++;
    }

    return stats;
  }

  /**
   * Delete old events
   */
  async cleanupOldEvents(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const { data, error } = await this.supabase
      .from('events')
      .delete()
      .lt('end_time', cutoffDate.toISOString())
      .select();

    if (error) {
      console.error('[EventScraperService] Error cleaning up events:', error);
      throw error;
    }

    const deletedCount = data?.length || 0;
    console.log(`[EventScraperService] Cleaned up ${deletedCount} old events`);

    return deletedCount;
  }

  /**
   * Get default end date (90 days from now)
   */
  private getDefaultEndDate(): Date {
    const date = new Date();
    date.setDate(date.getDate() + 90);
    return date;
  }

  /**
   * Create failed stats object
   */
  private createFailedStats(source: string, error: Error): ScraperStats {
    return {
      source,
      totalScraped: 0,
      successful: 0,
      failed: 1,
      duplicates: 0,
      startTime: new Date(),
      endTime: new Date(),
      durationMs: 0,
      errors: [{
        message: error.message,
        count: 1
      }]
    };
  }
}

// Export singleton instance
export const eventScraperService = new EventScraperService();
