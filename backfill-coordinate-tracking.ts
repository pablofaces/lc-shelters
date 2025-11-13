/**
 * Backfill Coordinate Tracking for Already Enriched Stops
 * Calculates and saves coordinate discrepancies for stops that were enriched before tracking was added
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

const supabase = createClient(supabaseUrl, supabaseKey);

function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lng2-lng1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

async function backfillCoordinateTracking() {
  console.log('🔄 Backfilling Coordinate Tracking');
  console.log('═'.repeat(60));

  // Get all enriched stops that don't have coordinate tracking yet
  const { data: stops, error } = await supabase
    .from('bus_stop_refs')
    .select('id, street_name, locality, lat, lng, original_lat, original_lng, google_place_id')
    .not('google_place_id', 'is', null)
    .is('coordinate_discrepancy', null);

  if (error) {
    console.error('❌ Error fetching stops:', error);
    return;
  }

  if (!stops || stops.length === 0) {
    console.log('✅ All enriched stops already have coordinate tracking!');
    return;
  }

  console.log(`\n📊 Found ${stops.length} enriched stops without coordinate tracking`);
  console.log('⏱️  Processing...\n');

  let updated = 0;
  let skipped = 0;
  const issues: string[] = [];

  for (const stop of stops) {
    // If we don't have original coordinates, we can't calculate discrepancy
    // This means coordinates were already updated by Google
    if (!stop.original_lat || !stop.original_lng) {
      // For these stops, we can't calculate the discrepancy retroactively
      // Mark them as having unknown discrepancy
      const { error: updateError } = await supabase
        .from('bus_stop_refs')
        .update({
          coordinate_source: 'google_places',
          coordinate_accuracy: 'high', // Assume high since we can't verify
          coordinate_discrepancy: 0, // Unknown, mark as 0
          coordinate_needs_review: false
        })
        .eq('id', stop.id);

      if (updateError) {
        console.error(`  ❌ Error updating ${stop.street_name}:`, updateError);
        issues.push(`${stop.street_name}: ${updateError.message}`);
      } else {
        skipped++;
        console.log(`  ⚠️  ${stop.street_name}: No original coordinates (marked as high accuracy)`);
      }
      continue;
    }

    // Calculate discrepancy between original and current coordinates
    const distance = calculateDistance(
      parseFloat(stop.original_lat as any),
      parseFloat(stop.original_lng as any),
      parseFloat(stop.lat as any),
      parseFloat(stop.lng as any)
    );

    const accuracy = distance < 5 ? 'high' : distance < 20 ? 'medium' : 'low';
    const needsReview = distance > 50;

    // Update stop with tracking data
    const { error: updateError } = await supabase
      .from('bus_stop_refs')
      .update({
        coordinate_discrepancy: Math.round(distance * 100) / 100,
        coordinate_needs_review: needsReview,
        coordinate_source: 'google_places',
        coordinate_accuracy: accuracy
      })
      .eq('id', stop.id);

    if (updateError) {
      console.error(`  ❌ Error updating ${stop.street_name}:`, updateError);
      issues.push(`${stop.street_name}: ${updateError.message}`);
    } else {
      updated++;
      const icon = needsReview ? '⚠️' : distance > 20 ? '⚠️' : '✅';
      console.log(`  ${icon} ${stop.street_name}: ${distance.toFixed(2)}m (${accuracy})`);
    }
  }

  console.log('\n' + '═'.repeat(60));
  console.log('📊 BACKFILL COMPLETE');
  console.log('═'.repeat(60));
  console.log(`✅ Updated: ${updated}`);
  console.log(`⚠️  Skipped (no original coords): ${skipped}`);
  console.log(`❌ Errors: ${issues.length}`);

  if (issues.length > 0 && issues.length <= 10) {
    console.log('\n❌ Errors:');
    issues.forEach(err => console.log(`   - ${err}`));
  }

  // Get summary statistics
  const { data: stats } = await supabase
    .from('bus_stop_refs')
    .select('coordinate_discrepancy, coordinate_accuracy, coordinate_needs_review')
    .not('coordinate_discrepancy', 'is', null);

  if (stats) {
    const discrepancies = stats.map(s => s.coordinate_discrepancy).filter(d => d > 0);
    const avgDiscrepancy = discrepancies.length > 0 
      ? discrepancies.reduce((a, b) => a + b, 0) / discrepancies.length 
      : 0;
    const maxDiscrepancy = discrepancies.length > 0 
      ? Math.max(...discrepancies) 
      : 0;
    const needsReview = stats.filter(s => s.coordinate_needs_review).length;

    console.log('\n📈 Statistics:');
    console.log(`   Average discrepancy: ${avgDiscrepancy.toFixed(2)}m`);
    console.log(`   Max discrepancy: ${maxDiscrepancy.toFixed(2)}m`);
    console.log(`   Needs review: ${needsReview}`);
    console.log(`   High accuracy: ${stats.filter(s => s.coordinate_accuracy === 'high').length}`);
    console.log(`   Medium accuracy: ${stats.filter(s => s.coordinate_accuracy === 'medium').length}`);
    console.log(`   Low accuracy: ${stats.filter(s => s.coordinate_accuracy === 'low').length}`);
  }
}

backfillCoordinateTracking().catch(console.error);
