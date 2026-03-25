/**
 * Puppeteer-Based VisitMalta Scraper
 * Handles JS-rendered content and pagination
 */

import puppeteer, { Browser, Page } from 'puppeteer';
import type { Event, EventCategoryName } from '@/domain/entities/events';
import { eventDeduplicationService } from '../EventDeduplicationService';
import { geocodingService } from '../GeocodingService';
import { createClient } from '@supabase/supabase-js';

// Support both Vite and Node.js environments
const supabaseUrl = typeof process !== 'undefined' && process.env 
  ? (process.env.VITE_SUPABASE_URL || '')
  : '';
const supabaseKey = typeof process !== 'undefined' && process.env 
  ? (process.env.VITE_SUPABASE_ANON_KEY || '')
  : '';

let supabase: any;
if (supabaseUrl && supabaseKey) {
  supabase = createClient(supabaseUrl, supabaseKey);
}

interface ScrapeResult {
  total_found: number;
  new_events: number;
  updated_events: number;
  skipped_events: number;
  errors: Array<{ event: string; error: string }>;
}

export class PuppeteerVisitMaltaScraper {
  private browser: Browser | null = null;
  
  async scrapeEvents(): Promise<ScrapeResult> {
    console.log('🌐 Starting Puppeteer-based VisitMalta scraper\n');
    
    const result: ScrapeResult = {
      total_found: 0,
      new_events: 0,
      updated_events: 0,
      skipped_events: 0,
      errors: []
    };
    
    try {
      await this.logScrapeStart();
      
      this.browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      console.log('🚀 Browser launched\n');
      
      const eventUrls = await this.fetchAllEventUrls();
      result.total_found = eventUrls.length;
      
      console.log(`\n📊 Found ${eventUrls.length} unique events\n`);
      
      for (const url of eventUrls) {
        try {
          console.log(`📍 Processing: ${url}`);
          
          const event = await this.fetchEventDetails(url);
          if (!event) {
            console.log(`   ⏭️  Skipped`);
            result.skipped_events++;
            continue;
          }
          
          const processResult = await eventDeduplicationService.processScrapedEvent(event);
          
          if (processResult.action === 'created') {
            result.new_events++;
            console.log(`   ✅ Created new event`);
          } else if (processResult.action === 'updated') {
            result.updated_events++;
            console.log(`   ✅ Updated existing event`);
          } else {
            result.skipped_events++;
            console.log(`   ⏭️  Skipped (duplicate)`);
          }
          
        } catch (error: any) {
          result.errors.push({ event: url, error: error.message });
          console.error(`   ❌ Error: ${error.message}`);
        }
      }
      
      await this.logScrapeComplete(result);
      
      console.log(`\n${'='.repeat(60)}`);
      console.log(`📊 VISITMALTA SCRAPING COMPLETE`);
      console.log(`${'='.repeat(60)}`);
      console.log(`Total: ${result.total_found}`);
      console.log(`New: ${result.new_events}`);
      console.log(`Updated: ${result.updated_events}`);
      console.log(`Skipped: ${result.skipped_events}`);
      console.log(`Errors: ${result.errors.length}`);
      console.log(`${'='.repeat(60)}\n`);
      
      return result;
      
    } catch (error: any) {
      console.error('❌ Scraping failed:', error.message);
      await this.logScrapeFailed(error.message);
      throw error;
    } finally {
      if (this.browser) {
        await this.browser.close();
        console.log('🔒 Browser closed\n');
      }
    }
  }
  
  private async fetchAllEventUrls(): Promise<string[]> {
    console.log('🔍 Loading VisitMalta events page...\n');
    
    const page = await this.browser!.newPage();
    await page.setViewport({ width: 1920, height: 1080 });
    
    const allUrls = new Set<string>();
    
    try {
      await page.goto('https://www.visitmalta.com/en/events', {
        waitUntil: 'networkidle2',
        timeout: 60000
      });
      
      console.log('✅ Page loaded, waiting for content...\n');
      
      // Wait for events to render (JS content)
      await new Promise(resolve => setTimeout(resolve, 5000));
      
      // Try to scroll to load more events
      for (let i = 0; i < 3; i++) {
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      
      // Extract event URLs
      const eventUrls = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll('a'));
        const urls: string[] = [];
        
        links.forEach(link => {
          const href = link.href;
          // Match VisitMalta event URLs
          if (href.includes('visitmalta.com/en/events/') && 
              !href.match(/filter|search|category|tag/i)) {
            urls.push(href);
          }
        });
        
        return Array.from(new Set(urls));
      });
      
      eventUrls.forEach(url => allUrls.add(url));
      console.log(`✅ Found ${eventUrls.length} events\n`);
      
    } finally {
      await page.close();
    }
    
    return Array.from(allUrls);
  }
  
  private async fetchEventDetails(url: string): Promise<Partial<Event> | null> {
    const page = await this.browser!.newPage();
    
    try {
      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });
      
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const eventData = await page.evaluate(() => {
        const title = document.querySelector('h1')?.textContent?.trim() ||
                     document.querySelector('meta[property="og:title"]')?.getAttribute('content') || '';
        const description = document.querySelector('meta[property="og:description"]')?.getAttribute('content') || '';
        
        const bodyText = document.body.innerText;
        const dateMatch = bodyText.match(/(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{4})/i);
        const timeMatch = bodyText.match(/(\d{1,2}):(\d{2})/);
        const venueMatch = bodyText.match(/(?:venue|location|at)\s*:?\s*([A-Z][^\n,]+(?:Theatre|Hall|Centre|Center|Arena|Stadium|Church|Cathedral|Palace|Museum|Gallery|Hotel))/i);
        
        return {
          title,
          description,
          dateMatch: dateMatch ? [dateMatch[1], dateMatch[2], dateMatch[3]] : null,
          timeMatch: timeMatch ? [timeMatch[1], timeMatch[2]] : null,
          venue: venueMatch ? venueMatch[1].trim() : null
        };
      });
      
      if (!eventData.title) return null;
      
      let startDate = new Date();
      if (eventData.dateMatch) {
        const months: {[key: string]: number} = {
          'January': 0, 'February': 1, 'March': 2, 'April': 3, 'May': 4, 'June': 5,
          'July': 6, 'August': 7, 'September': 8, 'October': 9, 'November': 10, 'December': 11
        };
        startDate = new Date(
          parseInt(eventData.dateMatch[2]),
          months[eventData.dateMatch[1]],
          parseInt(eventData.dateMatch[0])
        );
      }
      
      const category = this.determineCategory(eventData.title, eventData.description) as EventCategoryName;
      const locality = this.determineLocality(eventData.title, eventData.description, eventData.venue || '');
      const venueName = eventData.venue || 'TBA';
      
      let lat: number | undefined;
      let lng: number | undefined;
      let venue_address: string | undefined;
      
      if (venueName !== 'TBA') {
        const geocodeResult = await geocodingService.geocodeVenue(venueName, locality);
        if (geocodeResult.success && geocodeResult.result) {
          lat = geocodeResult.result.lat;
          lng = geocodeResult.result.lng;
          venue_address = geocodeResult.result.formatted_address;
        }
      }
      
      if (!lat || !lng) {
        const localityResult = await geocodingService.getLocalityCoordinates(locality);
        if (localityResult.success && localityResult.result) {
          lat = localityResult.result.lat;
          lng = localityResult.result.lng;
          venue_address = venue_address || localityResult.result.formatted_address;
        }
      }
      
      const event: Partial<Event> = {
        name: eventData.title,
        description: eventData.description || eventData.title,
        event_type: category,
        category,
        locality,
        venue_name: venueName,
        venue_address,
        lat,
        lng,
        start_date: startDate.toISOString(),
        end_date: startDate.toISOString(),
        start_time: eventData.timeMatch ? `${eventData.timeMatch[0]}:${eventData.timeMatch[1]}` : undefined,
        expected_attendance: this.estimateAttendance(category),
        attendance_source: 'estimated',
        attendance_confidence: 0.5,
        impact_radius_meters: this.getDefaultRadius(category),
        impact_multiplier: this.getDefaultMultiplier(category),
        source: 'visitmalta',
        source_id: url.split('/').pop() || url,
        source_url: url,
        organizer: 'VisitMalta',
        tags: this.extractTags(eventData.title, eventData.description),
        status: 'pending',
        verified: false
      };
      
      return event;
      
    } catch (error: any) {
      console.error(`Failed to fetch event: ${error.message}`);
      return null;
    } finally {
      await page.close();
    }
  }
  
  private determineCategory(title: string, description: string): string {
    const text = `${title} ${description}`.toLowerCase();
    if (text.match(/concert|music|band/)) return 'concert';
    if (text.match(/festival|fest/)) return 'festival';
    if (text.match(/sport|match/)) return 'sports';
    if (text.match(/market|fair/)) return 'market';
    if (text.match(/exhibition|expo|art/)) return 'exhibition';
    if (text.match(/conference|seminar/)) return 'conference';
    return 'cultural';
  }
  
  private determineLocality(title: string, description: string, venue: string): string {
    const text = `${title} ${description} ${venue}`.toLowerCase();
    if (text.includes('valletta')) return 'Valletta';
    if (text.includes('sliema')) return 'Sliema';
    if (text.match(/st\.?\s*julian/)) return 'St. Julians';
    if (text.includes('mdina')) return 'Mdina';
    if (text.match(/gozo|victoria/)) return 'Victoria';
    return 'Valletta';
  }
  
  private estimateAttendance(category: string): number {
    const estimates: {[key: string]: number} = {
      'festival': 5000, 'concert': 1000, 'sports': 2000,
      'cultural': 500, 'market': 1500, 'conference': 200, 'exhibition': 300
    };
    return estimates[category] || 500;
  }
  
  private getDefaultRadius(category: string): number {
    const radii: {[key: string]: number} = {
      'festival': 1000, 'concert': 500, 'sports': 800,
      'cultural': 500, 'market': 600, 'conference': 300, 'exhibition': 400
    };
    return radii[category] || 500;
  }
  
  private getDefaultMultiplier(category: string): number {
    const multipliers: {[key: string]: number} = {
      'festival': 2.0, 'concert': 1.8, 'sports': 1.7,
      'cultural': 1.5, 'market': 1.6, 'conference': 1.3, 'exhibition': 1.4
    };
    return multipliers[category] || 1.5;
  }
  
  private extractTags(title: string, description: string): string[] {
    const text = `${title} ${description}`.toLowerCase();
    const tags: string[] = [];
    if (text.match(/music/)) tags.push('music');
    if (text.match(/art/)) tags.push('art');
    if (text.match(/food/)) tags.push('food');
    if (text.match(/family/)) tags.push('family');
    if (text.match(/outdoor/)) tags.push('outdoor');
    if (text.match(/free/)) tags.push('free');
    return tags.length > 0 ? tags : ['event'];
  }
  
  private async logScrapeStart(): Promise<void> {
    if (!supabase) return;
    await supabase.from('event_scraping_log').insert({
      source: 'visitmalta',
      scrape_started_at: new Date().toISOString(),
      status: 'running'
    });
  }
  
  private async logScrapeComplete(result: ScrapeResult): Promise<void> {
    if (!supabase) return;
    await supabase.from('event_scraping_log').update({
      scrape_completed_at: new Date().toISOString(),
      status: 'completed',
      events_found: result.total_found,
      events_new: result.new_events,
      events_updated: result.updated_events,
      events_skipped: result.skipped_events
    }).eq('source', 'visitmalta').eq('status', 'running')
      .order('scrape_started_at', { ascending: false }).limit(1);
  }
  
  private async logScrapeFailed(errorMessage: string): Promise<void> {
    if (!supabase) return;
    await supabase.from('event_scraping_log').update({
      scrape_completed_at: new Date().toISOString(),
      status: 'failed',
      error_message: errorMessage
    }).eq('source', 'visitmalta').eq('status', 'running')
      .order('scrape_started_at', { ascending: false }).limit(1);
  }
}

export const puppeteerVisitMaltaScraper = new PuppeteerVisitMaltaScraper();
