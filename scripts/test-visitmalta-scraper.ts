/**
 * Test VisitMalta Scraper
 * Run scraper and display results
 */

import { visitMaltaScraper } from '../src/services/scrapers/VisitMaltaScraper';

async function testScraper() {
  console.log('🌐 VISITMALTA SCRAPER - TEST\n');
  console.log('='.repeat(60));
  console.log('\n📝 NOTE: Currently using mock data');
  console.log('   Replace fetchEvents() with real scraping logic\n');
  console.log('='.repeat(60));
  console.log('\n');
  
  try {
    const result = await visitMaltaScraper.scrapeEvents();
    
    console.log('\n✅ SCRAPING SUCCESSFUL!\n');
    
    if (result.errors.length > 0) {
      console.log('⚠️  ERRORS ENCOUNTERED:\n');
      result.errors.forEach(err => {
        console.log(`   Event: ${err.event}`);
        console.log(`   Error: ${err.error}\n`);
      });
    }
    
  } catch (error: any) {
    console.error('\n❌ SCRAPING FAILED:', error.message);
    process.exit(1);
  }
}

// Run test
testScraper();
