/**
 * Test ShowsHappening Scraper
 * Run scraper and display results
 */

// IMPORTANT: Load env vars BEFORE importing any modules
import { config } from 'dotenv';
config();

// Now set them explicitly for Node.js
process.env.VITE_SUPABASE_URL = process.env.VITE_SUPABASE_URL || 'https://dmejdxjbvzltxwrafdub.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

import { showsHappeningScraper } from '../src/services/scrapers/ShowsHappeningScraper';

async function testScraper() {
  console.log('🌐 SHOWSHAPPENING SCRAPER - TEST\n');
  console.log('='.repeat(60));
  console.log('\n📝 NOTE: This will scrape REAL data from ShowsHappening.com');
  console.log('   Events will be created as "pending" for review\n');
  console.log('='.repeat(60));
  console.log('\n');
  
  try {
    const result = await showsHappeningScraper.scrapeEvents();
    
    console.log('\n✅ SCRAPING SUCCESSFUL!\n');
    console.log('📊 SUMMARY:');
    console.log(`   Total found: ${result.total_found}`);
    console.log(`   New events: ${result.new_events}`);
    console.log(`   Updated events: ${result.updated_events}`);
    console.log(`   Skipped events: ${result.skipped_events}`);
    console.log(`   Errors: ${result.errors.length}\n`);
    
    if (result.errors.length > 0) {
      console.log('⚠️  ERRORS ENCOUNTERED:\n');
      result.errors.forEach(err => {
        console.log(`   Event: ${err.event}`);
        console.log(`   Error: ${err.error}\n`);
      });
    }
    
    console.log('✅ Check your database for new pending events!');
    console.log('   Review and approve them in the admin interface.\n');
    
  } catch (error: any) {
    console.error('\n❌ SCRAPING FAILED:', error.message);
    process.exit(1);
  }
}

// Run test
testScraper();
