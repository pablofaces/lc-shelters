/**
 * Test OSM Enrichment System
 * 
 * This script tests the complete OSM enrichment pipeline:
 * 1. Fetch a bus stop from the database
 * 2. Enrich it with OSM data
 * 3. Calculate intelligence scores
 * 4. Display results
 */

import { createClient } from '@supabase/supabase-js';
import { OSMEnrichmentClient } from '../src/lib/osm/enrichment-client';
import { OSMScoringEngine } from '../src/lib/osm/scoring-engine';
import { OSMClassificationEngine } from '../src/lib/osm/classification';
import { LocationIntelligenceService } from '../src/services/LocationIntelligenceService';

// Supabase configuration
const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testEnrichment() {
  console.log('🚀 Testing OSM Enrichment System\n');

  try {
    // Step 1: Fetch a bus stop
    console.log('📍 Step 1: Fetching bus stop from database...');
    const { data: busStops, error: fetchError } = await supabase
      .from('bus_stop_refs')
      .select('*')
      .limit(1)
      .single();

    if (fetchError || !busStops) {
      throw new Error(`Failed to fetch bus stop: ${fetchError?.message}`);
    }

    console.log(`✅ Found: ${busStops.street_name}, ${busStops.locality}`);
    console.log(`   Coordinates: ${busStops.lat}, ${busStops.lng}\n`);

    // Step 2: Enrich with OSM data
    console.log('🌍 Step 2: Enriching with OpenStreetMap data...');
    const osmClient = new OSMEnrichmentClient();
    const enrichmentData = await osmClient.enrichLocation({
      siteId: busStops.id,
      latitude: busStops.lat,
      longitude: busStops.lng,
      siteName: `${busStops.street_name}, ${busStops.locality}`,
    });

    console.log(`✅ OSM data retrieved!`);
    console.log(`   POIs within 100m: ${Object.keys(enrichmentData.poi_counts_100m || {}).length} types`);
    console.log(`   POIs within 250m: ${Object.keys(enrichmentData.poi_counts_250m || {}).length} types`);
    console.log(`   Nearest landmark: ${enrichmentData.nearest_landmark || 'None'}\n`);

    // Step 3: Calculate scores
    console.log('📊 Step 3: Calculating intelligence scores...');
    const scoringEngine = new OSMScoringEngine();
    const scores = scoringEngine.calculateScores(enrichmentData);

    console.log(`✅ Scores calculated:`);
    console.log(`   Walkability: ${scores.walkability}/100`);
    console.log(`   Commercial Intensity: ${scores.commercial_intensity}/100`);
    console.log(`   Tourism Score: ${scores.tourism}/100`);
    console.log(`   Transit Connectivity: ${scores.transit_connectivity}/100`);
    console.log(`   Visibility: ${scores.visibility}/100`);
    console.log(`   Overall: ${scores.overall}/100\n`);

    // Step 4: Classify location
    console.log('🏷️  Step 4: Classifying location...');
    const classificationEngine = new OSMClassificationEngine();
    const classification = classificationEngine.classify(enrichmentData, scores);

    console.log(`✅ Classification:`);
    console.log(`   Zone Type: ${classification.zone_type}`);
    console.log(`   Audience: ${classification.audience_profile}`);
    console.log(`   Premium Tier: ${classification.premium_tier}/10`);
    console.log(`   Confidence: ${(classification.confidence * 100).toFixed(1)}%`);
    console.log(`   Tags: ${classification.targeting_tags.join(', ')}\n`);

    // Step 5: Calculate CPM
    console.log('💰 Step 5: Calculating CPM recommendation...');
    const intelligenceService = new LocationIntelligenceService();
    const cpmRec = (intelligenceService as any).calculateCPMRecommendation(scores, classification.premium_tier);

    console.log(`✅ CPM Recommendation:`);
    console.log(`   Base CPM: €${cpmRec.base_cpm}`);
    console.log(`   Premium Multiplier: ${cpmRec.premium_multiplier}x`);
    console.log(`   Recommended CPM: €${cpmRec.recommended_cpm}`);
    console.log(`   Range: €${cpmRec.min_cpm} - €${cpmRec.max_cpm}\n`);

    // Step 6: Save to database (optional)
    console.log('💾 Step 6: Saving to database...');
    
    // Save enrichment data
    const { error: enrichError } = await supabase
      .from('osm_enrichment_data')
      .insert({
        site_id: busStops.id,
        osm_response: enrichmentData.osm_response,
        poi_counts_100m: enrichmentData.poi_counts_100m,
        poi_counts_250m: enrichmentData.poi_counts_250m,
        poi_counts_500m: enrichmentData.poi_counts_500m,
        nearest_landmark: enrichmentData.nearest_landmark,
        nearest_intersection_distance: enrichmentData.nearest_intersection_distance,
        completeness_score: enrichmentData.completeness_score,
      });

    if (enrichError) {
      console.log(`⚠️  Warning: Could not save enrichment data: ${enrichError.message}`);
    } else {
      console.log(`✅ Enrichment data saved!`);
    }

    // Save intelligence data
    const { error: intelligenceError } = await supabase
      .from('site_location_intelligence')
      .insert({
        site_id: busStops.id,
        walkability_score: scores.walkability,
        commercial_intensity: scores.commercial_intensity,
        tourism_score: scores.tourism,
        transit_connectivity: scores.transit_connectivity,
        visibility_score: scores.visibility,
        zone_type: classification.zone_type,
        audience_primary: classification.audience_profile,
        audience_primary_confidence: classification.confidence,
        premium_tier: classification.premium_tier,
        targeting_tags: classification.targeting_tags,
        base_rate_multiplier: cpmRec.premium_multiplier,
        suggested_cpm: cpmRec.recommended_cpm,
        intelligence_version: 1,
        calculated_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 180 days
      });

    if (intelligenceError) {
      console.log(`⚠️  Warning: Could not save intelligence data: ${intelligenceError.message}`);
    } else {
      console.log(`✅ Intelligence data saved!\n`);
    }

    console.log('🎉 SUCCESS! OSM Enrichment system is working!\n');
    console.log('📊 Summary:');
    console.log(`   Site: ${busStops.street_name}, ${busStops.locality}`);
    console.log(`   Overall Score: ${scores.overall}/100`);
    console.log(`   Zone: ${classification.zone_type}`);
    console.log(`   Tier: ${classification.premium_tier}/10`);
    console.log(`   CPM: €${cpmRec.recommended_cpm}`);

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

// Run the test
testEnrichment();
