/**
 * Simple OSM Enrichment Test
 * 
 * Tests the complete pipeline with one bus stop
 */

import { createClient } from '@supabase/supabase-js';
import { OSMEnrichmentClient } from '../src/lib/osm/enrichment-client';
import { OSMScoringEngine } from '../src/lib/osm/scoring-engine';
import { OSMClassificationEngine } from '../src/lib/osm/classification';

// Supabase configuration
const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  db: {
    schema: 'public',
  },
});

async function main() {
  console.log('🚀 OSM Enrichment Test\n');

  try {
    // 1. Fetch a bus stop
    console.log('📍 Fetching bus stop...');
    
    // First, check if table exists and has data
    const { count, error: countError } = await supabase
      .from('bus_stop_refs')
      .select('*', { count: 'exact', head: true });
    
    console.log(`   Found ${count || 0} bus stops in database`);
    
    if (countError) {
      throw new Error(`Database error: ${countError.message}`);
    }
    
    if (!count || count === 0) {
      throw new Error('No bus stops found in database. Please check if bus_stop_refs table has data.');
    }
    
    const { data: busStops, error } = await supabase
      .from('bus_stop_refs')
      .select('*')
      .limit(1);

    if (error || !busStops || busStops.length === 0) {
      throw new Error(`Failed to fetch: ${error?.message || 'No bus stops returned'}`);
    }

    const busStop = busStops[0];

    console.log(`✅ ${busStop.street_name}, ${busStop.locality}`);
    console.log(`   (${busStop.lat}, ${busStop.lng})\n`);

    // 2. Enrich with OSM
    console.log('🌍 Enriching with OSM...');
    const osmClient = new OSMEnrichmentClient();
    const result = await osmClient.enrichLocation({
      latitude: busStop.lat,
      longitude: busStop.lng,
      radius: 500,
    });

    console.log(`✅ OSM data retrieved`);
    console.log(`   POIs 100m: ${Object.keys(result.poi_counts_100m).length} types`);
    console.log(`   POIs 250m: ${Object.keys(result.poi_counts_250m).length} types\n`);

    // 3. Calculate scores
    console.log('📊 Calculating scores...');
    
    // Convert EnrichmentResult to OSMEnrichmentData format for scoring
    const enrichmentData = {
      id: busStop.id,
      site_id: busStop.id,
      osm_response: result.raw_response,
      poi_counts_100m: result.poi_counts_100m,
      poi_counts_250m: result.poi_counts_250m,
      poi_counts_500m: result.poi_counts_500m,
      nearest_landmark: result.nearest_landmark,
      nearest_intersection_distance: result.nearest_intersection_distance,
      completeness_score: result.completeness_score,
      locality: result.locality,
      district: result.district,
      query_timestamp: result.timestamp,
      query_radius_meters: result.query.radius,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as any; // Type assertion to avoid strict type checking for test

    const scoringEngine = new OSMScoringEngine();
    const scores = scoringEngine.calculateScores(enrichmentData);

    console.log(`✅ Scores:`);
    console.log(`   Walkability: ${scores.walkability}/100`);
    console.log(`   Commercial: ${scores.commercial_intensity}/100`);
    console.log(`   Tourism: ${scores.tourism}/100`);
    console.log(`   Transit: ${scores.transit_connectivity}/100`);
    console.log(`   Visibility: ${scores.visibility}/100`);
    console.log(`   Overall: ${scores.overall}/100\n`);

    // 4. Classify
    console.log('🏷️  Classifying...');
    const classificationEngine = new OSMClassificationEngine();
    const classification = classificationEngine.classify(enrichmentData, scores);

    console.log(`✅ Classification:`);
    console.log(`   Zone: ${classification.zone_type}`);
    console.log(`   Audience: ${classification.audience_profile}`);
    console.log(`   Tier: ${classification.premium_tier}/10`);
    console.log(`   Confidence: ${(classification.confidence * 100).toFixed(1)}%\n`);

    // 5. Calculate CPM
    const baseCPM = 3.50;
    const premiumMultiplier = 1.0 + (classification.premium_tier - 1) * 0.22;
    const scoreAdjustment = (scores.overall - 50) / 250;
    const recommendedCPM = baseCPM * premiumMultiplier * (1 + scoreAdjustment);

    console.log('💰 CPM Recommendation:');
    console.log(`   Base: €${baseCPM.toFixed(2)}`);
    console.log(`   Multiplier: ${premiumMultiplier.toFixed(2)}x`);
    console.log(`   Recommended: €${recommendedCPM.toFixed(2)}\n`);

    console.log('🎉 SUCCESS!\n');
    console.log('📊 Summary:');
    console.log(`   Site: ${busStop.street_name}, ${busStop.locality}`);
    console.log(`   Score: ${scores.overall}/100`);
    console.log(`   Zone: ${classification.zone_type}`);
    console.log(`   Tier: ${classification.premium_tier}/10`);
    console.log(`   CPM: €${recommendedCPM.toFixed(2)}`);
    console.log(`   Tags: ${classification.targeting_tags.slice(0, 5).join(', ')}`);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

main();
