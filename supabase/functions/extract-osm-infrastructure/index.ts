import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const BATCH_SIZE = 50 // Process 50 stops per run
const SEARCH_RADIUS = 50 // Search within 50 meters

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log('🏗️ Starting OSM infrastructure extraction...')

    // Get stops that need infrastructure extraction
    const { data: stops, error: fetchError } = await supabase.rpc(
      'get_stops_needing_infrastructure',
      { batch_size: BATCH_SIZE }
    )

    if (fetchError) {
      throw new Error(`Failed to fetch stops: ${fetchError.message}`)
    }

    if (!stops || stops.length === 0) {
      console.log('✅ All stops have infrastructure data! Unscheduling cron...')
      
      const { error: unscheduleError } = await supabase.rpc('unschedule_infrastructure_extraction')
      
      if (unscheduleError) {
        console.log('⚠️ Could not unschedule cron:', unscheduleError.message)
      } else {
        console.log('✅ Infrastructure extraction cron stopped successfully!')
      }
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'All stops have infrastructure data - extraction stopped',
          processed: 0,
          cron_stopped: !unscheduleError
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`📍 Processing ${stops.length} stops...`)

    let successCount = 0
    let failCount = 0

    for (const stop of stops) {
      try {
        console.log(`\n🔍 Extracting infrastructure for ${stop.tm_ref} (${stop.street_name})...`)
        
        const lat = parseFloat(stop.lat)
        const lng = parseFloat(stop.lng)

        // Query Overpass API for infrastructure data
        const overpassQuery = `
[out:json][timeout:25];
(
  // Footways and sidewalks
  way(around:${SEARCH_RADIUS},${lat},${lng})["highway"="footway"];
  way(around:${SEARCH_RADIUS},${lat},${lng})["highway"="pedestrian"];
  way(around:${SEARCH_RADIUS},${lat},${lng})["footway"="sidewalk"];
  
  // Roads
  way(around:${SEARCH_RADIUS},${lat},${lng})["highway"~"primary|secondary|tertiary|residential|unclassified"];
  
  // Street furniture
  node(around:${SEARCH_RADIUS},${lat},${lng})["amenity"="bench"];
  node(around:${SEARCH_RADIUS},${lat},${lng})["amenity"="waste_basket"];
  node(around:${SEARCH_RADIUS},${lat},${lng})["highway"="street_lamp"];
  
  // Barriers and bollards
  node(around:${SEARCH_RADIUS},${lat},${lng})["barrier"="bollard"];
  
  // Trees
  node(around:${SEARCH_RADIUS},${lat},${lng})["natural"="tree"];
  
  // Parking
  way(around:${SEARCH_RADIUS},${lat},${lng})["amenity"="parking"];
  node(around:${SEARCH_RADIUS},${lat},${lng})["amenity"="parking"];
);
out body;
>;
out skel qt;
`

        const overpassUrl = 'https://overpass-api.de/api/interpreter'
        const response = await fetch(overpassUrl, {
          method: 'POST',
          body: overpassQuery,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          }
        })

        if (!response.ok) {
          console.log(`⚠️ Overpass API error: ${response.status}`)
          failCount++
          continue
        }

        const data = await response.json()
        const elements = data.elements || []

        // Extract infrastructure data
        const infrastructure = extractInfrastructureData(elements, lat, lng)

        // Update the stop with infrastructure data
        const { error: updateError } = await supabase
          .from('bus_stop_refs')
          .update({
            pavement_width_m: infrastructure.pavement_width_m,
            pavement_surface: infrastructure.pavement_surface,
            pavement_smoothness: infrastructure.pavement_smoothness,
            sidewalk_position: infrastructure.sidewalk_position,
            road_width_m: infrastructure.road_width_m,
            road_lanes: infrastructure.road_lanes,
            road_surface: infrastructure.road_surface,
            road_maxspeed: infrastructure.road_maxspeed,
            kerb_height_cm: infrastructure.kerb_height_cm,
            kerb_type: infrastructure.kerb_type,
            tactile_paving: infrastructure.tactile_paving,
            wheelchair_accessible: infrastructure.wheelchair_accessible,
            bench_count: infrastructure.bench_count,
            bin_count: infrastructure.bin_count,
            lighting_count: infrastructure.lighting_count,
            tree_count: infrastructure.tree_count,
            bollard_count: infrastructure.bollard_count,
            parking_available: infrastructure.parking_available,
            parking_type: infrastructure.parking_type,
            infrastructure_source: 'osm',
            infrastructure_confidence: infrastructure.confidence,
            infrastructure_updated_at: new Date().toISOString()
          })
          .eq('id', stop.id)

        if (updateError) {
          console.log(`❌ Failed to update ${stop.tm_ref}:`, updateError.message)
          failCount++
        } else {
          console.log(`✅ ${stop.tm_ref}: Extracted ${infrastructure.feature_count} features`)
          successCount++
        }

        // Rate limiting - wait 1 second between requests (Overpass API requirement)
        await new Promise(resolve => setTimeout(resolve, 1000))

      } catch (error) {
        console.log(`❌ Error processing ${stop.tm_ref}:`, error.message)
        failCount++
      }
    }

    console.log(`\n✅ Batch complete: ${successCount} success, ${failCount} failed`)

    return new Response(
      JSON.stringify({
        success: true,
        processed: stops.length,
        successful: successCount,
        failed: failCount
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('❌ Error in extract-osm-infrastructure:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})

// Helper function to extract infrastructure data from OSM elements
function extractInfrastructureData(elements: any[], lat: number, lng: number) {
  const infrastructure = {
    pavement_width_m: null as number | null,
    pavement_surface: null as string | null,
    pavement_smoothness: null as string | null,
    sidewalk_position: null as string | null,
    road_width_m: null as number | null,
    road_lanes: null as number | null,
    road_surface: null as string | null,
    road_maxspeed: null as number | null,
    kerb_height_cm: null as number | null,
    kerb_type: null as string | null,
    tactile_paving: null as boolean | null,
    wheelchair_accessible: null as string | null,
    bench_count: 0,
    bin_count: 0,
    lighting_count: 0,
    tree_count: 0,
    bollard_count: 0,
    parking_available: false,
    parking_type: null as string | null,
    confidence: 0,
    feature_count: 0
  }

  let confidenceFactors = 0
  let confidenceSum = 0

  for (const element of elements) {
    const tags = element.tags || {}

    // Footways and sidewalks
    if (tags.highway === 'footway' || tags.highway === 'pedestrian' || tags.footway === 'sidewalk') {
      if (tags.width && !infrastructure.pavement_width_m) {
        infrastructure.pavement_width_m = parseFloat(tags.width)
        confidenceFactors++
        confidenceSum += 80
      }
      if (tags.surface && !infrastructure.pavement_surface) {
        infrastructure.pavement_surface = tags.surface
        confidenceFactors++
        confidenceSum += 90
      }
      if (tags.smoothness && !infrastructure.pavement_smoothness) {
        infrastructure.pavement_smoothness = tags.smoothness
        confidenceFactors++
        confidenceSum += 70
      }
      if (tags.tactile_paving && infrastructure.tactile_paving === null) {
        infrastructure.tactile_paving = tags.tactile_paving === 'yes'
        confidenceFactors++
        confidenceSum += 85
      }
      infrastructure.feature_count++
    }

    // Roads
    if (tags.highway && ['primary', 'secondary', 'tertiary', 'residential', 'unclassified'].includes(tags.highway)) {
      if (tags.width && !infrastructure.road_width_m) {
        infrastructure.road_width_m = parseFloat(tags.width)
        confidenceFactors++
        confidenceSum += 75
      }
      if (tags.lanes && !infrastructure.road_lanes) {
        infrastructure.road_lanes = parseInt(tags.lanes)
        confidenceFactors++
        confidenceSum += 85
      }
      if (tags.surface && !infrastructure.road_surface) {
        infrastructure.road_surface = tags.surface
        confidenceFactors++
        confidenceSum += 90
      }
      if (tags.maxspeed && !infrastructure.road_maxspeed) {
        const speed = parseInt(tags.maxspeed)
        if (!isNaN(speed)) {
          infrastructure.road_maxspeed = speed
          confidenceFactors++
          confidenceSum += 95
        }
      }
      if (tags.sidewalk && !infrastructure.sidewalk_position) {
        infrastructure.sidewalk_position = tags.sidewalk
        confidenceFactors++
        confidenceSum += 80
      }
      infrastructure.feature_count++
    }

    // Kerbs
    if (tags.barrier === 'kerb' || tags.kerb) {
      if (tags.kerb && !infrastructure.kerb_type) {
        infrastructure.kerb_type = tags.kerb
        confidenceFactors++
        confidenceSum += 85
      }
      if (tags['kerb:height'] && !infrastructure.kerb_height_cm) {
        const height = parseFloat(tags['kerb:height']) * 100 // Convert m to cm
        infrastructure.kerb_height_cm = height
        confidenceFactors++
        confidenceSum += 90
      }
      infrastructure.feature_count++
    }

    // Wheelchair accessibility
    if (tags.wheelchair && !infrastructure.wheelchair_accessible) {
      infrastructure.wheelchair_accessible = tags.wheelchair
      confidenceFactors++
      confidenceSum += 80
    }

    // Street furniture - count nodes
    if (element.type === 'node') {
      if (tags.amenity === 'bench') {
        infrastructure.bench_count++
        infrastructure.feature_count++
      }
      if (tags.amenity === 'waste_basket') {
        infrastructure.bin_count++
        infrastructure.feature_count++
      }
      if (tags.highway === 'street_lamp') {
        infrastructure.lighting_count++
        infrastructure.feature_count++
      }
      if (tags.barrier === 'bollard') {
        infrastructure.bollard_count++
        infrastructure.feature_count++
      }
      if (tags.natural === 'tree') {
        infrastructure.tree_count++
        infrastructure.feature_count++
      }
    }

    // Parking
    if (tags.amenity === 'parking') {
      infrastructure.parking_available = true
      if (tags['parking:lane'] || tags.parking) {
        infrastructure.parking_type = tags['parking:lane'] || tags.parking
      }
      infrastructure.feature_count++
    }
  }

  // Calculate overall confidence
  if (confidenceFactors > 0) {
    infrastructure.confidence = Math.round(confidenceSum / confidenceFactors)
  } else {
    infrastructure.confidence = infrastructure.feature_count > 0 ? 30 : 0
  }

  return infrastructure
}
