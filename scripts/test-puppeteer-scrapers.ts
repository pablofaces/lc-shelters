/**
 * Test Puppeteer-Based Scrapers
 * Tests both ShowsHappening and VisitMalta with headless browser
 */

// Load environment variables FIRST before any imports
import { config } from 'dotenv';
config();

// Set environment variables explicitly for Node.js
if (!process.env.VITE_SUPABASE_URL) {
  console.error('❌ VITE_SUPABASE_URL not found in environment');
  process.exit(1);
}

import { PuppeteerShowsHappeningScraper } from '../src/services/scrapers/PuppeteerShowsHappeningScraper';
import { PuppeteerVisitMaltaScraper } from '../src/services/scrapers/PuppeteerVisitMaltaScraper';

async function testScrapers() {
  console.log('🧪 TESTING PUPPETEER-BASED SCRAPERS\n');
  console.log('='.repeat(60));
  console.log('Using headless browser to scrape:');
  console.log('1. ShowsHappening.com (calendar navigation)');
  console.log('2. VisitMalta.com (JS-rendered content)');
  console.log('='.repeat(60));
  console.log('\n');
  
  const results = {
    showshappening: null as any,
    visitmalta: null as any
  };
  
  try {
    // Test ShowsHappening
    console.log('🎭 TESTING SHOWSHAPPENING SCRAPER\n');
    const showsScraper = new PuppeteerShowsHappeningScraper();
    results.showshappening = await showsScraper.scrapeEvents();
    
    console.log('\n⏸️  Waiting 5 seconds before next scraper...\n');
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    // Test VisitMalta
    console.log('🏝️  TESTING VISITMALTA SCRAPER\n');
    const maltaScraper = new PuppeteerVisitMaltaScraper();
    results.visitmalta = await maltaScraper.scrapeEvents();
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 COMBINED RESULTS');
    console.log('='.repeat(60));
    console.log(`\nShowsHappening:`);
    console.log(`  Total: ${results.showshappening.total_found}`);
    console.log(`  New: ${results.showshappening.new_events}`);
    console.log(`  Updated: ${results.showshappening.updated_events}`);
    console.log(`  Errors: ${results.showshappening.errors.length}`);
    
    console.log(`\nVisitMalta:`);
    console.log(`  Total: ${results.visitmalta.total_found}`);
    console.log(`  New: ${results.visitmalta.new_events}`);
    console.log(`  Updated: ${results.visitmalta.updated_events}`);
    console.log(`  Errors: ${results.visitmalta.errors.length}`);
    
    const totalEvents = results.showshappening.total_found + results.visitmalta.total_found;
    const totalNew = results.showshappening.new_events + results.visitmalta.new_events;
    
    console.log(`\n📈 GRAND TOTAL:`);
    console.log(`  Events found: ${totalEvents}`);
    console.log(`  New events created: ${totalNew}`);
    
    console.log('\n💡 Next: Run calculate-event-impacts.ts to calculate bus stop impacts\n');
    
  } catch (error: any) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

testScrapers();
