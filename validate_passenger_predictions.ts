/**
 * Validate Impression Predictions Against Actual Passenger Data
 * 
 * This script compares our impression calculations with real passenger counts
 * to measure accuracy and identify areas for improvement.
 */

import { createClient } from '@supabase/supabase-js';
import { calculateBusStopImpressions } from './src/services/ImpressionCalculationService';

const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseKey);

interface ValidationResult {
  stopId: string;
  streetName: string;
  locality: string;
  actualAnnualPassengers: number;
  predictedPassengerImpressions: number;
  predictedTotalImpressions: number;
  passengerRatio: number; // predicted / actual
  confidence: number;
  hasOSM: boolean;
  roadType?: string;
}

/**
 * Fetch stops with passenger data for validation
 */
async function getStopsForValidation(limit: number = 100): Promise<any[]> {
  const { data, error } = await supabase.rpc('get_stops_with_passenger_data', {
    min_months: 12, // At least 1 year of data
    result_limit: limit
  });
  
  if (error) {
    // Fallback query if RPC doesn't exist
    const { data: stops, error: stopsError } = await supabase
      .from('bus_stop_refs')
      .select(`
        id,
        street_name,
        locality,
        lat,
        lng
      `)
      .not('lat', 'is', null)
      .not('lng', 'is', null)
      .limit(limit);
    
    if (stopsError) throw stopsError;
    return stops || [];
  }
  
  return data || [];
}

/**
 * Get actual annual passengers for a stop
 */
async function getActualAnnualPassengers(stopId: string): Promise<number | null> {
  const { data, error } = await supabase
    .from('bus_stop_passenger_data')
    .select('passenger_count, year, month')
    .eq('bus_stop_id', stopId)
    .gte('year', 2022);
  
  if (error || !data || data.length === 0) {
    return null;
  }
  
  // Calculate average monthly and extrapolate to annual
  const avgMonthly = data.reduce((sum, r) => sum + r.passenger_count, 0) / data.length;
  return Math.round(avgMonthly * 12);
}

/**
 * Validate a single stop
 */
async function validateStop(stop: any): Promise<ValidationResult | null> {
  try {
    // Get actual passengers
    const actualPassengers = await getActualAnnualPassengers(stop.id);
    if (!actualPassengers) {
      return null; // Skip stops without passenger data
    }
    
    // Get predicted impressions
    const impressions = await calculateBusStopImpressions(stop.id);
    if (!impressions) {
      return null; // Skip if calculation failed
    }
    
    // Calculate ratio (how close are we?)
    const passengerRatio = impressions.bus_passengers / (actualPassengers / 365); // Daily
    
    return {
      stopId: stop.id,
      streetName: stop.street_name,
      locality: stop.locality,
      actualAnnualPassengers: actualPassengers,
      predictedPassengerImpressions: impressions.bus_passengers,
      predictedTotalImpressions: impressions.total,
      passengerRatio,
      confidence: impressions.confidence_score,
      hasOSM: impressions.data_sources_used.includes('osm'),
      roadType: stop.road_type
    };
  } catch (error) {
    console.error(`Error validating stop ${stop.id}:`, error);
    return null;
  }
}

/**
 * Calculate accuracy metrics
 */
function calculateMetrics(results: ValidationResult[]) {
  const ratios = results.map(r => r.passengerRatio);
  
  // Mean Absolute Error (how far off are we on average?)
  const mae = ratios.reduce((sum, r) => sum + Math.abs(r - 1), 0) / ratios.length;
  
  // Root Mean Square Error
  const rmse = Math.sqrt(
    ratios.reduce((sum, r) => sum + Math.pow(r - 1, 2), 0) / ratios.length
  );
  
  // Percentage within 20% of actual
  const within20Pct = ratios.filter(r => Math.abs(r - 1) <= 0.2).length / ratios.length;
  
  // Percentage within 50% of actual
  const within50Pct = ratios.filter(r => Math.abs(r - 1) <= 0.5).length / ratios.length;
  
  // Average confidence
  const avgConfidence = results.reduce((sum, r) => sum + r.confidence, 0) / results.length;
  
  // Breakdown by OSM availability
  const withOSM = results.filter(r => r.hasOSM);
  const withoutOSM = results.filter(r => !r.hasOSM);
  
  return {
    totalStops: results.length,
    mae: mae * 100, // As percentage
    rmse: rmse * 100,
    within20Pct: within20Pct * 100,
    within50Pct: within50Pct * 100,
    avgConfidence: avgConfidence * 100,
    withOSM: {
      count: withOSM.length,
      avgRatio: withOSM.reduce((sum, r) => sum + r.passengerRatio, 0) / withOSM.length,
      avgConfidence: withOSM.reduce((sum, r) => sum + r.confidence, 0) / withOSM.length * 100
    },
    withoutOSM: {
      count: withoutOSM.length,
      avgRatio: withoutOSM.reduce((sum, r) => sum + r.passengerRatio, 0) / withoutOSM.length,
      avgConfidence: withoutOSM.reduce((sum, r) => sum + r.confidence, 0) / withoutOSM.length * 100
    }
  };
}

/**
 * Main validation
 */
async function main() {
  console.log('\n🔍 PASSENGER DATA VALIDATION');
  console.log('═'.repeat(60));
  console.log('Comparing predicted impressions vs actual passenger counts\n');
  
  try {
    // Fetch stops
    console.log('📊 Fetching stops with passenger data...');
    const stops = await getStopsForValidation(100);
    console.log(`✅ Found ${stops.length} stops to validate\n`);
    
    // Validate each stop
    console.log('🔄 Validating stops...');
    const results: ValidationResult[] = [];
    
    for (let i = 0; i < stops.length; i++) {
      const stop = stops[i];
      process.stdout.write(`\r   Progress: ${i + 1}/${stops.length} (${Math.round((i + 1) / stops.length * 100)}%)`);
      
      const result = await validateStop(stop);
      if (result) {
        results.push(result);
      }
      
      // Small delay to avoid overwhelming the API
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    console.log('\n\n✅ Validation complete!\n');
    
    // Calculate metrics
    const metrics = calculateMetrics(results);
    
    // Display results
    console.log('═'.repeat(60));
    console.log('📊 VALIDATION RESULTS');
    console.log('═'.repeat(60));
    console.log(`\n📈 Overall Metrics:`);
    console.log(`   Stops Validated: ${metrics.totalStops}`);
    console.log(`   Mean Absolute Error: ${metrics.mae.toFixed(1)}%`);
    console.log(`   Root Mean Square Error: ${metrics.rmse.toFixed(1)}%`);
    console.log(`   Within 20% of actual: ${metrics.within20Pct.toFixed(1)}%`);
    console.log(`   Within 50% of actual: ${metrics.within50Pct.toFixed(1)}%`);
    console.log(`   Average Confidence: ${metrics.avgConfidence.toFixed(1)}%`);
    
    console.log(`\n🗺️  With OSM Data (${metrics.withOSM.count} stops):`);
    console.log(`   Avg Ratio: ${metrics.withOSM.avgRatio.toFixed(2)}x`);
    console.log(`   Avg Confidence: ${metrics.withOSM.avgConfidence.toFixed(1)}%`);
    
    console.log(`\n❌ Without OSM Data (${metrics.withoutOSM.count} stops):`);
    console.log(`   Avg Ratio: ${metrics.withoutOSM.avgRatio.toFixed(2)}x`);
    console.log(`   Avg Confidence: ${metrics.withoutOSM.avgConfidence.toFixed(1)}%`);
    
    // Show best and worst predictions
    const sorted = results.sort((a, b) => Math.abs(a.passengerRatio - 1) - Math.abs(b.passengerRatio - 1));
    
    console.log(`\n✅ Best Predictions (Top 5):`);
    sorted.slice(0, 5).forEach((r, i) => {
      console.log(`   ${i + 1}. ${r.streetName} (${r.locality})`);
      console.log(`      Actual: ${r.actualAnnualPassengers.toLocaleString()} passengers/year`);
      console.log(`      Predicted: ${(r.predictedPassengerImpressions * 365).toLocaleString()}`);
      console.log(`      Ratio: ${r.passengerRatio.toFixed(2)}x | Confidence: ${(r.confidence * 100).toFixed(0)}%`);
    });
    
    console.log(`\n❌ Worst Predictions (Bottom 5):`);
    sorted.slice(-5).reverse().forEach((r, i) => {
      console.log(`   ${i + 1}. ${r.streetName} (${r.locality})`);
      console.log(`      Actual: ${r.actualAnnualPassengers.toLocaleString()} passengers/year`);
      console.log(`      Predicted: ${(r.predictedPassengerImpressions * 365).toLocaleString()}`);
      console.log(`      Ratio: ${r.passengerRatio.toFixed(2)}x | Confidence: ${(r.confidence * 100).toFixed(0)}%`);
    });
    
    console.log('\n═'.repeat(60));
    console.log('💡 Recommendations:');
    console.log('═'.repeat(60));
    
    if (metrics.mae > 50) {
      console.log('   ⚠️  High error rate - consider adjusting passenger visibility factor');
    }
    if (metrics.withOSM.avgRatio < 0.5 || metrics.withOSM.avgRatio > 2) {
      console.log('   ⚠️  OSM-based predictions need calibration');
    }
    if (metrics.withoutOSM.avgRatio < 0.5 || metrics.withoutOSM.avgRatio > 2) {
      console.log('   ⚠️  Non-OSM predictions need calibration');
    }
    if (metrics.within50Pct < 70) {
      console.log('   ⚠️  Less than 70% within 50% - model needs improvement');
    } else if (metrics.within50Pct >= 80) {
      console.log('   ✅ Good accuracy - 80%+ within 50% of actual');
    }
    
    console.log('\n✨ Done!\n');
    
  } catch (error) {
    console.error('\n❌ ERROR:', error);
    process.exit(1);
  }
}

// Run validation
main();
