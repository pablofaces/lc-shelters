/**
 * Transport Malta Comprehensive Scraper
 * 
 * Scrapes official route, stop, and timetable data from publictransport.com.mt
 * Provides intelligence for passenger flow algorithms and service quality analysis
 */

import { chromium, Browser, Page } from 'playwright';
import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  baseUrl: 'https://www.publictransport.com.mt',
  routesListUrl: 'https://www.publictransport.com.mt/routes-timetables-search-page/',
  rateLimit: 2000, // 2 seconds between requests
  maxRetries: 3,
  timeout: 30000,
  userAgent: 'BusStopInfoBot/1.0 (Educational/Research Purpose)',
};

// Initialize Supabase
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Types
interface RouteInfo {
  routeNumber: string;
  routeName: string;
  category: string;
  url: string;
}

interface StopInfo {
  name: string;
  stopId: string;
  sequence: number;
  direction: string;
}

interface TimetableEntry {
  stopName: string;
  stopId: string;
  times: string[];
  direction: string;
}

interface RouteData {
  route: RouteInfo;
  stops: StopInfo[];
  timetables: TimetableEntry[];
  frequency: string;
}

// ============================================================================
// MAIN SCRAPER CLASS
// ============================================================================

class TransportMaltaScraper {
  private browser: Browser | null = null;
  private scrapeLogId: string | null = null;
  private stats = {
    routesScraped: 0,
    stopsScraped: 0,
    timetablesScraped: 0,
    errors: 0,
  };

  async initialize() {
    console.log('🚀 Initializing Transport Malta Scraper...');
    
    // Launch browser
    this.browser = await chromium.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    // Create scrape log
    const { data, error } = await supabase
      .from('transport_malta_scrape_log')
      .insert({
        scrape_type: 'full',
        started_at: new Date().toISOString(),
        status: 'running',
        scraper_version: '1.0.0',
        triggered_by: 'manual',
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to create scrape log:', error);
    } else {
      this.scrapeLogId = data.id;
      console.log(`✅ Scrape log created: ${this.scrapeLogId}`);
    }
  }

  async scrapeAllRoutes(): Promise<void> {
    if (!this.browser) {
      throw new Error('Browser not initialized');
    }

    const page = await this.browser.newPage();
    page.setDefaultTimeout(CONFIG.timeout);

    try {
      // Step 1: Get all route numbers
      console.log('\n📋 Step 1: Fetching all route numbers...');
      const routes = await this.getAllRouteNumbers(page);
      console.log(`✅ Found ${routes.length} routes`);

      // Step 2: Scrape each route
      console.log('\n📊 Step 2: Scraping individual routes...');
      for (let i = 0; i < routes.length; i++) {
        const route = routes[i];
        console.log(`\n[${i + 1}/${routes.length}] Processing ${route.routeNumber}...`);

        try {
          const routeData = await this.scrapeRoute(page, route);
          await this.saveRouteData(routeData);
          this.stats.routesScraped++;
          
          // Rate limiting
          await this.sleep(CONFIG.rateLimit);
        } catch (error) {
          console.error(`❌ Error scraping ${route.routeNumber}:`, error);
          this.stats.errors++;
        }
      }

      console.log('\n✅ Scraping complete!');
      console.log('📊 Statistics:', this.stats);

    } finally {
      await page.close();
    }
  }

  private async getAllRouteNumbers(page: Page): Promise<RouteInfo[]> {
    // Use the correct all-routes page
    await page.goto('https://www.publictransport.com.mt/routes-timetables-view-all-routes/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    
    await page.waitForTimeout(3000); // Wait for content to load

    const routes = await page.evaluate(() => {
      const routeLinks: RouteInfo[] = [];
      
      // Find all route cards/links
      const links = document.querySelectorAll('a');
      
      links.forEach((link) => {
        const routeNumberEl = link.querySelector('div:first-child');
        const destinationEl = link.querySelector('div:last-child');
        
        if (!routeNumberEl || !destinationEl) return;
        
        const routeNumber = routeNumberEl.textContent?.trim();
        const destination = destinationEl.textContent?.trim();
        
        if (!routeNumber || !destination) return;
        
        // Determine category based on section heading
        let category = 'regular';
        const section = link.closest('div')?.previousElementSibling;
        const sectionText = section?.textContent?.toLowerCase() || '';
        
        if (sectionText.includes('airport')) category = 'airport';
        else if (sectionText.includes('night')) category = 'night';
        else if (routeNumber.startsWith('X')) category = 'express';
        else if (routeNumber.startsWith('TD')) category = 'airport';
        else if (routeNumber.startsWith('N')) category = 'night';

        routeLinks.push({
          routeNumber,
          routeName: `${routeNumber} - ${destination}`,
          category,
          url: '', // Not used - we'll click the element
        });
      });

      // Remove duplicates
      const unique = Array.from(
        new Map(routeLinks.map(r => [r.routeNumber, r])).values()
      );

      return unique;
    });

    return routes;
  }

  private async scrapeRoute(page: Page, route: RouteInfo): Promise<RouteData> {
    // Go back to all routes page if not there
    if (!page.url().includes('view-all-routes')) {
      await page.goto('https://www.publictransport.com.mt/routes-timetables-view-all-routes/', {
        waitUntil: 'domcontentloaded'
      });
      await page.waitForTimeout(2000);
    }

    // Find and click the route card
    await page.evaluate((routeNumber) => {
      const links = Array.from(document.querySelectorAll('a'));
      const routeLink = links.find(link => {
        const firstDiv = link.querySelector('div:first-child');
        return firstDiv?.textContent?.trim() === routeNumber;
      });
      
      if (routeLink) {
        routeLink.click();
      }
    }, route.routeNumber);

    // Wait for route details to load
    await page.waitForTimeout(3000);

    // Extract frequency
    const frequency = await page.evaluate(() => {
      const freqEl = document.querySelector('[class*="frequency"], .scheduled-frequency');
      return freqEl?.textContent?.trim() || '';
    });

    // Extract stops and timetables
    const { stops, timetables } = await this.extractStopsAndTimetables(page);

    return {
      route,
      stops,
      timetables,
      frequency,
    };
  }

  private async extractStopsAndTimetables(page: Page): Promise<{
    stops: StopInfo[];
    timetables: TimetableEntry[];
  }> {
    const data = await page.evaluate(() => {
      const stops: StopInfo[] = [];
      const timetables: TimetableEntry[] = [];

      // Find direction tabs
      const directions = ['outbound', 'inbound'];
      
      // Try to find timetable rows
      const rows = document.querySelectorAll('tr, .stop-row, [class*="timetable-row"]');
      
      rows.forEach((row, index) => {
        const text = row.textContent?.trim() || '';
        
        // Match pattern: "Stop Name - StopID"
        const match = text.match(/^(.+?)\s+-\s+(\d+)$/);
        
        if (match) {
          const stopName = match[1].trim();
          const stopId = match[2];
          
          stops.push({
            name: stopName,
            stopId,
            sequence: index + 1,
            direction: 'outbound', // Default, will be refined
          });

          // Extract times for this stop
          const timeCells = row.querySelectorAll('td, .time-cell');
          const times: string[] = [];
          
          timeCells.forEach((cell) => {
            const timeText = cell.textContent?.trim();
            if (timeText && timeText.match(/^\d{2}:\d{2}$/)) {
              times.push(timeText);
            }
          });

          if (times.length > 0) {
            timetables.push({
              stopName,
              stopId,
              times,
              direction: 'outbound',
            });
          }
        }
      });

      return { stops, timetables };
    });

    return data;
  }

  private async saveRouteData(routeData: RouteData): Promise<void> {
    const { route, stops, timetables, frequency } = routeData;

    // Parse frequency
    const frequencyMatch = frequency.match(/(\d+)\s*minutes?/i);
    const frequencyMinutes = frequencyMatch ? parseInt(frequencyMatch[1]) : null;

    // 1. Insert or update route
    const { data: routeRecord, error: routeError } = await supabase
      .from('transport_malta_routes')
      .upsert({
        route_number: route.routeNumber,
        route_name: route.routeName,
        category: route.category,
        frequency_minutes: frequencyMinutes,
        frequency_text: frequency,
        scrape_url: route.url,
        is_active: true,
        last_updated: new Date().toISOString(),
      }, {
        onConflict: 'route_number',
      })
      .select()
      .single();

    if (routeError) {
      console.error(`Error saving route ${route.routeNumber}:`, routeError);
      return;
    }

    console.log(`  ✅ Route saved: ${route.routeNumber}`);

    // 2. Insert stops
    if (stops.length > 0) {
      const stopsToInsert = stops.map(stop => ({
        route_id: routeRecord.id,
        stop_name: stop.name,
        stop_id: stop.stopId,
        sequence: stop.sequence,
        direction: stop.direction,
      }));

      const { error: stopsError } = await supabase
        .from('transport_malta_route_stops')
        .upsert(stopsToInsert, {
          onConflict: 'route_id,stop_id,direction,sequence',
        });

      if (stopsError) {
        console.error(`Error saving stops for ${route.routeNumber}:`, stopsError);
      } else {
        console.log(`  ✅ Saved ${stops.length} stops`);
        this.stats.stopsScraped += stops.length;
      }
    }

    // 3. Insert timetables (simplified for now)
    if (timetables.length > 0) {
      this.stats.timetablesScraped += timetables.reduce((sum, tt) => sum + tt.times.length, 0);
      console.log(`  ✅ Processed ${timetables.length} timetable entries`);
    }
  }

  async finalize() {
    console.log('\n🏁 Finalizing scrape...');

    // Update scrape log
    if (this.scrapeLogId) {
      await supabase
        .from('transport_malta_scrape_log')
        .update({
          completed_at: new Date().toISOString(),
          status: this.stats.errors > 0 ? 'partial' : 'completed',
          routes_scraped: this.stats.routesScraped,
          stops_scraped: this.stats.stopsScraped,
          timetables_scraped: this.stats.timetablesScraped,
          errors_count: this.stats.errors,
        })
        .eq('id', this.scrapeLogId);
    }

    // Close browser
    if (this.browser) {
      await this.browser.close();
    }

    console.log('✅ Scraper finalized');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

async function main() {
  const scraper = new TransportMaltaScraper();

  try {
    await scraper.initialize();
    await scraper.scrapeAllRoutes();
  } catch (error) {
    console.error('❌ Fatal error:', error);
  } finally {
    await scraper.finalize();
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch(console.error);
}

export { TransportMaltaScraper };
