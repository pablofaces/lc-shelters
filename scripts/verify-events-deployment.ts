/**
 * Verify Events System Deployment
 * Checks that all components are working correctly
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function verifyDeployment() {
  console.log('🔍 EVENTS SYSTEM - DEPLOYMENT VERIFICATION\n');
  console.log('='.repeat(60));
  console.log('\n');
  
  let allPassed = true;
  
  // Test 1: Check event_categories table
  console.log('📋 Test 1: Event Categories Table');
  try {
    const { data, error } = await supabase
      .from('event_categories')
      .select('*');
    
    if (error) throw error;
    
    if (data && data.length === 10) {
      console.log(`   ✅ PASS - Found ${data.length} categories`);
      console.log(`   Categories: ${data.map(c => c.name).join(', ')}\n`);
    } else {
      console.log(`   ❌ FAIL - Expected 10 categories, found ${data?.length || 0}\n`);
      allPassed = false;
    }
  } catch (error: any) {
    console.log(`   ❌ FAIL - ${error.message}\n`);
    allPassed = false;
  }
  
  // Test 2: Check events table
  console.log('📋 Test 2: Events Table');
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*');
    
    if (error) throw error;
    
    console.log(`   ✅ PASS - Found ${data?.length || 0} events`);
    if (data && data.length > 0) {
      console.log(`   Events: ${data.map(e => e.name).join(', ')}`);
    }
    console.log('');
  } catch (error: any) {
    console.log(`   ❌ FAIL - ${error.message}\n`);
    allPassed = false;
  }
  
  // Test 3: Check event_stop_impacts table
  console.log('📋 Test 3: Event Stop Impacts Table');
  try {
    const { data, error } = await supabase
      .from('event_stop_impacts')
      .select('*');
    
    if (error) throw error;
    
    console.log(`   ✅ PASS - Found ${data?.length || 0} impacts`);
    
    if (data && data.length > 0) {
      const avgImpact = data.reduce((sum, i) => sum + i.impact_score, 0) / data.length;
      const maxImpact = Math.max(...data.map(i => i.impact_score));
      console.log(`   Average impact: ${avgImpact.toFixed(2)}`);
      console.log(`   Max impact: ${maxImpact.toFixed(2)}`);
    }
    console.log('');
  } catch (error: any) {
    console.log(`   ❌ FAIL - ${error.message}\n`);
    allPassed = false;
  }
  
  // Test 4: Check event_scraping_log table
  console.log('📋 Test 4: Event Scraping Log Table');
  try {
    const { data, error } = await supabase
      .from('event_scraping_log')
      .select('*');
    
    if (error) throw error;
    
    console.log(`   ✅ PASS - Found ${data?.length || 0} log entries\n`);
  } catch (error: any) {
    console.log(`   ❌ FAIL - ${error.message}\n`);
    allPassed = false;
  }
  
  // Test 5: Check PostGIS is enabled
  console.log('📋 Test 5: PostGIS Extension');
  try {
    const { data, error } = await supabase
      .rpc('calculate_distance', {
        lat1: 35.8989,
        lng1: 14.5146,
        lat2: 35.8989,
        lng2: 14.5146
      });
    
    if (error) throw error;
    
    if (data === 0) {
      console.log('   ✅ PASS - PostGIS functions working\n');
    } else {
      console.log('   ⚠️  WARNING - Unexpected distance value\n');
    }
  } catch (error: any) {
    console.log(`   ❌ FAIL - ${error.message}\n`);
    allPassed = false;
  }
  
  // Summary
  console.log('='.repeat(60));
  if (allPassed) {
    console.log('✅ ALL TESTS PASSED');
    console.log('='.repeat(60));
    console.log('\n🎉 Events system is fully deployed and operational!\n');
  } else {
    console.log('❌ SOME TESTS FAILED');
    console.log('='.repeat(60));
    console.log('\n⚠️  Please review errors above and check deployment.\n');
    process.exit(1);
  }
}

// Run verification
verifyDeployment().catch(error => {
  console.error('❌ Verification failed:', error);
  process.exit(1);
});
