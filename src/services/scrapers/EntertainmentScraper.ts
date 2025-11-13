/**
 * Entertainment.com.mt Event Scraper
 * Scrapes events from entertainment.com.mt
 * 
 * NOTE: This site may use JavaScript to load events.
 * If scraper returns 0 events, consider using Puppeteer/Playwright.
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

export class EntertainmentScraper {
  private baseUrl = 'https://www.entertainment.com.mt';
  
  async scrapeEvents(): Promise<ScrapeResult> {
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
      console.log(`📊 ENTERTAINMENT.COM.MT SCRAPING COMPLETE`);
      console.log(`${'='.repeat(60)}`);
      console.log(`Total found: ${result.total_found}`);
      console.log(`New events: ${result.new_events}`);
      console.log(`Updated: ${result.updated_events}`);
      console.log(`Skipped: ${result.skipped_events}`);
      console.log(`Errors: ${result.errors.length}`);
      console.log(`${'='.repeat(60)}\n`);
      
      return result;
      
    } catch (error: any) {
      console.error('❌ Scraping failed:', error.message);
      await this.logScrapeFailure(error.message);
      throw error;
    }
  }
  
  private async fetchEvents(): Promise<Partial<Event>[]> {
    console.log('🔍 Fetching events from Entertainment.com.mt...');
    
    try {
      // Fetch events page
      const response = await fetch(`${this.baseUrl}/events`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const html = await response.text();
      
      // Try multiple patterns for event URLs
      const patterns = [
        /href="(\/events?\/[^"]+)"/g,
        /href="(\/event\/[^"]+)"/g,
        /href="(\/e\/[^"]+)"/g
      ];
      
      let eventUrls: string[] = [];
      
      for (const pattern of patterns) {
        const matches = [...html.matchAll(pattern)];
        if (matches.length > 0) {
          eventUrls = matches
            .map(m => `${this.baseUrl}${m[1]}`)
            .filter((v, i, a) => a.indexOf(v) === i)
            .slice(0, 50);
          break;
        }
      }
      
      // If no URLs found, try to extract from JSON-LD or structured data
      if (eventUrls.length === 0) {
        const jsonLdMatch = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s);
        if (jsonLdMatch) {
          try {
            const data = JSON.parse(jsonLdMatch[1]);
            if (data['@type'] === 'Event' || data['@type'] === 'EventSeries') {
              // Extract event data from JSON-LD
              const event = this.parseJsonLdEvent(data);
              if (event) {
                return [event];
              }
            }
          } catch (e) {
            console.log('   ⚠️  Failed to parse JSON-LD');
          }
        }
      }
      
      console.log(`   Found ${eventUrls.length} potential events`);
      
      // For each event URL, fetch details
      const events: Partial<Event>[] = [];
      
      for (const url of eventUrls) {
        try {
          const event = await this.fetchEventDetails(url);
          if (event) {
            events.push(event);
          }
          
          // Rate limiting: wait 500ms between requests
          await new Promise(resolve => setTimeout(resolve, 500));
          
        } catch (error: any) {
          console.error(`   ⚠️  Failed to fetch ${url}: ${error.message}`);
        }
      }
      
      console.log(`   ✅ Successfully fetched ${events.length} events`);
      return events;
      
    } catch (error: any) {
      console.error('❌ Failed to fetch events:', error.message);
      throw error;
    }
  }
  
  private parseJsonLdEvent(data: any): Partial<Event> | null {
    try {
      const event: Partial<Event> = {
        name: data.name,
        description: data.description,
        start_date: data.startDate,
        end_date: data.endDate,
        venue_name: data.location?.name || 'TBA',
        venue_address: data.location?.address?.streetAddress,
        locality: data.location?.address?.addressLocality || 'Valletta',
        source: 'entertainment',
        source_url: data.url,
        status: 'pending',
        verified: false
      };
      
      return event;
    } catch (error) {
      return null;
    }
  }
  
  private async fetchEventDetails(url: string): Promise<Partial<Event> | null> {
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
      
      // Extract event details
      const titleMatch = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
      const descriptionMatch = html.match(/<meta\s+property="og:description"\s+content="([^"]+)"/i);
      const dateMatch = html.match(/(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})/);
      const timeMatch = html.match(/(\d{1,2}):(\d{2})/);
      
      // Extract venue
      let venueMatch = html.match(/venue["\s:>]+([^<"]+)/i) 
        || html.match(/location["\s:>]+([^<"]+)/i)
        || html.match(/at\s+([A-Z][^<,]+(?:Theatre|Hall|Centre|Center|Arena|Stadium|Church|Cathedral|Palace|Museum|Gallery|Hotel))/i);
      
      const title = titleMatch?.[1]?.trim() || url.split('/').pop()?.replace(/-/g, ' ') || 'Unknown Event';
      
      // Parse date
      let startDate = new Date();
      if (dateMatch) {
        startDate = new Date(
          parseInt(dateMatch[3]),
          parseInt(dateMatch[2]) - 1,
          parseInt(dateMatch[1])
        );
      }
      
      // Determine category
      const category = this.determineCategory(title, descriptionMatch?.[1] || '') as EventCategoryName;
      
      // Determine locality
      const locality = this.determineLocality(title, descriptionMatch?.[1] || '', venueMatch?.[1] || '');
      
      // Extract venue name
      const venueName = venueMatch?.[1]?.trim() || 'TBA';
      
      // Geocode the venue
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
        source: 'entertainment',
        source_id: this.extractEventId(url),
        source_url: url,
        organizer: 'Entertainment.com.mt',
        tags: this.extractTags(title, descriptionMatch?.[1] || ''),
        status: 'pending',
        verified: false
      };
      
      return event;
      
    } catch (error: any) {
      console.error(`Error fetching event details: ${error.message}`);
      return null;
    }
  }
  
  private determineCategory(title: string, description: string): string {
    const text = `${title} ${description}`.toLowerCase();
    
    if (text.match(/concert|music|band|dj|orchestra|symphony/)) return 'concert';
    if (text.match(/festival|fest|carnival/)) return 'festival';
    if (text.match(/sport|match|game|race|marathon/)) return 'sports';
    if (text.match(/market|fair|bazaar|craft/)) return 'market';
    if (text.match(/exhibition|expo|art|gallery|museum/)) return 'exhibition';
    if (text.match(/conference|seminar|workshop|summit/)) return 'conference';
    if (text.match(/theatre|theater|opera|ballet|dance|show|performance/)) return 'cultural';
    
    return 'cultural';
  }
  
  private determineLocality(title: string, description: string, venue: string): string {
    const text = `${title} ${description} ${venue}`.toLowerCase();
    
    if (text.includes('valletta')) return 'Valletta';
    if (text.includes('sliema')) return 'Sliema';
    if (text.match(/paceville|st\.?\s*julian/)) return 'St. Julians';
    if (text.includes('mdina')) return 'Mdina';
    if (text.match(/gozo|victoria/)) return 'Victoria';
    if (text.includes('marsaxlokk')) return 'Marsaxlokk';
    if (text.includes('mellieha')) return 'Mellieha';
    if (text.match(/bugibba|qawra/)) return 'Bugibba';
    
    return 'Valletta'; // Default
  }
  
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
  
  private getDefaultRadius(category: string): number {
    const radii: {[key: string]: number} = {
      'festival': 1000,
      'concert': 500,
      'sports': 800,
      'cultural': 500,
      'market': 600,
      'conference': 300,
      'exhibition': 400
    };
    return radii[category] || 500;
  }
  
  private getDefaultMultiplier(category: string): number {
    const multipliers: {[key: string]: number} = {
      'festival': 2.0,
      'concert': 1.8,
      'sports': 1.7,
      'cultural': 1.5,
      'market': 1.6,
      'conference': 1.3,
      'exhibition': 1.4
    };
    return multipliers[category] || 1.5;
  }
  
  private extractEventId(url: string): string {
    return url.split('/').pop() || url;
  }
  
  private extractTags(title: string, description: string): string[] {
    const tags: string[] = [];
    const text = `${title} ${description}`.toLowerCase();
    
    if (text.match(/music|concert|band/)) tags.push('music');
    if (text.match(/art|gallery|exhibition/)) tags.push('art');
    if (text.match(/food|culinary|gastro/)) tags.push('food');
    if (text.match(/family|children|kids/)) tags.push('family');
    if (text.match(/outdoor|open.air/)) tags.push('outdoor');
    if (text.match(/free|gratis/)) tags.push('free');
    
    return tags;
  }
  
  private async logScrapeStart() {
    await supabase.from('event_scraping_log').insert({
      source: 'entertainment',
      scrape_started_at: new Date().toISOString(),
      status: 'running'
    });
  }
  
  private async logScrapeComplete(result: ScrapeResult) {
    await supabase.from('event_scraping_log').update({
      scrape_completed_at: new Date().toISOString(),
      status: 'completed',
      events_found: result.total_found,
      events_new: result.new_events,
      events_updated: result.updated_events,
      events_skipped: result.skipped_events,
      events_errors: result.errors.length
    }).eq('source', 'entertainment').is('scrape_completed_at', null);
  }
  
  private async logScrapeFailure(errorMessage: string) {
    await supabase.from('event_scraping_log').update({
      scrape_completed_at: new Date().toISOString(),
      status: 'failed',
      error_message: errorMessage
    }).eq('source', 'entertainment').is('scrape_completed_at', null);
  }
}

// Export singleton instance
export const entertainmentScraper = new EntertainmentScraper();
