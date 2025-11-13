/**
 * Test All Scrapers
 * Run all event scrapers and display combined results
 */

import { config } from 'dotenv';
import { scraperOrchestrator } from '../src/services/ScraperOrchestrator';

// Load environment variables
config();

async function testAllScrapers() {
  console.log('🌐 ALL SCRAPERS - TEST\n');
  console.log('='.repeat(60));
  console.log('\n📝 NOTE: This will scrape REAL data from multiple sources:');
  console.log('   - ShowsHappening.com');
  console.log('   - VisitMalta.com');
  console.log('   Events will be created as "pending" for review\n');
  console.log('='.repeat(60));
  console.log('\n');
  
  try {
    const result = await scraperOrchestrator.runAll();
    
    console.log('\n' + '='.repeat(60));
    console.log('📊 ALL SCRAPERS COMPLETE');
    console.log('='.repeat(60));
    console.log(`\nTotal scrapers run: ${result.total_scrapers}`);
    console.log(`Successful: ${result.successful}`);
    console.log(`Failed: ${result.failed}`);
    console.log(`\nTotal events found: ${result.total_events_found}`);
    console.log(`New events: ${result.total_new_events}`);
    console.log(`Updated events: ${result.total_updated_events}`);
    
    console.log('\n📊 BREAKDOWN BY SOURCE:');
    for (const scraperResult of result.results) {
      console.log(`\n${scraperResult.scraper}:`);
      console.log(`  Status: ${scraperResult.status}`);
      console.log(`  Events found: ${scraperResult.events_found}`);
      console.log(`  New: ${scraperResult.new_events}`);
      console.log(`  Updated: ${scraperResult.updated_events}`);
      if (scraperResult.error) {
        console.log(`  Error: ${scraperResult.error}`);
      }
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('\n✅ SCRAPING COMPLETE!');
    console.log('📊 Check your database for new pending events!');
    console.log('💡 Next: Run calculate-event-impacts.ts to find affected bus stops\n');
    
  } catch (error: any) {
    console.error('\n❌ SCRAPING FAILED:', error.message);
    process.exit(1);
  }
}

// Run test
testAllScrapers();
