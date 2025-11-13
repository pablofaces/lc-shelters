/**
 * Find stops that are in database but not in scraped data
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function findMissingStops() {
  console.log('🔍 Finding missing stops...\n');
  
  // Load scraped data
  const scrapedData = JSON.parse(
    fs.readFileSync('transport-malta-stops-verified.json', 'utf-8')
  );
  
  const scrapedStopIds = new Set(scrapedData.map((s: any) => s.stopId));
  console.log(`Scraped stops: ${scrapedStopIds.size}`);
  
  // Get all stops from database
  const { data: dbStops, error } = await supabase
    .from('bus_stop_refs')
    .select('tm_ref, street_name, locality')
    .not('tm_ref', 'is', null)
    .order('tm_ref');
  
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  console.log(`Database stops: ${dbStops?.length}\n`);
  
  // Find missing stops
  const missingStops = dbStops?.filter(stop => {
    // Extract number from tm_ref (e.g., "SLM 28" -> "28")
    const match = stop.tm_ref?.match(/\d+/);
    const stopId = match ? match[0] : null;
    return stopId && !scrapedStopIds.has(stopId);
  }) || [];
  
  console.log(`Missing stops: ${missingStops.length}\n`);
  
  if (missingStops.length > 0) {
    console.log('Missing stops by locality:');
    const byLocality = missingStops.reduce((acc: any, stop) => {
      acc[stop.locality] = (acc[stop.locality] || 0) + 1;
      return acc;
    }, {});
    
    Object.entries(byLocality)
      .sort((a: any, b: any) => b[1] - a[1])
      .forEach(([locality, count]) => {
        console.log(`  ${locality}: ${count}`);
      });
    
    // Sample of missing stops
    console.log('\nSample missing stops:');
    missingStops.slice(0, 20).forEach(stop => {
      console.log(`  ${stop.tm_ref} - ${stop.street_name}, ${stop.locality}`);
    });
    
    // Save full list
    fs.writeFileSync(
      'missing-stops.json',
      JSON.stringify(missingStops, null, 2)
    );
    console.log(`\n💾 Full list saved to: missing-stops.json`);
  }
}

findMissingStops().catch(console.error);
