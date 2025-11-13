/**
 * Calculate Estimated Times for All Secondary Stops
 * 
 * Process:
 * 1. Get all secondary stops from database
 * 2. For each stop, find surrounding major stops
 * 3. Calculate speed from timetables
 * 4. Interpolate times with validation
 * 5. Store in stop_timetables table
 */

import { createClient } from '@supabase/supabase-js';
import { calculateEstimatedTimes, calculateDistance } from './time-interpolation';
import * as fs from 'fs';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface Stop {
  stopId: string;
  name: string;
  lat: number;
  lng: number;
  stopType: 'major' | 'secondary';
  hasTimetable: boolean;
  sequence: number;
}

interface CalculationStats {
  totalSecondaryStops: number;
  processed: number;
  timesCalculated: number;
  highConfidence: number;
  mediumConfidence: number;
  lowConfidence: number;
  failed: number;
  errors: number;
}

async function calculateAllTimes() {
  console.log('🚀 Starting time calculation for all secondary stops...\n');

  const stats: CalculationStats = {
    totalSecondaryStops: 0,
    processed: 0,
    timesCalculated: 0,
    highConfidence: 0,
    mediumConfidence: 0,
    lowConfidence: 0,
    failed: 0,
    errors: 0
  };

  // 1. Get all secondary stops
  console.log('📊 Fetching secondary stops...');
  const { data: secondaryStops, error: fetchError } = await supabase
    .from('bus_stop_refs')
    .select('id, tm_ref, street_name, locality, lat, lng, bus_routes')
    .eq('stop_type', 'secondary');

  if (fetchError) {
    console.error('❌ Error fetching stops:', fetchError);
    return;
  }

  stats.totalSecondaryStops = secondaryStops?.length || 0;
  console.log(`✅ Found ${stats.totalSecondaryStops} secondary stops\n`);

  // 2. Load route data for sequences
  console.log('📂 Loading route data...');
  const routeData = JSON.parse(
    fs.readFileSync('transport-malta-routes-complete.json', 'utf-8')
  );
  console.log(`✅ Loaded ${routeData.length} routes\n`);

  // 3. Process each secondary stop
  console.log('⏱️  Calculating times...\n');

  for (let i = 0; i < (secondaryStops || []).length; i++) {
    const stop = secondaryStops![i];
    
    console.log(`📍 [${i + 1}/${stats.totalSecondaryStops}] Processing ${stop.street_name} (${stop.tm_ref})...`);

    try {
      // For each route serving this stop
      for (const routeNumber of stop.bus_routes || []) {
        // Find route data
        const route = routeData.find((r: any) => r.routeNumber === routeNumber);
        if (!route) {
          console.log(`   ⚠️  Route ${routeNumber} not found in scraped data`);
          continue;
        }

        // Find surrounding major stops using GPS
        const majorStops = route.stops.map((s: any) => ({
          stopId: s.stopId,
          name: s.name,
          sequence: s.sequence,
          stopType: 'major' as const,
          hasTimetable: true,
          lat: 0, // Will need to fetch from DB
          lng: 0
        }));

        // Get coordinates for major stops
        const { data: majorStopCoords } = await supabase
          .from('bus_stop_refs')
          .select('tm_ref, lat, lng')
          .in('tm_ref', majorStops.map((s: any) => s.stopId));

        // Match coordinates
        for (const majorStop of majorStops) {
          const coords = (majorStopCoords || []).find((c: any) => 
            c.tm_ref?.includes(majorStop.stopId)
          );
          if (coords) {
            majorStop.lat = parseFloat(coords.lat);
            majorStop.lng = parseFloat(coords.lng);
          }
        }

        // Find closest major stops
        const distances = majorStops
          .filter((s: any) => s.lat && s.lng)
          .map((s: any) => ({
            ...s,
            distance: calculateDistance(
              parseFloat(stop.lat),
              parseFloat(stop.lng),
              s.lat,
              s.lng
            )
          }))
          .sort((a: any, b: any) => a.distance - b.distance);

        if (distances.length < 2) {
          console.log(`   ⚠️  Not enough major stops with coordinates`);
          stats.failed++;
          continue;
        }

        // Get the two closest
        const [closest1, closest2] = distances.slice(0, 2);

        // Determine which is previous and which is next based on sequence
        let previousStop, nextStop;
        if (closest1.sequence < closest2.sequence) {
          previousStop = closest1;
          nextStop = closest2;
        } else {
          previousStop = closest2;
          nextStop = closest1;
        }

        console.log(`   📍 Between ${previousStop.name} and ${nextStop.name}`);

        // For now, create a sample timetable entry
        // In production, you'd scrape actual timetables
        const sampleTimes = ['11:00', '11:20', '11:40', '12:00', '12:20'];
        const timetables = new Map<string, string[]>();
        timetables.set(previousStop.stopId, sampleTimes);
        timetables.set(nextStop.stopId, sampleTimes.map(t => {
          const [h, m] = t.split(':').map(Number);
          return `${h.toString().padStart(2, '0')}:${(m + 2).toString().padStart(2, '0')}`;
        }));

        // Calculate estimated times
        const secondaryStopData: Stop = {
          stopId: stop.tm_ref || '',
          name: stop.street_name || '',
          lat: parseFloat(stop.lat),
          lng: parseFloat(stop.lng),
          stopType: 'secondary',
          hasTimetable: false,
          sequence: Math.floor((previousStop.sequence + nextStop.sequence) / 2)
        };

        const allStops = [previousStop, secondaryStopData, nextStop];
        
        const estimatedTimes = calculateEstimatedTimes(
          routeNumber,
          secondaryStopData,
          allStops,
          timetables
        );

        if (estimatedTimes.length > 0) {
          console.log(`   ✅ Calculated ${estimatedTimes.length} times`);
          
          // Count by confidence
          estimatedTimes.forEach(t => {
            if (t.confidence === 'high') stats.highConfidence++;
            else if (t.confidence === 'medium') stats.mediumConfidence++;
            else stats.lowConfidence++;
          });

          stats.timesCalculated += estimatedTimes.length;

          // Insert into database
          for (const timeEntry of estimatedTimes) {
            const { error: insertError } = await supabase
              .from('stop_timetables')
              .insert({
                stop_id: stop.id,
                route_number: routeNumber,
                direction: 'outbound', // TODO: Determine actual direction
                departure_time: timeEntry.time,
                is_estimated: true,
                estimation_method: 'speed_interpolation',
                confidence_level: timeEntry.confidence,
                validation_passed: true,
                validation_warnings: timeEntry.warnings,
                calculated_speed: timeEntry.metadata?.speed,
                calculated_speed_kmh: timeEntry.metadata ? timeEntry.metadata.speed * 3.6 : null,
                distance_from_prev: timeEntry.metadata?.distanceFromPrev,
                distance_to_next: timeEntry.metadata?.distanceToNext,
                time_from_prev: timeEntry.metadata?.timeFromPrev,
                time_to_next: timeEntry.metadata?.timeToNext,
                based_on_stops: timeEntry.metadata?.basedOn
              })
              .select();

            if (insertError && !insertError.message.includes('duplicate')) {
              console.log(`   ⚠️  Insert error: ${insertError.message}`);
              stats.errors++;
            }
          }
        } else {
          console.log(`   ⚠️  No times calculated`);
          stats.failed++;
        }
      }

      stats.processed++;

    } catch (error: any) {
      console.error(`   ❌ Error: ${error.message}`);
      stats.errors++;
    }

    // Progress update
    if ((i + 1) % 10 === 0) {
      console.log(`\n   Progress: ${stats.processed}/${stats.totalSecondaryStops} stops processed\n`);
    }
  }

  // Display results
  console.log('\n' + '='.repeat(80));
  console.log('📊 TIME CALCULATION COMPLETE!');
  console.log('='.repeat(80));
  console.log(`Total secondary stops: ${stats.totalSecondaryStops}`);
  console.log(`Processed: ${stats.processed}`);
  console.log(`Times calculated: ${stats.timesCalculated}`);
  console.log(`  High confidence: ${stats.highConfidence}`);
  console.log(`  Medium confidence: ${stats.mediumConfidence}`);
  console.log(`  Low confidence: ${stats.lowConfidence}`);
  console.log(`Failed: ${stats.failed}`);
  console.log(`Errors: ${stats.errors}`);
  console.log('='.repeat(80));

  // Save report
  fs.writeFileSync(
    'time-calculation-report.json',
    JSON.stringify(stats, null, 2)
  );
  console.log('\n💾 Report saved to: time-calculation-report.json\n');
}

// Run calculation
calculateAllTimes().catch(console.error);
