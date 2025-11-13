/**
 * Calibration Script - Measure 50 Representative Streets
 * 
 * Purpose: Build correlation model between popular times and traffic
 * Strategy: Stratified sampling across localities, traffic levels, and road types
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const GOOGLE_API_KEY = process.env.GOOGLE_MAPS_API_KEY!;

const supabase = createClient(supabaseUrl, supabaseKey);

interface CalibrationStreet {
  id: string;
  tm_ref: string;
  street_name: string;
  locality: string;
  lat: number;
  lng: number;
  annual_passengers: number;
  road_maxspeed: number;
  road_lanes: number;
  category: string;
}

/**
 * Select 50 representative streets using stratified sampling
 */
async function selectCalibrationStreets(): Promise<CalibrationStreet[]> {
  console.log('🎯 Selecting 50 representative streets for calibration...\n');
  
  const streets: CalibrationStreet[] = [];
  
  // Strategy: 10 streets from each category (based on locality and road type)
  const categories = [
    { 
      name: 'valletta_sliema', 
      count: 10, 
      filter: (query: any) => query.in('locality', ['Valletta', 'Sliema'])
    },
    { 
      name: 'st_julians_gzira', 
      count: 10, 
      filter: (query: any) => query.in('locality', ["St. Julian's", 'Gzira', 'Msida'])
    },
    { 
      name: 'birkirkara_mosta', 
      count: 10, 
      filter: (query: any) => query.in('locality', ['Birkirkara', 'Mosta'])
    },
    { 
      name: 'qormi_hamrun', 
      count: 10, 
      filter: (query: any) => query.in('locality', ['Qormi', 'Hamrun', 'Marsa'])
    },
    { 
      name: 'other_localities', 
      count: 10, 
      filter: (query: any) => query.not('locality', 'in', '(Valletta,Sliema,St. Julian\'s,Gzira,Msida,Birkirkara,Mosta,Qormi,Hamrun,Marsa)')
    }
  ];
  
  for (const category of categories) {
    console.log(`📍 Selecting ${category.count} ${category.name} streets...`);
    
    let query = supabase
      .from('bus_stop_refs')
      .select('id, tm_ref, street_name, locality, lat, lng, annual_passengers, road_maxspeed, road_lanes')
      .not('lat', 'is', null)
      .not('lng', 'is', null);
    
    // Apply category-specific filter
    query = category.filter(query);
    
    const { data, error} = await query
      .order('id', { ascending: true })
      .limit(category.count);
    
    if (error) {
      console.error(`   ❌ Error selecting ${category.name}:`, error);
      continue;
    }
    
    if (data && data.length > 0) {
      const categoryStreets = data.map(s => ({
        ...s,
        category: category.name
      }));
      streets.push(...categoryStreets);
      console.log(`   ✅ Selected ${data.length} streets`);
    }
  }
  
  console.log(`\n✅ Total streets selected: ${streets.length}\n`);
  return streets;
}

/**
 * Measure traffic on a single street
 */
async function measureStreet(street: CalibrationStreet): Promise<any> {
  console.log(`📍 Measuring ${street.street_name}, ${street.locality}...`);
  
  // For calibration, we need to measure a segment
  // Use the stop location as midpoint, create a 200m segment
  const segmentLength = 0.002; // ~200m in degrees
  
  const startLat = street.lat - segmentLength / 2;
  const startLng = street.lng - segmentLength / 2;
  const endLat = street.lat + segmentLength / 2;
  const endLng = street.lng + segmentLength / 2;
  
  try {
    const response = await fetch(
      'https://routes.googleapis.com/directions/v2:computeRoutes',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_API_KEY,
          'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters'
        },
        body: JSON.stringify({
          origin: {
            location: {
              latLng: { latitude: startLat, longitude: startLng }
            }
          },
          destination: {
            location: {
              latLng: { latitude: endLat, longitude: endLng }
            }
          },
          travelMode: 'DRIVE',
          routingPreference: 'TRAFFIC_AWARE',
          departureTime: new Date().toISOString()
        })
      }
    );

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`);
    }

    const data = await response.json();
    
    if (!data.routes || data.routes.length === 0) {
      throw new Error('No route found');
    }

    const route = data.routes[0];
    const durationSeconds = parseInt(route.duration.replace('s', ''));
    const distanceMeters = route.distanceMeters;
    const actualSpeedKmh = (distanceMeters / durationSeconds) * 3.6;
    
    // Calculate vehicles per hour (simplified)
    const vehiclesPerHour = Math.round(
      (distanceMeters / durationSeconds) * 3600 / 5 // Assume 5m per vehicle
    );
    
    console.log(`   ✅ Speed: ${actualSpeedKmh.toFixed(1)} km/h`);
    console.log(`   ✅ Vehicles/hour: ${vehiclesPerHour.toLocaleString()}`);
    
    return {
      street_id: street.id,
      tm_ref: street.tm_ref,
      street_name: street.street_name,
      locality: street.locality,
      category: street.category,
      annual_passengers: street.annual_passengers,
      measured_speed_kmh: actualSpeedKmh,
      speed_limit_kmh: street.road_maxspeed,
      vehicles_per_hour: vehiclesPerHour,
      distance_meters: distanceMeters,
      duration_seconds: durationSeconds,
      timestamp: new Date().toISOString()
    };
    
  } catch (error: any) {
    console.log(`   ❌ Error: ${error.message}`);
    return null;
  }
}

/**
 * Run calibration measurements
 */
async function runCalibration() {
  console.log('🚀 TRAFFIC CALIBRATION - 50 STREETS\n');
  console.log('='.repeat(80));
  console.log('\n');
  
  // Step 1: Select streets
  const streets = await selectCalibrationStreets();
  
  if (streets.length === 0) {
    console.error('❌ No streets selected for calibration');
    return;
  }
  
  // Step 2: Measure each street
  console.log('📊 Starting measurements...\n');
  
  const measurements = [];
  let successCount = 0;
  let errorCount = 0;
  
  for (let i = 0; i < streets.length; i++) {
    const street = streets[i];
    console.log(`\n[${i + 1}/${streets.length}] ${street.category.toUpperCase()}`);
    
    const measurement = await measureStreet(street);
    
    if (measurement) {
      measurements.push(measurement);
      successCount++;
    } else {
      errorCount++;
    }
    
    // Rate limiting: wait 2 seconds between requests
    if (i < streets.length - 1) {
      console.log('   ⏳ Waiting 2 seconds...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  // Step 3: Save results
  console.log('\n' + '='.repeat(80));
  console.log('📊 CALIBRATION COMPLETE\n');
  console.log(`Total streets: ${streets.length}`);
  console.log(`Successful: ${successCount}`);
  console.log(`Errors: ${errorCount}`);
  console.log(`Success rate: ${((successCount / streets.length) * 100).toFixed(1)}%`);
  
  // Save to file
  const fs = await import('fs');
  fs.writeFileSync(
    'calibration-results.json',
    JSON.stringify({
      timestamp: new Date().toISOString(),
      total_streets: streets.length,
      successful: successCount,
      errors: errorCount,
      measurements: measurements
    }, null, 2)
  );
  
  console.log('\n💾 Results saved to: calibration-results.json');
  
  // Calculate statistics
  if (measurements.length > 0) {
    const avgSpeed = measurements.reduce((sum, m) => sum + m.measured_speed_kmh, 0) / measurements.length;
    const avgVehicles = measurements.reduce((sum, m) => sum + m.vehicles_per_hour, 0) / measurements.length;
    
    console.log('\n📈 Statistics:');
    console.log(`   Average speed: ${avgSpeed.toFixed(1)} km/h`);
    console.log(`   Average vehicles/hour: ${avgVehicles.toLocaleString()}`);
    
    // By category
    console.log('\n📊 By Category:');
    const categories = [...new Set(measurements.map(m => m.category))];
    for (const category of categories) {
      const categoryMeasurements = measurements.filter(m => m.category === category);
      const catAvgVehicles = categoryMeasurements.reduce((sum, m) => sum + m.vehicles_per_hour, 0) / categoryMeasurements.length;
      console.log(`   ${category}: ${catAvgVehicles.toLocaleString()} vehicles/hour (${categoryMeasurements.length} streets)`);
    }
  }
  
  // Cost calculation
  const apiCalls = successCount;
  const costPerCall = 0.005; // $0.005 per Routes API call
  const totalCost = apiCalls * costPerCall;
  
  console.log('\n💰 Cost:');
  console.log(`   API calls: ${apiCalls}`);
  console.log(`   Cost per call: $${costPerCall}`);
  console.log(`   Total cost: $${totalCost.toFixed(2)}`);
  
  console.log('\n' + '='.repeat(80));
  console.log('✅ CALIBRATION COMPLETE!\n');
}

// Run calibration
runCalibration().catch(console.error);
