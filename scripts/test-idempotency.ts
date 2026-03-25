/**
 * Test Idempotency - Verify No Duplicates
 * Runs scrapers multiple times and confirms no duplicates are created
 */

import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { ShowsHappeningScraper } from '../src/services/scrapers/ShowsHappeningScraper_v2';

// Load environment variables
config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testIdempotency() {
  console.log('🧪 IDEMPOTENCY TEST - DUPLICATE PREVENTION\n');
  console.log('='.repeat(60));
  console.log('This test runs the scraper 3 times and verifies:');
  console.log('1. First run creates new events');
  console.log('2. Second run updates existing events (no new ones)');
  console.log('3. Third run also updates (no new ones)');
  console.log('4. Database count stays the same after first run');
  console.log('='.repeat(60));
  console.log('\n');
  
  try {
    const scraper = new ShowsHappeningScraper();
    
    // Get initial count
    const { count: initialCount } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('source', 'showshappening');
    
    console.log(`📊 Initial event count: ${initialCount}\n`);
    
    // Run 1
    console.log('🔄 RUN 1: First scrape (should create new events)\n');
    const result1 = await scraper.scrapeEvents();
    
    const { count: countAfterRun1 } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('source', 'showshappening');
    
    console.log(`\n📊 After Run 1:`);
    console.log(`  Events in DB: ${countAfterRun1}`);
    console.log(`  New events: ${result1.new_events}`);
    console.log(`  Updated events: ${result1.updated_events}`);
    console.log(`  Expected: ${initialCount! + result1.new_events}`);
    console.log(`  Actual: ${countAfterRun1}`);
    console.log(`  ✅ Match: ${countAfterRun1 === (initialCount! + result1.new_events)}\n`);
    
    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Run 2
    console.log('🔄 RUN 2: Second scrape (should update, not create)\n');
    const result2 = await scraper.scrapeEvents();
    
    const { count: countAfterRun2 } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('source', 'showshappening');
    
    console.log(`\n📊 After Run 2:`);
    console.log(`  Events in DB: ${countAfterRun2}`);
    console.log(`  New events: ${result2.new_events}`);
    console.log(`  Updated events: ${result2.updated_events}`);
    console.log(`  Expected: ${countAfterRun1} (no change)`);
    console.log(`  Actual: ${countAfterRun2}`);
    console.log(`  ✅ No duplicates: ${countAfterRun2 === countAfterRun1}\n`);
    
    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Run 3
    console.log('🔄 RUN 3: Third scrape (should still update, not create)\n');
    const result3 = await scraper.scrapeEvents();
    
    const { count: countAfterRun3 } = await supabase
      .from('events')
      .select('*', { count: 'exact', head: true })
      .eq('source', 'showshappening');
    
    console.log(`\n📊 After Run 3:`);
    console.log(`  Events in DB: ${countAfterRun3}`);
    console.log(`  New events: ${result3.new_events}`);
    console.log(`  Updated events: ${result3.updated_events}`);
    console.log(`  Expected: ${countAfterRun2} (no change)`);
    console.log(`  Actual: ${countAfterRun3}`);
    console.log(`  ✅ No duplicates: ${countAfterRun3 === countAfterRun2}\n`);
    
    // Final summary
    console.log('='.repeat(60));
    console.log('📊 IDEMPOTENCY TEST RESULTS');
    console.log('='.repeat(60));
    console.log(`\nRun 1: ${result1.new_events} new, ${result1.updated_events} updated`);
    console.log(`Run 2: ${result2.new_events} new, ${result2.updated_events} updated`);
    console.log(`Run 3: ${result3.new_events} new, ${result3.updated_events} updated`);
    console.log(`\nDatabase counts:`);
    console.log(`  Initial: ${initialCount}`);
    console.log(`  After Run 1: ${countAfterRun1} (+${countAfterRun1! - initialCount!})`);
    console.log(`  After Run 2: ${countAfterRun2} (+${countAfterRun2! - countAfterRun1!})`);
    console.log(`  After Run 3: ${countAfterRun3} (+${countAfterRun3! - countAfterRun2!})`);
    
    // Verify expectations
    const run2NoDuplicates = result2.new_events === 0;
    const run3NoDuplicates = result3.new_events === 0;
    const countStable = countAfterRun2 === countAfterRun1 && countAfterRun3 === countAfterRun2;
    
    console.log(`\n✅ Verification:`);
    console.log(`  Run 2 created no new events: ${run2NoDuplicates ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`  Run 3 created no new events: ${run3NoDuplicates ? '✅ PASS' : '❌ FAIL'}`);
    console.log(`  Database count stable: ${countStable ? '✅ PASS' : '❌ FAIL'}`);
    
    if (run2NoDuplicates && run3NoDuplicates && countStable) {
      console.log(`\n🎉 IDEMPOTENCY TEST PASSED!`);
      console.log(`   No duplicates created on repeated runs.`);
      console.log(`   Deduplication working correctly! ✅\n`);
    } else {
      console.log(`\n⚠️  IDEMPOTENCY TEST FAILED!`);
      console.log(`   Duplicates may have been created.`);
      console.log(`   Check deduplication logic! ❌\n`);
      process.exit(1);
    }
    
  } catch (error: any) {
    console.error('\n❌ TEST FAILED:', error.message);
    console.error(error.stack);
    process.exit(1);
  }
}

// Run test
testIdempotency();
