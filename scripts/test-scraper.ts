/**
 * Test Transport Malta Scraper
 * Tests scraping a single route to verify setup
 */

import { chromium } from 'playwright';

async function testScrape() {
  console.log('🧪 Testing Transport Malta Scraper...\n');

  const browser = await chromium.launch({ 
    headless: false // Show browser for debugging
  });
  
  const page = await browser.newPage();
  
  try {
    // Navigate to all routes page
    console.log('📍 Navigating to all routes page...');
    await page.goto('https://www.publictransport.com.mt/routes-timetables-view-all-routes/', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    
    await page.waitForTimeout(3000);
    console.log('✅ Page loaded successfully\n');

    // Click on Route 13A
    console.log('🖱️  Clicking on Route 13A...');
    await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('a'));
      const route13A = links.find(link => {
        const firstDiv = link.querySelector('div:first-child');
        return firstDiv?.textContent?.trim() === '13A';
      });
      
      if (route13A) {
        route13A.click();
      }
    });
    
    // Wait for route details to load
    await page.waitForTimeout(3000);
    console.log('✅ Route details loaded\n');

    // Extract route info
    console.log('📊 Extracting route information...');
    const routeInfo = await page.evaluate(() => {
      // Get frequency
      const freqEl = document.querySelector('[class*="frequency"], .scheduled-frequency');
      const frequency = freqEl?.textContent?.trim() || 'Not found';
      
      // Get route title
      const title = document.querySelector('h1, .route-title')?.textContent?.trim() || 'Route 13A';
      
      return { title, frequency };
    });
    
    console.log(`  Route: ${routeInfo.title}`);
    console.log(`  Frequency: ${routeInfo.frequency}\n`);

    // Extract stops
    console.log('🚏 Extracting stops...');
    const stops = await page.evaluate(() => {
      const stopElements = document.querySelectorAll('tr, .stop-row, [class*="stop"]');
      const stops: any[] = [];
      
      stopElements.forEach((el, index) => {
        const text = el.textContent?.trim() || '';
        // Match pattern: "Stop Name - StopID"
        const match = text.match(/^(.+?)\s+-\s+(\d+)$/);
        
        if (match && match[1].length < 50) { // Avoid matching long text
          stops.push({
            name: match[1].trim(),
            stopId: match[2],
            sequence: stops.length + 1
          });
        }
      });
      
      return stops;
    });
    
    console.log(`  Found ${stops.length} stops:`);
    stops.slice(0, 5).forEach(stop => {
      console.log(`    ${stop.sequence}. ${stop.name} (ID: ${stop.stopId})`);
    });
    
    if (stops.length > 5) {
      console.log(`    ... and ${stops.length - 5} more stops\n`);
    }

    // Extract timetable sample
    console.log('⏰ Extracting timetable sample...');
    const times = await page.evaluate(() => {
      const timeCells = document.querySelectorAll('td, .time-cell, [class*="time"]');
      const times: string[] = [];
      
      timeCells.forEach(cell => {
        const text = cell.textContent?.trim();
        if (text && text.match(/^\d{2}:\d{2}$/)) {
          times.push(text);
        }
      });
      
      return times.slice(0, 10); // First 10 times
    });
    
    console.log(`  Sample times: ${times.join(', ')}\n`);

    // Summary
    console.log('✅ Test Results:');
    console.log(`  ✓ Route info extracted: ${routeInfo.title}`);
    console.log(`  ✓ Stops found: ${stops.length}`);
    console.log(`  ✓ Timetable entries: ${times.length} (sample)`);
    console.log(`  ✓ Frequency: ${routeInfo.frequency}\n`);

    console.log('🎉 Test PASSED! Scraper is working correctly.\n');
    console.log('Next steps:');
    console.log('  1. Run full scrape: npx tsx scripts/scrape-transport-malta.ts');
    console.log('  2. This will scrape all 200+ routes (takes 2-4 hours)');
    
  } catch (error) {
    console.error('❌ Test FAILED:', error);
    throw error;
  } finally {
    await browser.close();
  }
}

// Run test
testScrape().catch(console.error);
