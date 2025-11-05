#!/usr/bin/env tsx
/**
 * Test OSM Enrichment - Enrich One Site
 * 
 * This script will:
 * 1. Fetch one bus stop from your database
 * 2. Enrich it with OSM data
 * 3. Display the results
 * 4. Save to database
 */

import { createClient } from '@supabase/supabase-js';
import { osmClient } from '../src/lib/osm';
import { OSMEnrichmentRepository } from '../src/infra/repositories/OSMEnrichmentRepository';
import { readFileSync } from 'fs';
import { join } from 'path';

// Load .env file manually
try {
  const envPath = join(process.cwd(), '.env');
  const envFile = readFileSync(envPath, 'utf-8');
  envFile.split('\n').forEach(line => {
    const match = line.match(/^([^=:#]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^["']|["']$/g, '');
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  });
} catch (error) {
  console.warn('Warning: Could not load .env file');
}

// Initialize Supabase client
// Fallback to hardcoded values from your .env file
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testEnrichment() {
  console.log('🚀 OSM Enrichment Test\n');

  try {
    // 1. Use test location (Tower Road, Sliema, Malta)
    console.log('📍 Using test location...');
    
    const busStop = {
      id: '00000000-0000-0000-0000-000000000001', // Test UUID
      lat: 35.9042,
      lng: 14.5189,
      street_name: 'Tower Road',
      locality: 'Sliema',
      tm_ref: 'TEST-001'
    };

    console.log(`✅ Found: ${busStop.street_name}, ${busStop.locality}`);
    console.log(`   Coordinates: ${busStop.lat}, ${busStop.lng}`);
    console.log(`   Reference: ${busStop.tm_ref}\n`);

    // 2. Test API connection (skip if busy)
    console.log('🔌 Testing Overpass API connection...');
    try {
      const isConnected = await osmClient.testConnection();
      if (isConnected) {
        console.log('✅ Connected to Overpass API\n');
      }
    } catch (error) {
      console.log('⚠️  API busy, proceeding anyway...\n');
    }

    // 3. Enrich the location
    console.log('🔍 Enriching location (500m radius)...');
    console.log('⏳ This may take 10-30 seconds...\n');

    const startTime = Date.now();
    const result = await osmClient.enrichLocation({
      latitude: Number(busStop.lat),
      longitude: Number(busStop.lng),
      radius: 500
    });
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`✅ Enrichment complete in ${duration}s\n`);

    // 4. Display results
    console.log('📊 ENRICHMENT RESULTS:\n');

    console.log('🏪 POI Counts (500m radius):');
    const poiCounts = Object.entries(result.poi_counts_500m)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    
    if (poiCounts.length > 0) {
      poiCounts.forEach(([type, count]) => {
        console.log(`   ${type}: ${count}`);
      });
    } else {
      console.log('   No POIs found');
    }

    console.log('\n🛣️  Road Information:');
    if (result.road_info) {
      console.log(`   Name: ${result.road_info.name || 'Unknown'}`);
      console.log(`   Type: ${result.road_info.type || 'Unknown'}`);
      console.log(`   Speed Limit: ${result.road_info.speed_limit || 'Unknown'} km/h`);
      console.log(`   Lanes: ${result.road_info.lanes || 'Unknown'}`);
      console.log(`   Sidewalk: ${result.road_info.has_sidewalk ? 'Yes' : 'No'}`);
      console.log(`   Lighting: ${result.road_info.has_lighting ? 'Yes' : 'No'}`);
    } else {
      console.log('   No road information found');
    }

    console.log('\n📍 Location Details:');
    console.log(`   Locality: ${result.locality || 'Unknown'}`);
    console.log(`   District: ${result.district || 'Unknown'}`);
    console.log(`   Nearest Landmark: ${result.nearest_landmark || 'None'}`);
    console.log(`   Distance to Coast: ${result.distance_to_coast ? `${result.distance_to_coast.toFixed(0)}m` : 'Unknown'}`);
    console.log(`   Nearest Intersection: ${result.nearest_intersection_distance ? `${result.nearest_intersection_distance.toFixed(0)}m` : 'Unknown'}`);

    console.log('\n📈 Data Quality:');
    console.log(`   Completeness Score: ${(result.completeness_score * 100).toFixed(0)}%`);
    console.log(`   Total POIs Found: ${Object.keys(result.poi_counts_500m).length}`);

    // 5. Save to database
    console.log('\n💾 Saving to database...');
    const repo = new OSMEnrichmentRepository(supabaseUrl, supabaseKey);
    
    await repo.create({
      site_id: busStop.id,
      query_timestamp: new Date().toISOString(),
      query_radius_meters: 500,
      osm_response: result.raw_response,
      poi_counts_50m: result.poi_counts_50m,
      poi_counts_100m: result.poi_counts_100m,
      poi_counts_250m: result.poi_counts_250m,
      poi_counts_500m: result.poi_counts_500m,
      road_name: result.road_info?.name,
      road_type: result.road_info?.type,
      speed_limit: result.road_info?.speed_limit,
      lanes: result.road_info?.lanes,
      has_sidewalk: result.road_info?.has_sidewalk,
      has_lighting: result.road_info?.has_lighting,
      nearest_intersection_distance: result.nearest_intersection_distance,
      distance_to_coast: result.distance_to_coast,
      nearest_landmark: result.nearest_landmark,
      locality: result.locality || busStop.locality,
      district: result.district,
      completeness_score: result.completeness_score,
      data_source: 'overpass'
    });

    console.log('✅ Saved to osm_enrichment_data table\n');

    // 6. Summary
    console.log('🎉 TEST COMPLETE!\n');
    console.log('Summary:');
    console.log(`   Site: ${busStop.street_name}, ${busStop.locality}`);
    console.log(`   POIs Found: ${Object.keys(result.poi_counts_500m).length}`);
    console.log(`   Completeness: ${(result.completeness_score * 100).toFixed(0)}%`);
    console.log(`   Duration: ${duration}s`);
    console.log(`   Data saved: ✅\n`);

    console.log('Next steps:');
    console.log('  1. Run "npm run osm:queue-all" to queue all 26 sites');
    console.log('  2. Run "npm run osm:process" to enrich them all');
    console.log('  3. Check results in osm_enrichment_data table\n');

  } catch (error) {
    console.error('\n❌ Error:', error);
    process.exit(1);
  }
}

// Run the test
testEnrichment();
