/**
 * Import Scraped Transport Malta Data to Database
 * 
 * Process:
 * 1. Load scraped route and stop data
 * 2. Match stops to database by ID or coordinates
 * 3. Update routes for each stop
 * 4. Mark stop types (major/secondary)
 * 5. Generate statistics and report
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface StopRoutes {
  stopId: string;
  stopName: string;
  routes: string[];
  source: 'route_page' | 'search' | 'both';
}

interface ImportStats {
  totalStops: number;
  matched: number;
  updated: number;
  majorStops: number;
  secondaryStops: number;
  errors: number;
  notMatched: number;
}

async function importScrapedData() {
  console.log('🚀 Starting data import...\n');

  const stats: ImportStats = {
    totalStops: 0,
    matched: 0,
    updated: 0,
    majorStops: 0,
    secondaryStops: 0,
    errors: 0,
    notMatched: 0
  };

  // 1. Load scraped data
  console.log('📂 Loading scraped data...');
  const stopData: StopRoutes[] = JSON.parse(
    fs.readFileSync('transport-malta-stops-verified.json', 'utf-8')
  );
  stats.totalStops = stopData.length;
  console.log(`✅ Loaded ${stopData.length} stops\n`);

  // 2. Get all stops from database
  console.log('📊 Fetching database stops...');
  const { data: dbStops, error: fetchError } = await supabase
    .from('bus_stop_refs')
    .select('id, tm_number, tm_ref, street_name, locality, bus_routes');

  if (fetchError) {
    console.error('❌ Error fetching stops:', fetchError);
    return;
  }

  console.log(`✅ Found ${dbStops?.length || 0} stops in database\n`);

  // 3. Create TM number mapping (use actual Transport Malta ID)
  const tmNumberMap = new Map<string, any>();
  for (const dbStop of dbStops || []) {
    // Use tm_number (actual Transport Malta reference)
    if (dbStop.tm_number) {
      if (!tmNumberMap.has(dbStop.tm_number)) {
        tmNumberMap.set(dbStop.tm_number, []);
      }
      tmNumberMap.get(dbStop.tm_number)!.push(dbStop);
    }
  }

  // 4. Process each scraped stop
  console.log('🔄 Matching and updating stops...\n');

  for (let i = 0; i < stopData.length; i++) {
    const scrapedStop = stopData[i];
    
    if ((i + 1) % 100 === 0) {
      console.log(`   Progress: ${i + 1}/${stopData.length} stops processed...`);
    }

    // Try to find matching database stop
    const possibleMatches = tmNumberMap.get(scrapedStop.stopId) || [];
    
    let bestMatch = null;
    if (possibleMatches.length === 1) {
      bestMatch = possibleMatches[0];
    } else if (possibleMatches.length > 1) {
      // Multiple matches - try to match by name
      bestMatch = possibleMatches.find((dbStop: any) => 
        dbStop.street_name?.toLowerCase().includes(scrapedStop.stopName.toLowerCase()) ||
        scrapedStop.stopName.toLowerCase().includes(dbStop.street_name?.toLowerCase())
      ) || possibleMatches[0];
    }

    if (bestMatch) {
      stats.matched++;

      // Determine stop type
      const stopType = scrapedStop.source === 'route_page' ? 'major' : 'secondary';
      if (stopType === 'major') stats.majorStops++;
      else stats.secondaryStops++;

      // Update database
      const { error: updateError } = await supabase
        .from('bus_stop_refs')
        .update({
          bus_routes: scrapedStop.routes,
          stop_type: stopType,
          has_timetable: stopType === 'major',
          routes_last_updated: new Date().toISOString()
        })
        .eq('id', bestMatch.id);

      if (updateError) {
        console.error(`❌ Error updating ${scrapedStop.stopName}:`, updateError.message);
        stats.errors++;
      } else {
        stats.updated++;
      }
    } else {
      stats.notMatched++;
    }
  }

  // 5. Display results
  console.log('\n' + '='.repeat(80));
  console.log('📊 IMPORT COMPLETE!');
  console.log('='.repeat(80));
  console.log(`Total scraped stops: ${stats.totalStops}`);
  console.log(`Matched to database: ${stats.matched} (${((stats.matched / stats.totalStops) * 100).toFixed(1)}%)`);
  console.log(`Successfully updated: ${stats.updated}`);
  console.log(`Major stops: ${stats.majorStops}`);
  console.log(`Secondary stops: ${stats.secondaryStops}`);
  console.log(`Not matched: ${stats.notMatched}`);
  console.log(`Errors: ${stats.errors}`);
  console.log('='.repeat(80));

  // 6. Save import report
  const report = {
    timestamp: new Date().toISOString(),
    stats,
    notMatched: stopData.filter((_, i) => {
      const possibleMatches = tmNumberMap.get(stopData[i].stopId) || [];
      return possibleMatches.length === 0;
    }).map(s => ({ stopId: s.stopId, name: s.stopName }))
  };

  fs.writeFileSync(
    'import-report.json',
    JSON.stringify(report, null, 2)
  );
  console.log('\n💾 Import report saved to: import-report.json\n');
}

// Run import
importScrapedData().catch(console.error);
