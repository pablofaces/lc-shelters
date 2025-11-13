/**
 * Import Transport Malta Data to Database
 * Combines route scraping data with time interpolation
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import { calculateEstimatedTimes, calculateDistance } from './time-interpolation';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface RouteData {
  routeNumber: string;
  destination: string;
  stops: Array<{
    name: string;
    stopId: string;
    sequence: number;
  }>;
}

interface Stop {
  stopId: string;
  name: string;
  lat: number;
  lng: number;
  stopType: 'major' | 'secondary';
  hasTimetable: boolean;
  sequence: number;
}

async function importTransportMaltaData() {
  console.log('🚀 Starting Transport Malta Data Import...\n');

  // 1. Load scraped route data
  console.log('📂 Loading scraped data...');
  const routeData: RouteData[] = JSON.parse(
    fs.readFileSync('transport-malta-routes.json', 'utf-8')
  );
  console.log(`✅ Loaded ${routeData.length} routes\n`);

  // 2. Build stop-to-routes mapping
  console.log('🗺️  Building stop-to-routes mapping...');
  const stopToRoutes = new Map<string, Set<string>>();

  for (const route of routeData) {
    for (const stop of route.stops) {
      if (!stopToRoutes.has(stop.stopId)) {
        stopToRoutes.set(stop.stopId, new Set());
      }
      stopToRoutes.get(stop.stopId)!.add(route.routeNumber);
    }
  }

  console.log(`✅ Processed ${stopToRoutes.size} unique stops\n`);

  // 3. Get all stops from database
  console.log('📊 Fetching stops from database...');
  const { data: dbStops, error: fetchError } = await supabase
    .from('bus_stop_refs')
    .select('id, tm_ref, street_name, locality, lat, lng, bus_routes');

  if (fetchError) {
    console.error('❌ Error fetching stops:', fetchError);
    return;
  }

  console.log(`✅ Found ${dbStops?.length || 0} stops in database\n`);

  // 4. Match database stops to Transport Malta stops
  console.log('🔗 Matching stops...\n');
  let matched = 0;
  let updated = 0;
  let errors = 0;

  for (const dbStop of dbStops || []) {
    // Try to find matching TM stop by proximity or name
    let matchedStopId: string | null = null;
    let matchedRoutes: string[] = [];

    // Search for nearby stops (within 50 meters)
    for (const [stopId, routes] of stopToRoutes.entries()) {
      // Find this stop in route data to get coordinates
      let stopCoords: { lat: number; lng: number } | null = null;

      for (const route of routeData) {
        const stop = route.stops.find((s) => s.stopId === stopId);
        if (stop) {
          // We don't have coords in the scraped data yet
          // For now, we'll match by name similarity
          const similarity = calculateNameSimilarity(
            dbStop.street_name?.toLowerCase() || '',
            stop.name.toLowerCase()
          );

          if (similarity > 0.7) {
            matchedStopId = stopId;
            matchedRoutes = Array.from(routes);
            break;
          }
        }
      }

      if (matchedStopId) break;
    }

    if (matchedStopId && matchedRoutes.length > 0) {
      matched++;

      // Update database with correct routes
      const { error: updateError } = await supabase
        .from('bus_stop_refs')
        .update({
          bus_routes: matchedRoutes,
          routes_last_updated: new Date().toISOString(),
        })
        .eq('id', dbStop.id);

      if (updateError) {
        console.error(`❌ Error updating ${dbStop.street_name}:`, updateError.message);
        errors++;
      } else {
        updated++;
        if (updated % 100 === 0) {
          console.log(`   Updated ${updated} stops...`);
        }
      }
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log('📊 IMPORT SUMMARY:');
  console.log('='.repeat(80));
  console.log(`Total stops in database: ${dbStops?.length || 0}`);
  console.log(`Matched to TM data: ${matched}`);
  console.log(`Successfully updated: ${updated}`);
  console.log(`Errors: ${errors}`);
  console.log(`Not matched: ${(dbStops?.length || 0) - matched}`);

  console.log('\n✅ Import complete!\n');
}

/**
 * Calculate name similarity (simple Levenshtein-based)
 */
function calculateNameSimilarity(str1: string, str2: string): number {
  // Simple similarity: check if one contains the other
  if (str1.includes(str2) || str2.includes(str1)) {
    return 0.9;
  }

  // Check word overlap
  const words1 = str1.split(/\s+/);
  const words2 = str2.split(/\s+/);
  const commonWords = words1.filter((w) => words2.includes(w));

  if (commonWords.length > 0) {
    return commonWords.length / Math.max(words1.length, words2.length);
  }

  return 0;
}

// Run import
importTransportMaltaData().catch(console.error);
