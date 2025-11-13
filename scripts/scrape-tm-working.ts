/**
 * Working Transport Malta Scraper
 * Extracts routes and stops from the website
 */

import { chromium } from 'playwright';
import * as fs from 'fs';

interface Stop {
  name: string;
  stopId: string;
  sequence: number;
}

interface RouteData {
  routeNumber: string;
  destination: string;
  stops: Stop[];
}

async function scrapeAllRoutes() {
  console.log('🚀 Starting Transport Malta scraper...\n');

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    // Navigate to all routes page
    console.log('📍 Loading all routes page...');
    await page.goto('https://www.publictransport.com.mt/routes-timetables-view-all-routes/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    await page.waitForTimeout(3000);

    // Extract all route links
    console.log('📋 Extracting route list...');
    const routes = await page.evaluate(() => {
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
      
      // Remove duplicates
      const unique = Array.from(
        new Map(routeLinks.map(r => [r.number, r])).values()
      );
      
      return unique;
    });

    console.log(`✅ Found ${routes.length} routes\n`);

    // Scrape each route
    const allRouteData: RouteData[] = [];
    
    for (let i = 0; i < routes.length; i++) { // Scrape ALL routes
      const route = routes[i];
      console.log(`📍 Scraping Route ${route.number} (${i + 1}/${routes.length})...`);
      
      try {
        await page.goto(route.url, {
          waitUntil: 'domcontentloaded',
          timeout: 30000
        });
        await page.waitForTimeout(2000);

        // Extract stops from the page
        const stops = await page.evaluate(() => {
          const stopList: Array<{name: string, stopId: string, sequence: number}> = [];
          
          // Look for stop names with IDs (pattern: "Name - ID")
          const allText = document.body.innerText;
          const lines = allText.split('\n');
          
          let sequence = 1;
          for (const line of lines) {
            // Match pattern like "Savoy - 1168" or "Ferries 1 - 2578"
            const match = line.match(/^(.+?)\s+-\s+(\d{3,4})$/);
            if (match) {
              const name = match[1].trim();
              const stopId = match[2];
              
              // Skip if it looks like a time (e.g., "11:20")
              if (!name.match(/^\d{2}:\d{2}$/)) {
                stopList.push({
                  name,
                  stopId,
                  sequence: sequence++
                });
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
        }

      } catch (error) {
        console.log(`   ❌ Error scraping route ${route.number}:`, error);
      }
    }

    // Display results
    console.log('\n' + '='.repeat(80));
    console.log('📊 SCRAPING RESULTS:');
    console.log('='.repeat(80));
    
    for (const routeData of allRouteData) {
      console.log(`\n🚌 Route ${routeData.routeNumber} → ${routeData.destination}`);
      console.log(`   Stops: ${routeData.stops.length}`);
      
      // Show first 5 stops
      routeData.stops.slice(0, 5).forEach(stop => {
        console.log(`   ${stop.sequence}. ${stop.name} (${stop.stopId})`);
      });
      
      if (routeData.stops.length > 5) {
        console.log(`   ... and ${routeData.stops.length - 5} more stops`);
      }
    }

    // Save to JSON file
    fs.writeFileSync(
      'transport-malta-routes.json',
      JSON.stringify(allRouteData, null, 2)
    );
    console.log('\n💾 Saved to: transport-malta-routes.json');

    console.log('\n✅ Scraping complete!');

  } finally {
    await browser.close();
  }
}

// Run scraper
scrapeAllRoutes().catch(console.error);
