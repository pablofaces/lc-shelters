/**
 * Enhanced Transport Malta Scraper
 * Searches each stop by ID to get complete route lists
 */

import { chromium } from 'playwright';
import * as fs from 'fs';

interface StopRoutes {
  stopId: string;
  stopName: string;
  routes: string[];
}

async function scrapeStopsByID() {
  console.log('🚀 Starting Stop-by-ID scraper...\n');

  // Load the route data we already scraped
  const routeData = JSON.parse(fs.readFileSync('transport-malta-routes.json', 'utf-8'));
  
  // Extract all unique stop IDs
  const stopIds = new Set<string>();
  const stopNames = new Map<string, string>();
  
  for (const route of routeData) {
    for (const stop of route.stops) {
      stopIds.add(stop.stopId);
      stopNames.set(stop.stopId, stop.name);
    }
  }
  
  console.log(`📊 Found ${stopIds.size} unique stop IDs\n`);

  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  try {
    const stopRouteData: StopRoutes[] = [];
    const stopIdArray = Array.from(stopIds);
    
    // Process each stop ID
    for (let i = 0; i < stopIdArray.length; i++) {
      const stopId = stopIdArray[i];
      const stopName = stopNames.get(stopId) || 'Unknown';
      
      console.log(`📍 Searching Stop ${stopId} - ${stopName} (${i + 1}/${stopIdArray.length})...`);
      
      try {
        // Navigate to stop page by ID
        const url = `https://www.publictransport.com.mt/routes-timetables/${stopId}/`;
        await page.goto(url, {
          waitUntil: 'domcontentloaded',
          timeout: 15000
        });
        await page.waitForTimeout(1000);

        // Extract routes from the page
        const routes = await page.evaluate(() => {
          const routeLinks: string[] = [];
          
          // Look for route links (pattern: "21 Sliema", "110 Pembroke", etc.)
          const links = document.querySelectorAll('a[href*="showRouteTimetable"]');
          links.forEach(link => {
            const divs = link.querySelectorAll('div');
            if (divs.length >= 1) {
              const routeNumber = divs[0].textContent?.trim();
              if (routeNumber) {
                routeLinks.push(routeNumber);
              }
            }
          });
          
          return routeLinks;
        });

        if (routes.length > 0) {
          console.log(`   ✅ Found ${routes.length} routes: ${routes.join(', ')}`);
          stopRouteData.push({
            stopId,
            stopName,
            routes
          });
        } else {
          console.log(`   ⚠️  No routes found`);
        }

      } catch (error: any) {
        console.log(`   ❌ Error: ${error?.message || error}`);
      }
    }

    // Save results
    fs.writeFileSync(
      'transport-malta-stops-complete.json',
      JSON.stringify(stopRouteData, null, 2)
    );
    
    console.log('\n' + '='.repeat(80));
    console.log('📊 SCRAPING COMPLETE!');
    console.log('='.repeat(80));
    console.log(`✅ Processed ${stopRouteData.length} stops`);
    console.log(`💾 Saved to: transport-malta-stops-complete.json`);
    
    // Show some statistics
    const routeCounts = stopRouteData.map(s => s.routes.length);
    const avgRoutes = routeCounts.reduce((a, b) => a + b, 0) / routeCounts.length;
    const maxRoutes = Math.max(...routeCounts);
    const minRoutes = Math.min(...routeCounts);
    
    console.log(`\n📈 Statistics:`);
    console.log(`   Average routes per stop: ${avgRoutes.toFixed(1)}`);
    console.log(`   Max routes: ${maxRoutes}`);
    console.log(`   Min routes: ${minRoutes}`);
    
    // Show Agata specifically
    const agata = stopRouteData.find(s => s.stopId === '6383');
    if (agata) {
      console.log(`\n🎯 Agata Stop (6383):`);
      console.log(`   Routes: ${agata.routes.join(', ')}`);
      console.log(`   Count: ${agata.routes.length}`);
    }

  } finally {
    await browser.close();
  }
}

// Run scraper
scrapeStopsByID().catch(console.error);
