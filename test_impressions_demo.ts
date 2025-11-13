/**
 * Demo: Complete Impression Calculator
 * Shows how the calculator works with and without full data
 */

import { createClient } from '@supabase/supabase-js';
import { 
  calculateCompleteStopImpressions, 
  validateImpressions,
  getDataQualityReport 
} from './src/calculations/stop-impressions-complete';
import type { LocalityTourismData } from './src/types/tourism';

// Initialize Supabase
const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';
const supabase = createClient(supabaseUrl, supabaseKey);

/**
 * Fetch stop and locality data
 */
async function fetchStopData(stopId: string) {
  // Get bus stop
  const { data: stop, error: stopError } = await supabase
    .from('bus_stop_refs')
    .select('id, street_name, lat, lng, locality')
    .eq('id', stopId)
    .single();
  
  if (stopError || !stop) {
    console.error('Error fetching stop:', stopError);
    return null;
  }
  
  // Get OSM enrichment data
  const { data: osmData } = await supabase
    .from('osm_enrichment_data')
    .select('*')
    .eq('site_id', stopId)
    .order('query_timestamp', { ascending: false })
    .limit(1)
    .single();
  
  // Get locality tourism data
  const { data: localityDataArray, error: localityError } = await supabase
    .from('nso_locality_data')
    .select('*')
    .eq('locality', stop.locality);
  
  if (localityError || !localityDataArray || localityDataArray.length === 0) {
    console.error('No locality data found for:', stop.locality);
    console.error('Error:', localityError);
    return null;
  }
  
  const localityData = localityDataArray[0];
  
  return {
    stop: {
      ...stop,
      annual_passengers: 13000, // Example: 13k passengers/year
      osm_data: osmData ? {
        road_name: osmData.road_name,
        road_type: osmData.road_type,
        speed_limit: osmData.speed_limit,
        lanes: osmData.lanes,
        has_sidewalk: osmData.has_sidewalk,
        has_lighting: osmData.has_lighting,
        poi_counts_250m: osmData.poi_counts_250m,
        buildings: osmData.buildings
      } : undefined
    },
    locality: localityData as LocalityTourismData
  };
}

/**
 * Demo with sample data
 */
async function runDemo() {
  console.log('\n🧪 COMPLETE IMPRESSION CALCULATOR - DEMO');
  console.log('='.repeat(80));
  console.log('Demonstrating multi-source impression calculation\n');
  
  // Get a sample stop from database (using Birkirkara which has matching NSO data)
  const { data: stops } = await supabase
    .from('bus_stop_refs')
    .select('id, street_name, locality')
    .eq('locality', 'Birkirkara')
    .not('lat', 'is', null)
    .limit(3);
  
  if (!stops || stops.length === 0) {
    console.log('❌ No stops found in database');
    return;
  }
  
  for (const stopInfo of stops) {
    console.log('\n' + '='.repeat(80));
    console.log(`STOP: ${stopInfo.street_name} (${stopInfo.locality})`);
    console.log('='.repeat(80));
    
    const data = await fetchStopData(stopInfo.id);
    
    if (!data) {
      console.log('❌ Could not fetch complete data\n');
      continue;
    }
    
    const { stop, locality } = data;
    
    // Data quality report
    console.log('\n📊 DATA QUALITY:');
    console.log('-'.repeat(80));
    const quality = getDataQualityReport(stop);
    console.log(`Overall: ${quality.overall_quality.toUpperCase()}`);
    console.log(`Available: ${quality.available_data.join(', ')}`);
    if (quality.missing_data.length > 0) {
      console.log(`Missing: ${quality.missing_data.join(', ')}`);
    }
    
    // Calculate impressions
    console.log('\n📈 IMPRESSIONS (August - Peak Season):');
    console.log('-'.repeat(80));
    
    const impressions = calculateCompleteStopImpressions(stop, locality, 'august');
    
    console.log(`\n✨ Total Daily Impressions: ${impressions.total.toLocaleString()}`);
    console.log(`   Confidence Score: ${(impressions.confidence_score * 100).toFixed(0)}%`);
    
    console.log(`\n📊 Breakdown:`);
    console.log(`   🚗 Vehicular Traffic: ${impressions.vehicular_traffic.toLocaleString()} (${impressions.vehicular_pct.toFixed(1)}%)`);
    console.log(`   🚶 Pedestrian Traffic: ${impressions.pedestrian_traffic.toLocaleString()} (${impressions.pedestrian_pct.toFixed(1)}%)`);
    console.log(`   🚌 Bus Passengers: ${impressions.bus_passengers.toLocaleString()} (${impressions.passenger_pct.toFixed(1)}%)`);
    console.log(`   🏘️  Catchment Area: ${(impressions.catchment_residents + impressions.catchment_tourists).toLocaleString()} (${impressions.catchment_pct.toFixed(1)}%)`);
    
    console.log(`\n📉 Daily Volumes:`);
    console.log(`   Vehicles: ${impressions.daily_vehicles.toLocaleString()}`);
    console.log(`   Pedestrians: ${impressions.daily_pedestrians.toLocaleString()}`);
    console.log(`   Passengers: ${impressions.daily_passengers.toLocaleString()}`);
    
    // Validation
    const validation = validateImpressions(impressions.total, impressions.daily_passengers);
    console.log(`\n✅ Validation:`);
    console.log(`   Ratio: ${validation.ratio.toFixed(1)}x passengers`);
    console.log(`   Status: ${validation.valid ? '✅ Realistic (10-1000x)' : '⚠️ ' + validation.warning}`);
    
    // Road details if available
    if (stop.osm_data) {
      console.log(`\n🛣️  Road Info:`);
      console.log(`   Name: ${stop.osm_data.road_name || 'Unknown'}`);
      console.log(`   Type: ${stop.osm_data.road_type || 'Unknown'}`);
      console.log(`   Lanes: ${stop.osm_data.lanes || 'Unknown'}`);
      console.log(`   Speed: ${stop.osm_data.speed_limit ? stop.osm_data.speed_limit + ' km/h' : 'Unknown'}`);
    }
    
    console.log('\n');
  }
  
  // Summary
  console.log('\n' + '='.repeat(80));
  console.log('✅ DEMO COMPLETE');
  console.log('='.repeat(80));
  console.log('\n💡 Key Insights:');
  console.log('   • Vehicular traffic is the dominant source (70-95%)');
  console.log('   • Passenger data provides validation baseline');
  console.log('   • OSM data improves accuracy significantly');
  console.log('   • Tourism data adds seasonal precision');
  console.log('   • Confidence scores indicate data quality');
  console.log('\n🎯 Next Steps:');
  console.log('   1. Add passenger data to bus_stop_refs table');
  console.log('   2. Enrich more stops with OSM data');
  console.log('   3. Consider TomTom traffic analysis for high-value stops');
  console.log('   4. Integrate into main application\n');
}

// Run demo
runDemo().catch(console.error);
