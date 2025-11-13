/**
 * ShowsHappening Event Scraper
 * Scrapes events from showshappening.com
 */

import type { Event, EventCategoryName } from '@/domain/entities/events';
import { eventDeduplicationService } from '../EventDeduplicationService';
import { geocodingService } from '../GeocodingService';
import { createClient } from '@supabase/supabase-js';

// Support both Vite (import.meta.env) and Node.js (process.env)
const supabaseUrl = typeof import.meta !== 'undefined' && import.meta.env 
  ? import.meta.env.VITE_SUPABASE_URL 
  : process.env.VITE_SUPABASE_URL;
const supabaseKey = typeof import.meta !== 'undefined' && import.meta.env 
  ? import.meta.env.VITE_SUPABASE_ANON_KEY 
  : process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl!, supabaseKey!);

interface ScrapeResult {
  total_found: number;
  new_events: number;
  updated_events: number;
  skipped_events: number;
  errors: Array<{ event: string; error: string }>;
}

export class ShowsHappeningScraper {
  private baseUrl = 'https://www.showshappening.com';
  
  /**
   * Scrape events from VisitMalta
   */
  async scrapeEvents(): Promise<ScrapeResult> {
    console.log('🌐 Starting VisitMalta scraper...\n');
    
    const result: ScrapeResult = {
      total_found: 0,
      new_events: 0,
      updated_events: 0,
      skipped_events: 0,
      errors: []
    };
    
    try {
      // Log scraping start
      await this.logScrapeStart();
      
      // Fetch events page
      const events = await this.fetchEvents();
      result.total_found = events.length;
      
      console.log(`📊 Found ${events.length} events\n`);
      
      // Process each event
      for (const event of events) {
        try {
          console.log(`📍 Processing: ${event.name}`);
          
          // Use deduplication service
          const processResult = await eventDeduplicationService.processScrapedEvent(event);
          
          if (processResult.action === 'created') {
            result.new_events++;
            console.log(`   ✅ Created new event`);
          } else if (processResult.action === 'updated') {
            result.updated_events++;
            console.log(`   ✅ Updated existing event`);
          } else {
            result.skipped_events++;
            console.log(`   ⏭️  Skipped`);
          }
          
        } catch (error: any) {
          result.errors.push({
            event: event.name || 'Unknown',
            error: error.message
          });
          console.error(`   ❌ Error: ${error.message}`);
        }
      }
      
      // Log scraping completion
      await this.logScrapeComplete(result);
      
      console.log(`\n${'='.repeat(60)}`);
      console.log(`📊 VISITMALTA SCRAPING COMPLETE`);
      console.log(`${'='.repeat(60)}`);
      console.log(`Total found: ${result.total_found}`);
      console.log(`New events: ${result.new_events}`);
      console.log(`Updated: ${result.updated_events}`);
      console.log(`Skipped: ${result.skipped_events}`);
      console.log(`Errors: ${result.errors.length}`);
      console.log(`${'='.repeat(60)}\n`);
      
      return result;
      
    } catch (error: any) {
      console.error('❌ Scraping failed:', error);
      await this.logScrapeFailed(error.message);
      throw error;
    }
  }
  
  /**
   * Fetch events from ShowsHappening website
   * Uses real web scraping to extract current event listings
   */
  private async fetchEvents(): Promise<Partial<Event>[]> {
    console.log('🔍 Fetching events from ShowsHappening.com...');
    
    try {
      const events: Partial<Event>[] = [];
      
      // Fetch the main events page
      const response = await fetch('https://www.showshappening.com', {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const html = await response.text();
      
      // Extract event URLs - pattern: /organizer-name/event-slug
      const eventUrlPattern = /showshappening\.com\/([\w-]+)\/([\w-]+)/g;
      const matches = [...html.matchAll(eventUrlPattern)];
      
      // Filter for actual event URLs (exclude navigation, footer, etc.)
      const excludePatterns = [
        'showsmanager', 'about', 'contact', 'terms', 'privacy', 
        'accessibility', 'cookie', 'login', 'signup', 'account',
        'facebook', 'instagram', 'twitter', 'youtube', 'api', 'static'
      ];
      
      const eventUrls = matches
        .filter(m => {
          const organizer = m[1].toLowerCase();
          const eventSlug = m[2].toLowerCase();
          
          // Exclude common non-event pages
          if (excludePatterns.some(pattern => organizer.includes(pattern) || eventSlug.includes(pattern))) {
            return false;
          }
          
          return true;
        })
        .map(m => ({
          url: `https://www.showshappening.com/${m[1]}/${m[2]}`,
          title: m[2].replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) // Convert slug to title
        }))
        .filter((v, i, a) => a.findIndex(t => t.url === v.url) === i) // Unique URLs
        .slice(0, 50); // Limit to 50 events per scrape
      
      console.log(`   Found ${eventUrls.length} potential events`);
      
      // For each event URL, fetch details
      for (const {url, title} of eventUrls) {
        try {
          const event = await this.fetchEventDetails(url, title);
          if (event) {
            events.push(event);
          }
          
          // Rate limiting: wait 500ms between requests
          await new Promise(resolve => setTimeout(resolve, 500));
          
        } catch (error: any) {
          console.error(`   ⚠️  Failed to fetch ${url}: ${error.message}`);
          continue;
        }
      }
      
      console.log(`   ✅ Successfully fetched ${events.length} events`);
      return events;
      
    } catch (error: any) {
      console.error(`❌ Failed to fetch events: ${error.message}`);
      throw error;
    }
  }
  
  /**
   * Fetch details for a specific event
   */
  private async fetchEventDetails(url: string, title: string): Promise<Partial<Event> | null> {
    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (!response.ok) {
        return null;
      }
      
      const html = await response.text();
      
      // Extract event details using regex patterns
      const descriptionMatch = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i);
      const dateMatch = html.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/i);
      const timeMatch = html.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
      
      // Better venue extraction - look for common patterns
      let venueMatch = html.match(/venue["\s:>]+([^<"]+)/i) 
        || html.match(/location["\s:>]+([^<"]+)/i)
        || html.match(/at\s+([A-Z][^<,]+(?:Theatre|Hall|Centre|Center|Arena|Stadium|Church|Cathedral|Palace|Museum|Gallery|Hotel))/i);
      
      // Parse date
      let startDate = new Date();
      if (dateMatch) {
        const months: {[key: string]: number} = {
          'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
          'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
        };
        startDate = new Date(
          parseInt(dateMatch[3]),
          months[dateMatch[2]],
          parseInt(dateMatch[1])
        );
      }
      
      // Determine category based on title/description
      const category = this.determineCategory(title, descriptionMatch?.[1] || '') as EventCategoryName;
      
      // Extract organizer from URL
      const organizerMatch = url.match(/\.com\/([^\/]+)\//);
      const organizer = organizerMatch ? organizerMatch[1].replace(/-/g, ' ') : 'Unknown';
      
      // Determine locality
      const locality = this.determineLocality(title, descriptionMatch?.[1] || '', venueMatch?.[1] || '');
      
      // Extract venue name
      const venueName = venueMatch?.[1]?.trim() || 'TBA';
      
      // Geocode the venue to get coordinates
      let lat: number | undefined;
      let lng: number | undefined;
      let venue_address: string | undefined;
      
      console.log(`   📍 Geocoding: ${venueName}, ${locality}`);
      
      if (venueName !== 'TBA') {
        const geocodeResult = await geocodingService.geocodeVenue(venueName, locality);
        if (geocodeResult.success && geocodeResult.result) {
          lat = geocodeResult.result.lat;
          lng = geocodeResult.result.lng;
          venue_address = geocodeResult.result.formatted_address;
          console.log(`   ✅ Geocoded: ${lat}, ${lng}`);
        } else {
          console.log(`   ⚠️  Geocoding failed: ${geocodeResult.error}`);
        }
      }
      
      // If venue geocoding failed, try locality
      if (!lat || !lng) {
        console.log(`   📍 Using locality coordinates: ${locality}`);
        const localityResult = await geocodingService.getLocalityCoordinates(locality);
        if (localityResult.success && localityResult.result) {
          lat = localityResult.result.lat;
          lng = localityResult.result.lng;
          venue_address = venue_address || localityResult.result.formatted_address;
          console.log(`   ✅ Locality coords: ${lat}, ${lng}`);
        }
      }
      
      const event: Partial<Event> = {
        name: title,
        description: descriptionMatch?.[1] || title,
        event_type: category,
        category,
        locality: locality,
        venue_name: venueName,
        venue_address: venue_address,
        lat: lat,
        lng: lng,
        start_date: startDate.toISOString(),
        end_date: startDate.toISOString(),
        start_time: timeMatch ? `${timeMatch[1]}:${timeMatch[2]}` : undefined,
        expected_attendance: this.estimateAttendance(category),
        attendance_source: 'estimated',
        attendance_confidence: 0.5,
        impact_radius_meters: this.getDefaultRadius(category),
        impact_multiplier: this.getDefaultMultiplier(category),
        source: 'showshappening',
        source_id: this.extractEventId(url),
        source_url: url,
        ticket_url: url,
        organizer: organizer,
        tags: this.extractTags(title, descriptionMatch?.[1] || ''),
        status: 'pending',
        verified: false
      };
      
      return event;
      
    } catch (error: any) {
      console.error(`Failed to fetch event details: ${error.message}`);
      return null;
    }
  }
  
  /**
   * Helper: Extract event ID from URL
   */
  private extractEventId(url: string): string {
    const parts = url.split('/');
    return parts[parts.length - 1] || parts[parts.length - 2];
  }
  
  /**
   * Helper: Determine event category
   */
  private determineCategory(title: string, description: string): string {
    const text = `${title} ${description}`.toLowerCase();
    
    if (text.match(/concert|music|band|dj|performance/)) return 'concert';
    if (text.match(/festival|fest/)) return 'festival';
    if (text.match(/sport|match|game|race/)) return 'sports';
    if (text.match(/market|fair|bazaar/)) return 'market';
    if (text.match(/exhibition|expo|gallery|art/)) return 'exhibition';
    if (text.match(/conference|seminar|workshop/)) return 'conference';
    if (text.match(/cultural|theatre|opera|dance/)) return 'cultural';
    
    return 'cultural'; // Default
  }
  
  /**
   * Helper: Determine locality
   */
  private determineLocality(title: string, description: string, venue: string): string {
    const text = `${title} ${description} ${venue}`.toLowerCase();
    
    if (text.match(/valletta/)) return 'Valletta';
    if (text.match(/sliema/)) return 'Sliema';
    if (text.match(/paceville|st\.?\s*julian/)) return 'St. Julians';
    if (text.match(/mdina/)) return 'Mdina';
    if (text.match(/gozo|victoria/)) return 'Victoria';
    if (text.match(/marsaxlokk/)) return 'Marsaxlokk';
    if (text.match(/mellieha/)) return 'Mellieha';
    if (text.match(/bugibba/)) return 'Bugibba';
    
    return 'Valletta'; // Default to capital
  }
  
  /**
   * Helper: Estimate attendance based on category
   */
  private estimateAttendance(category: string): number {
    const estimates: {[key: string]: number} = {
      'festival': 5000,
      'concert': 1000,
      'sports': 2000,
      'cultural': 500,
      'market': 1500,
      'conference': 200,
      'exhibition': 300
    };
    return estimates[category] || 500;
  }
  
  /**
   * Helper: Get default radius for category
   */
  private getDefaultRadius(category: string): number {
    const radii: {[key: string]: number} = {
      'festival': 1000,
      'concert': 500,
      'sports': 750,
      'cultural': 500,
      'market': 400,
      'conference': 300,
      'exhibition': 400
    };
    return radii[category] || 500;
  }
  
  /**
   * Helper: Get default multiplier for category
   */
  private getDefaultMultiplier(category: string): number {
    const multipliers: {[key: string]: number} = {
      'festival': 2.0,
      'concert': 1.8,
      'sports': 1.6,
      'cultural': 1.5,
      'market': 1.4,
      'conference': 1.3,
      'exhibition': 1.4
    };
    return multipliers[category] || 1.5;
  }
  
  /**
   * Helper: Extract tags from text
   */
  private extractTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = [];
    
    if (text.match(/music/)) tags.push('music');
    if (text.match(/food/)) tags.push('food');
    if (text.match(/art/)) tags.push('art');
    if (text.match(/culture/)) tags.push('cultural');
    if (text.match(/family/)) tags.push('family');
    if (text.match(/free/)) tags.push('free');
    if (text.match(/outdoor/)) tags.push('outdoor');
    if (text.match(/night/)) tags.push('nightlife');
    
    return tags.length > 0 ? tags : ['event'];
  }
  
  /**
   * Log scraping start
   */
  private async logScrapeStart(): Promise<void> {
    await supabase
      .from('event_scraping_log')
      .insert({
        source: 'showshappening',
        scrape_started_at: new Date().toISOString(),
        status: 'running'
      });
  }
  
  /**
   * Log scraping completion
   */
  private async logScrapeComplete(result: ScrapeResult): Promise<void> {
    await supabase
      .from('event_scraping_log')
      .update({
        scrape_completed_at: new Date().toISOString(),
        status: 'completed',
        events_found: result.total_found,
        events_new: result.new_events,
        events_updated: result.updated_events,
        events_skipped: result.skipped_events
      })
      .eq('source', 'showshappening')
      .eq('status', 'running')
      .order('scrape_started_at', { ascending: false })
      .limit(1);
  }
  
  /**
   * Log scraping failure
   */
  private async logScrapeFailed(errorMessage: string): Promise<void> {
    await supabase
      .from('event_scraping_log')
      .update({
        scrape_completed_at: new Date().toISOString(),
        status: 'failed',
        error_message: errorMessage
      })
      .eq('source', 'showshappening')
      .eq('status', 'running')
      .order('scrape_started_at', { ascending: false })
      .limit(1);
  }
}

// Export singleton instance
export const showsHappeningScraper = new ShowsHappeningScraper();
