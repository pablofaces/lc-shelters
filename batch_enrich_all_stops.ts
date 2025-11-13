/**
 * Batch Enrich All Bus Stops with OSM Data
 * 
 * This script will:
 * 1. Fetch all bus stops that need enrichment
 * 2. Queue them for OSM enrichment
 * 3. Process in batches to avoid rate limits
 * 4. Track progress and errors
 */

import { createClient } from '@supabase/supabase-js';

// Initialize Supabase with service role key for admin operations
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseServiceKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY is required');
  console.error('Please set it in your .env file or environment');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

interface BusStop {
  id: string;
  street_name: string;
  locality: string;
  lat: number;
  lng: number;
}

/**
 * Get all bus stops that need enrichment
 */
async function getStopsNeedingEnrichment(): Promise<BusStop[]> {
  console.log('📊 Fetching bus stops that need enrichment...\n');
  
  // Get all stops with coordinates
  const { data: allStops, error: stopsError } = await supabase
    .from('bus_stop_refs')
    .select('id, street_name, locality, lat, lng')
    .not('lat', 'is', null)
    .not('lng', 'is', null);
  
  if (stopsError) {
    throw new Error(`Failed to fetch stops: ${stopsError.message}`);
  }
  
  console.log(`✅ Found ${allStops?.length || 0} stops with coordinates`);
  
  // Get stops that already have enrichment
  const { data: enrichedStops, error: enrichedError } = await supabase
    .from('osm_enrichment_data')
    .select('site_id');
  
  if (enrichedError) {
    throw new Error(`Failed to fetch enriched stops: ${enrichedError.message}`);
  }
  
  const enrichedIds = new Set(enrichedStops?.map(s => s.site_id) || []);
  console.log(`✅ Found ${enrichedIds.size} already enriched stops`);
  
  // Filter out already enriched stops
  const needsEnrichment = (allStops || []).filter(stop => !enrichedIds.has(stop.id));
  
  console.log(`\n🎯 ${needsEnrichment.length} stops need enrichment\n`);
  
  return needsEnrichment;
}

/**
 * Queue a stop for OSM enrichment
 */
async function queueStopForEnrichment(stop: BusStop): Promise<boolean> {
  try {
    // Check if already queued
    const { data: existing } = await supabase
      .from('osm_job_queue')
      .select('id')
      .eq('site_id', stop.id)
      .eq('status', 'pending')
      .maybeSingle();
    
    if (existing) {
      console.log(`   ⏭️  Already queued: ${stop.street_name}`);
      return true;
    }
    
    // Queue the job
    const { error } = await supabase
      .from('osm_job_queue')
      .insert({
        site_id: stop.id,
        location: {
          lat: stop.lat,
          lng: stop.lng,
          name: stop.street_name,
          locality: stop.locality
        },
        status: 'pending',
        priority: 5, // Normal priority
        created_at: new Date().toISOString()
      });
    
    if (error) {
      console.error(`   ❌ Failed to queue ${stop.street_name}: ${error.message}`);
      return false;
    }
    
    console.log(`   ✅ Queued: ${stop.street_name} (${stop.locality})`);
    return true;
    
  } catch (error) {
    console.error(`   ❌ Error queueing ${stop.street_name}:`, error);
    return false;
  }
}

/**
 * Process stops in batches
 */
async function batchEnrichStops(stops: BusStop[], batchSize: number = 50) {
  console.log(`📦 Processing ${stops.length} stops in batches of ${batchSize}\n`);
  
  let queued = 0;
  let failed = 0;
  let skipped = 0;
  
  for (let i = 0; i < stops.length; i += batchSize) {
    const batch = stops.slice(i, i + batchSize);
    const batchNum = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(stops.length / batchSize);
    
    console.log(`\n📦 Batch ${batchNum}/${totalBatches} (${batch.length} stops)`);
    console.log('─'.repeat(60));
    
    // Process batch
    const results = await Promise.all(
      batch.map(stop => queueStopForEnrichment(stop))
    );
    
    // Count results
    const batchQueued = results.filter(r => r === true).length;
    const batchFailed = results.filter(r => r === false).length;
    
    queued += batchQueued;
    failed += batchFailed;
    
    console.log(`\n   Batch Summary: ${batchQueued} queued, ${batchFailed} failed`);
    
    // Small delay between batches to avoid overwhelming the system
    if (i + batchSize < stops.length) {
      console.log('   ⏳ Waiting 2 seconds before next batch...');
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
  }
  
  return { queued, failed, skipped };
}

/**
 * Get enrichment queue status
 */
async function getQueueStatus() {
  const { data: jobs } = await supabase
    .from('osm_job_queue')
    .select('status');
  
  if (!jobs) return null;
  
  const statusCounts = jobs.reduce((acc, job) => {
    acc[job.status] = (acc[job.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  return statusCounts;
}

/**
 * Main execution
 */
async function main() {
  console.log('\n🚀 BATCH OSM ENRICHMENT SCRIPT');
  console.log('═'.repeat(60));
  console.log('This will queue all bus stops for OSM enrichment');
  console.log('═'.repeat(60));
  console.log('');
  
  try {
    // Get stops needing enrichment
    const stops = await getStopsNeedingEnrichment();
    
    if (stops.length === 0) {
      console.log('✅ All stops are already enriched or queued!');
      return;
    }
    
    // Confirm before proceeding
    console.log(`⚠️  About to queue ${stops.length} stops for enrichment`);
    console.log('   This will create jobs in the osm_job_queue table');
    console.log('   The OSM enrichment service will process them automatically\n');
    
    // Process in batches
    const { queued, failed } = await batchEnrichStops(stops, 50);
    
    // Final summary
    console.log('\n');
    console.log('═'.repeat(60));
    console.log('✅ ENRICHMENT QUEUING COMPLETE');
    console.log('═'.repeat(60));
    console.log(`\n📊 Summary:`);
    console.log(`   ✅ Successfully queued: ${queued}`);
    console.log(`   ❌ Failed to queue: ${failed}`);
    console.log(`   📝 Total processed: ${queued + failed}`);
    
    // Show queue status
    console.log('\n📋 Current Queue Status:');
    const status = await getQueueStatus();
    if (status) {
      Object.entries(status).forEach(([state, count]) => {
        console.log(`   ${state}: ${count}`);
      });
    }
    
    console.log('\n💡 Next Steps:');
    console.log('   1. The OSM enrichment service will process these jobs automatically');
    console.log('   2. Monitor progress in the osm_job_queue table');
    console.log('   3. Check osm_enrichment_data table for completed enrichments');
    console.log('   4. Impression calculations will automatically use the new data');
    console.log('\n✨ Done!\n');
    
  } catch (error) {
    console.error('\n❌ ERROR:', error);
    process.exit(1);
  }
}

// Run the script
main();
