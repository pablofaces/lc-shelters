/**
 * Test ShowsHappening Scraper V2
 * Tests systematic multi-page scraping
 */

import { config } from 'dotenv';
import { ShowsHappeningScraper } from '../src/services/scrapers/ShowsHappeningScraper_v2';

// Load environment variables
config();

async function testScraper() {
  console.log('🧪 TESTING SHOWSHAPPENING SCRAPER V2\n');
  console.log('='.repeat(60));
  console.log('This will systematically scrape events from ShowsHappening.com');
  console.log('Walking through 6 months of calendar data');
  console.log('='.repeat(60));
  console.log('\n');
  
  try {
    const scraper = new ShowsHappeningScraper();
    const result = await scraper.scrapeEvents();
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ TEST COMPLETE');
    console.log('='.repeat(60));
    console.log(`\nResults:`);
    console.log(`  Total found: ${result.total_found}`);
    console.log(`  New events: ${result.new_events}`);
    console.log(`  Updated events: ${result.updated_events}`);
    console.log(`  Skipped events: ${result.skipped_events}`);
    console.log(`  Errors: ${result.errors.length}`);
    
    if (result.errors.length > 0) {
      console.log(`\n⚠️  Errors encountered:`);
      result.errors.forEach((err, i) => {
        console.log(`  ${i + 1}. ${err.event}: ${err.error}`);
      });
    }
    
    console.log('\n💡 Next: Run calculate-event-impacts.ts to calculate bus stop impacts\n');
    
  } catch (error: any) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run test
testScraper();
