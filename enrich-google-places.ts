/**
 * Google Places Enrichment Script
 * Enriches all bus stops with Google Places data
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

const supabase = createClient(supabaseUrl, supabaseKey);

interface EnrichmentResult {
  success: boolean;
  site_id: string;
  place_id?: string;
  error?: string;
}

async function enrichStop(stopId: string, stopName: string, lat: number, lng: number): Promise<EnrichmentResult> {
  try {
    console.log(`  Enriching: ${stopName} (${stopId})`);

    const { data, error } = await supabase.functions.invoke('google-places-enrich', {
      body: {
        site_id: stopId,
        latitude: lat,
        longitude: lng,
        stop_name: stopName,
      },
    });

    if (error) {
      return {
        success: false,
        site_id: stopId,
        error: error.message,
      };
    }

    if (!data || !data.success) {
      return {
        success: false,
        site_id: stopId,
        error: data?.error || 'Unknown error',
      };
    }

    return {
      success: true,
      site_id: stopId,
      place_id: data.data?.place_id,
    };
  } catch (error) {
    return {
      success: false,
      site_id: stopId,
      error: (error as Error).message,
    };
  }
}

async function main() {
  console.log('🚀 Google Places Enrichment');
  console.log('═'.repeat(60));

  // Get unenriched stops
  const { data: stops, error } = await supabase
    .from('bus_stop_refs')
    .select('id, street_name, lat, lng')
    .is('google_place_id', null)
    .not('lat', 'is', null)
    .not('lng', 'is', null)
    .limit(100); // Start with 100 stops

  if (error) {
    console.error('❌ Error fetching stops:', error);
    return;
  }

  if (!stops || stops.length === 0) {
    console.log('✅ All stops already enriched!');
    return;
  }

  console.log(`\n📊 Found ${stops.length} unenriched stops`);
  console.log('⏱️  Starting enrichment (2 second delay between requests)...\n');

  let successful = 0;
  let failed = 0;
  const errors: string[] = [];

  for (let i = 0; i < stops.length; i++) {
    const stop = stops[i];
    const result = await enrichStop(stop.id, stop.street_name, stop.lat, stop.lng);

    if (result.success) {
      successful++;
      console.log(`  ✅ ${i + 1}/${stops.length} - Success: ${stop.street_name}`);
    } else {
      failed++;
      console.log(`  ❌ ${i + 1}/${stops.length} - Failed: ${stop.street_name}`);
      console.log(`     Error: ${result.error}`);
      errors.push(`${stop.street_name}: ${result.error}`);
    }

    // Rate limiting delay
    if (i < stops.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }

  console.log('\n' + '═'.repeat(60));
  console.log('📊 ENRICHMENT COMPLETE');
  console.log('═'.repeat(60));
  console.log(`✅ Successful: ${successful}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📈 Success Rate: ${Math.round((successful / stops.length) * 100)}%`);

  if (errors.length > 0 && errors.length <= 10) {
    console.log('\n❌ Errors:');
    errors.forEach(err => console.log(`   - ${err}`));
  }

  // Get final stats
  const { data: stats } = await supabase
    .from('bus_stop_refs')
    .select('google_place_id')
    .not('google_place_id', 'is', null);

  const totalEnriched = stats?.length || 0;
  console.log(`\n📊 Total enriched stops: ${totalEnriched}`);
}

main().catch(console.error);
