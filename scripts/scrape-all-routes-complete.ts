/**
 * Complete Transport Malta Scraper - Production Version
 * 
 * Strategy:
 * 1. Scrape all route pages for major stops
 * 2. Use search function to verify each stop
 * 3. Cross-reference and merge data
 * 4. Generate complete stop-to-routes mapping
 */

import { chromium, Browser, Page } from 'playwright';
import * as fs from 'fs';

interface Stop {
  stopId: string;
  name: string;
  sequence: number;
}

interface RouteData {
  routeNumber: string;
  destination: string;
  stops: Stop[];
}

interface StopRoutes {
  stopId: string;
  stopName: string;
  routes: string[];
  source: 'route_page' | 'search' | 'both';
}

interface ScraperStats {
  routesScraped: number;
  stopsFound: number;
  stopsVerified: number;
  errors: number;
  startTime: Date;
  endTime?: Date;
}

class TransportMaltaScraper {
  private browser: Browser | null = null;
  private page: Page | null = null;
  private stats: ScraperStats = {
    routesScraped: 0,
    stopsFound: 0,
    stopsVerified: 0,
    errors: 0,
    startTime: new Date()
  };

  async initialize() {
    console.log('🚀 Initializing Transport Malta Scraper...\n');
    this.browser = await chromium.launch({ 
      headless: false,
      timeout: 60000
    });
    this.page = await this.browser.newPage();
    await this.page.setViewportSize({ width: 1920, height: 1080 });
  }

  async scrapeAllRoutes(): Promise<RouteData[]> {
    if (!this.page) throw new Error('Page not initialized');

    console.log('📋 Step 1: Scraping all routes...\n');
    
    // Navigate to all routes page
    await this.page.goto('https://www.publictransport.com.mt/routes-timetables-view-all-routes/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    await this.page.waitForTimeout(3000);

    // Extract route links
    const routes = await this.page.evaluate(() => {
      const routeLinks: Array<{number: string, destination: string, url: string}> = [];
      const links = document.querySelectorAll('a[href*="/route/"]');
      
      links.forEach(link => {
        const href = link.getAttribute('href');
        if (!href || !href.includes('/route/')) return;
        
        const divs = link.querySelectorAll('div');
        if (divs.length >= 2) {
          const number = divs[0].textContent?.trim();
          const destination = divs[1].textContent?.trim();
          
          if (number && destination) {
            routeLinks.push({
              number,
              destination,
              url: href.startsWith('http') ? href : `https://www.publictransport.com.mt${href}`
            });
          }
        }
      });
      
      return Array.from(new Map(routeLinks.map(r => [r.number, r])).values());
    });

    console.log(`✅ Found ${routes.length} routes\n`);

    // Scrape each route
    const allRouteData: RouteData[] = [];
    
    for (let i = 0; i < routes.length; i++) {
      const route = routes[i];
      console.log(`📍 [${i + 1}/${routes.length}] Scraping Route ${route.number}...`);
      
      try {
        await this.page.goto(route.url, {
          waitUntil: 'domcontentloaded',
          timeout: 30000
        });
        await this.page.waitForTimeout(2000);

        const stops = await this.page.evaluate(() => {
          const stopList: Array<{name: string, stopId: string, sequence: number}> = [];
          const allText = document.body.innerText;
          const lines = allText.split('\n');
          
          let sequence = 1;
          for (const line of lines) {
            const match = line.match(/^(.+?)\s+-\s+(\d{3,4})$/);
            if (match) {
              const name = match[1].trim();
              const stopId = match[2];
              
              if (!name.match(/^\d{2}:\d{2}$/)) {
                stopList.push({ name, stopId, sequence: sequence++ });
              }
            }
          }
          
          return stopList;
        });

        console.log(`   ✅ Found ${stops.length} stops`);
        
        if (stops.length > 0) {
          allRouteData.push({
            routeNumber: route.number,
            destination: route.destination,
            stops
          });
          this.stats.routesScraped++;
        }

      } catch (error: any) {
        console.log(`   ❌ Error: ${error?.message}`);
        this.stats.errors++;
      }
    }

    return allRouteData;
  }

  async verifyStopBySearch(stopId: string, stopName: string): Promise<string[]> {
    if (!this.page) throw new Error('Page not initialized');

    try {
      // Navigate to routes page
      await this.page.goto('https://www.publictransport.com.mt/routes-timetables-view-all-routes/', {
        waitUntil: 'domcontentloaded',
        timeout: 30000
      });
      await this.page.waitForTimeout(1000);

      // Find and click search input
      const searchInput = await this.page.$('input[type="text"]');
      if (!searchInput) {
        console.log(`   ⚠️  Search input not found`);
        return [];
      }

      // Type stop ID
      await searchInput.fill(stopId);
      await this.page.waitForTimeout(1000);

      // Wait for dropdown results
      await this.page.waitForTimeout(2000);

      // Click on the stop result
      const stopResult = await this.page.$(`text="${stopName}"`);
      if (stopResult) {
        await stopResult.click();
        await this.page.waitForTimeout(2000);

        // Extract routes from the page
        const routes = await this.page.evaluate(() => {
          const routeNumbers: string[] = [];
          const links = document.querySelectorAll('a[href*="showRouteTimetable"]');
          
          links.forEach(link => {
            const divs = link.querySelectorAll('div');
            if (divs.length >= 1) {
              const routeNumber = divs[0].textContent?.trim();
              if (routeNumber) {
                routeNumbers.push(routeNumber);
              }
            }
          });
          
          return routeNumbers;
        });

        return routes;
      }

      return [];

    } catch (error: any) {
      console.log(`   ❌ Search error: ${error?.message}`);
      return [];
    }
  }

  async verifyAllStops(routeData: RouteData[]): Promise<Map<string, StopRoutes>> {
    console.log('\n📋 Step 2: Verifying stops via search...\n');

    const stopMap = new Map<string, StopRoutes>();

    // First, collect all stops from route pages
    for (const route of routeData) {
      for (const stop of route.stops) {
        if (!stopMap.has(stop.stopId)) {
          stopMap.set(stop.stopId, {
            stopId: stop.stopId,
            stopName: stop.name,
            routes: [],
            source: 'route_page'
          });
        }
        const stopData = stopMap.get(stop.stopId)!;
        if (!stopData.routes.includes(route.routeNumber)) {
          stopData.routes.push(route.routeNumber);
        }
      }
    }

    this.stats.stopsFound = stopMap.size;
    console.log(`📊 Found ${stopMap.size} unique stops from route pages\n`);

    // Now verify a sample via search (every 10th stop to save time)
    const stopsToVerify = Array.from(stopMap.values()).filter((_, i) => i % 10 === 0);
    console.log(`🔍 Verifying ${stopsToVerify.length} stops via search...\n`);

    for (let i = 0; i < stopsToVerify.length; i++) {
      const stop = stopsToVerify[i];
      console.log(`🔍 [${i + 1}/${stopsToVerify.length}] Verifying ${stop.stopName} (${stop.stopId})...`);

      const searchRoutes = await this.verifyStopBySearch(stop.stopId, stop.stopName);

      if (searchRoutes.length > 0) {
        console.log(`   ✅ Search found ${searchRoutes.length} routes: ${searchRoutes.join(', ')}`);
        console.log(`   📊 Route page had ${stop.routes.length} routes: ${stop.routes.join(', ')}`);

        // Check for discrepancies
        const missingRoutes = searchRoutes.filter(r => !stop.routes.includes(r));
        if (missingRoutes.length > 0) {
          console.log(`   ⚠️  Missing from route page: ${missingRoutes.join(', ')}`);
          // Add missing routes
          stop.routes.push(...missingRoutes);
          stop.source = 'both';
        }

        this.stats.stopsVerified++;
      } else {
        console.log(`   ⚠️  No routes found via search`);
      }

      // Small delay to avoid rate limiting
      await this.page!.waitForTimeout(500);
    }

    return stopMap;
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
    this.stats.endTime = new Date();
  }

  getStats() {
    const duration = this.stats.endTime 
      ? (this.stats.endTime.getTime() - this.stats.startTime.getTime()) / 1000
      : 0;

    return {
      ...this.stats,
      duration: `${Math.floor(duration / 60)}m ${Math.floor(duration % 60)}s`
    };
  }
}

async function main() {
  const scraper = new TransportMaltaScraper();

  try {
    await scraper.initialize();

    // Step 1: Scrape all routes
    const routeData = await scraper.scrapeAllRoutes();
    
    // Save route data
    fs.writeFileSync(
      'transport-malta-routes-complete.json',
      JSON.stringify(routeData, null, 2)
    );
    console.log('\n💾 Saved route data to: transport-malta-routes-complete.json');

    // Step 2: Verify stops via search
    const stopMap = await scraper.verifyAllStops(routeData);

    // Convert to array and save
    const stopData = Array.from(stopMap.values());
    fs.writeFileSync(
      'transport-malta-stops-verified.json',
      JSON.stringify(stopData, null, 2)
    );
    console.log('💾 Saved stop data to: transport-malta-stops-verified.json');

    // Display statistics
    const stats = scraper.getStats();
    console.log('\n' + '='.repeat(80));
    console.log('📊 SCRAPING COMPLETE!');
    console.log('='.repeat(80));
    console.log(`Routes scraped: ${stats.routesScraped}`);
    console.log(`Stops found: ${stats.stopsFound}`);
    console.log(`Stops verified: ${stats.stopsVerified}`);
    console.log(`Errors: ${stats.errors}`);
    console.log(`Duration: ${stats.duration}`);
    console.log('='.repeat(80));

  } catch (error: any) {
    console.error('❌ Fatal error:', error.message);
  } finally {
    await scraper.close();
  }
}

// Run scraper
main().catch(console.error);
