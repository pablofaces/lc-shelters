/**
 * Calculate Event Impacts on Bus Stops
 * Finds all bus stops within radius of each event and calculates impact scores
 */

import { config } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// Load environment variables
config();

const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

interface EventImpactResult {
  event_id: string;
  event_name: string;
  bus_stops_affected: number;
  total_impression_boost: number;
}

async function calculateEventImpacts() {
  console.log('🎯 CALCULATING EVENT IMPACTS ON BUS STOPS\n');
  console.log('='.repeat(60));
  console.log('\n');
  
  try {
    // Get all events with coordinates
    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('id, name, lat, lng, locality, impact_radius_meters, impact_multiplier, expected_attendance, category')
      .not('lat', 'is', null)
      .not('lng', 'is', null)
      .eq('status', 'pending');
    
    if (eventsError) throw eventsError;
    
    if (!events || events.length === 0) {
      console.log('⚠️  No events with coordinates found.');
      return;
    }
    
    console.log(`📊 Found ${events.length} events with coordinates\n`);
    
    const results: EventImpactResult[] = [];
    
    for (const event of events) {
      console.log(`\n📍 Processing: ${event.name}`);
      console.log(`   Location: ${event.locality} (${event.lat}, ${event.lng})`);
      console.log(`   Radius: ${event.impact_radius_meters}m`);
      console.log(`   Multiplier: ${event.impact_multiplier}x`);
      
      // Find bus stops within radius using PostGIS
      const { data: affectedStops, error: stopsError } = await supabase
        .rpc('find_stops_near_event', {
          event_lat: event.lat,
          event_lng: event.lng,
          radius_meters: event.impact_radius_meters
        });
      
      if (stopsError) {
        console.error(`   ❌ Error finding stops: ${stopsError.message}`);
        continue;
      }
      
      if (!affectedStops || affectedStops.length === 0) {
        console.log(`   ⚠️  No bus stops within ${event.impact_radius_meters}m`);
        continue;
      }
      
      console.log(`   ✅ Found ${affectedStops.length} bus stops within radius`);
      
      let totalBoost = 0;
      const impactsToInsert = [];
      
      for (const stop of affectedStops) {
        // Calculate distance decay (closer = higher impact)
        const distanceRatio = stop.distance_meters / event.impact_radius_meters;
        const distanceDecay = 1 - distanceRatio; // 1.0 at event, 0.0 at radius edge
        
        // Calculate attendance factor (more people = higher impact)
        const attendanceFactor = Math.min((event.expected_attendance || 500) / 1000, 2.0);
        
        // Final impact score
        const impactScore = event.impact_multiplier * distanceDecay * attendanceFactor;
        
        // Convert to percentage boost (e.g., 1.5 = 50% boost)
        const impressionBoost = Math.round((impactScore - 1) * 100);
        
        totalBoost += Math.max(impressionBoost, 0);
        
        impactsToInsert.push({
          event_id: event.id,
          stop_id: stop.id,
          distance_meters: stop.distance_meters,
          impact_score: impactScore,
          impression_boost_pct: Math.max(impressionBoost, 0),
          distance_decay_factor: distanceDecay,
          attendance_factor: attendanceFactor,
          category_multiplier: event.impact_multiplier,
          calculation_method: 'distance_decay',
          is_active: true
        });
      }
      
      // Insert impacts into database
      if (impactsToInsert.length > 0) {
        const { error: insertError } = await supabase
          .from('event_stop_impacts')
          .upsert(impactsToInsert, {
            onConflict: 'event_id,stop_id',
            ignoreDuplicates: false
          });
        
        if (insertError) {
          console.error(`   ❌ Error inserting impacts: ${insertError.message}`);
        } else {
          console.log(`   ✅ Saved ${impactsToInsert.length} impact calculations`);
          console.log(`   📈 Total impression boost: +${totalBoost}%`);
        }
      }
      
      results.push({
        event_id: event.id,
        event_name: event.name,
        bus_stops_affected: affectedStops.length,
        total_impression_boost: totalBoost
      });
    }
    
    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📊 IMPACT CALCULATION COMPLETE');
    console.log('='.repeat(60));
    console.log(`\nTotal events processed: ${results.length}`);
    console.log(`Total bus stops affected: ${results.reduce((sum, r) => sum + r.bus_stops_affected, 0)}`);
    console.log(`\n✅ Event impacts calculated successfully!`);
    console.log(`\n💡 Next: Approve events to make them visible to clients\n`);
    
  } catch (error: any) {
    console.error('\n❌ CALCULATION FAILED:', error.message);
    process.exit(1);
  }
}

// Run calculation
calculateEventImpacts();
