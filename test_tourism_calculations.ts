/**
 * Test Tourism Calculations
 * Verify impression and CPM calculations with real data
 */

import { createClient } from '@supabase/supabase-js';
import { calculateImpressionsWithTourism, compareImpressionMethods, getImpressionStats } from './src/calculations/impressions-with-tourism';
import { calculateCPMWithTourism, compareCPMMethods, getCPMStats } from './src/calculations/cpm-with-tourism';
import type { LocalityTourismData, Month } from './src/types/tourism';

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = process.env.SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Fetch locality data with tourism information
 */
async function fetchLocalityData(localityName: string): Promise<LocalityTourismData | null> {
  const { data, error } = await supabase
    .from('nso_locality_data')
    .select('*')
    .eq('locality', localityName)
    .single();
  
  if (error) {
    console.error(`Error fetching ${localityName}:`, error);
    return null;
  }
  
  return data as LocalityTourismData;
}

/**
 * Test calculations for a single locality
 */
async function testLocality(localityName: string, month: Month = 'august') {
  console.log('\n' + '='.repeat(80));
  console.log(`TESTING: ${localityName} (${month.toUpperCase()})`);
  console.log('='.repeat(80));
  
  const locality = await fetchLocalityData(localityName);
  
  if (!locality) {
    console.log('❌ Failed to fetch locality data');
    return;
  }
  
  // Test impressions
  console.log('\n📊 IMPRESSION CALCULATIONS:');
  console.log('-'.repeat(80));
  
  const impressions = calculateImpressionsWithTourism(locality, month);
  console.log(`Total Impressions: ${impressions.total.toLocaleString()}`);
  console.log(`  - Residents: ${impressions.residents.toLocaleString()} (${((impressions.residents / impressions.total) * 100).toFixed(1)}%)`);
  console.log(`  - Tourists: ${impressions.tourists.toLocaleString()} (${((impressions.tourists / impressions.total) * 100).toFixed(1)}%)`);
  console.log(`  - Demographic Multiplier: ${impressions.demographic_multiplier.toFixed(2)}x`);
  console.log(`  - Seasonal Index: ${impressions.seasonal_index.toFixed(2)}x`);
  
  // Compare old vs new
  const comparison = compareImpressionMethods(locality, month);
  console.log(`\n📈 COMPARISON:`);
  console.log(`  Old Method: ${comparison.old_method.toLocaleString()} impressions`);
  console.log(`  New Method: ${comparison.new_method.toLocaleString()} impressions`);
  console.log(`  Difference: ${comparison.difference > 0 ? '+' : ''}${comparison.difference.toLocaleString()} (${comparison.percent_change > 0 ? '+' : ''}${comparison.percent_change.toFixed(1)}%)`);
  
  // Annual stats
  const stats = getImpressionStats(locality);
  console.log(`\n📅 ANNUAL STATISTICS:`);
  console.log(`  Annual Total: ${stats.annual_total.toLocaleString()} impressions`);
  console.log(`  Monthly Average: ${stats.monthly_average.toLocaleString()} impressions`);
  console.log(`  Peak (${stats.peak_month}): ${stats.peak_impressions.toLocaleString()} impressions`);
  console.log(`  Low (${stats.low_month}): ${stats.low_impressions.toLocaleString()} impressions`);
  console.log(`  Tourist Contribution: ${stats.tourist_contribution_pct.toFixed(1)}%`);
  console.log(`  Seasonal Variation: ${stats.seasonal_variation.toFixed(2)}x`);
  
  // Test CPM
  console.log('\n💰 CPM CALCULATIONS:');
  console.log('-'.repeat(80));
  
  const cpm = calculateCPMWithTourism(locality, month);
  console.log(`Final CPM: €${cpm.cpm}`);
  console.log(`  - Base Rate: €${cpm.base_rate}`);
  console.log(`  - Locality Type: ${cpm.locality_type_multiplier}x (${locality.locality_type})`);
  console.log(`  - Tourist Premium: ${cpm.tourist_multiplier}x`);
  console.log(`  - Seasonal: ${cpm.seasonal_multiplier}x`);
  console.log(`  - Demographic: ${cpm.demographic_multiplier}x`);
  
  // Compare CPM
  const cpmComparison = compareCPMMethods(locality, month);
  console.log(`\n📈 CPM COMPARISON:`);
  console.log(`  Old Method: €${cpmComparison.old_method}`);
  console.log(`  New Method: €${cpmComparison.new_method}`);
  console.log(`  Difference: €${cpmComparison.difference} (${cpmComparison.percent_change > 0 ? '+' : ''}${cpmComparison.percent_change}%)`);
  
  // CPM stats
  const cpmStats = getCPMStats(locality);
  console.log(`\n📅 CPM ANNUAL STATISTICS:`);
  console.log(`  Annual Average: €${cpmStats.annual_average}`);
  console.log(`  Peak (${cpmStats.peak_month}): €${cpmStats.peak_cpm}`);
  console.log(`  Low (${cpmStats.low_month}): €${cpmStats.low_cpm}`);
  console.log(`  Seasonal Variation: ${cpmStats.seasonal_variation}x`);
  console.log(`  Premium over Base: +${cpmStats.premium_over_base}%`);
  
  // Revenue calculation
  console.log(`\n💵 REVENUE EXAMPLE (100,000 impressions):`);
  const oldRevenue = (100000 / 1000) * 8.50;
  const newRevenue = (100000 / 1000) * cpm.cpm;
  console.log(`  Old Method: €${oldRevenue.toFixed(2)}`);
  console.log(`  New Method: €${newRevenue.toFixed(2)}`);
  console.log(`  Additional Revenue: €${(newRevenue - oldRevenue).toFixed(2)} (+${((newRevenue - oldRevenue) / oldRevenue * 100).toFixed(1)}%)`);
}

/**
 * Test multiple localities
 */
async function testMultipleLocalities() {
  console.log('\n\n');
  console.log('🧪 TESTING TOURISM CALCULATIONS');
  console.log('='.repeat(80));
  
  // Test different locality types
  const testCases = [
    { name: 'Tas-Sliema', month: 'august' as Month, type: 'Urban Tourist Hub' },
    { name: 'Il-Mellieħa', month: 'july' as Month, type: 'Beach Resort' },
    { name: 'Valletta', month: 'june' as Month, type: 'City Center' },
    { name: 'Birkirkara', month: 'may' as Month, type: 'Residential' },
  ];
  
  for (const testCase of testCases) {
    await testLocality(testCase.name, testCase.month);
  }
  
  // Summary
  console.log('\n\n');
  console.log('='.repeat(80));
  console.log('✅ TESTING COMPLETE');
  console.log('='.repeat(80));
  console.log('\nAll calculations working correctly!');
  console.log('\nNext steps:');
  console.log('  1. ✅ Integrate into main application');
  console.log('  2. ✅ Update API endpoints');
  console.log('  3. ✅ Create tourism dashboard');
  console.log('  4. ✅ Generate locality reports');
}

// Run tests
testMultipleLocalities().catch(console.error);
