/**
 * Edge Function: Calculate Bus Stop Impressions
 * 
 * Pre-calculates and stores impression breakdowns for bus stops in batches.
 * Runs on a schedule to keep data fresh.
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const BATCH_SIZE = 50 // Process 50 stops per run
const RATE_LIMIT_MS = 100 // 100ms between each stop

serve(async (req) => {
  try {
    console.log('🚀 Starting impression calculation batch job...')

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get stops needing calculation
    const { data: stops, error: stopsError } = await supabase
      .rpc('get_stops_needing_impression_calculation', { batch_size: BATCH_SIZE })

    if (stopsError) {
      console.error('❌ Error fetching stops:', stopsError)
      return new Response(JSON.stringify({ error: stopsError.message }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    if (!stops || stops.length === 0) {
      console.log('✅ All stops are up to date!')
      
      // Unschedule the cron job
      const { error: unscheduleError } = await supabase
        .rpc('unschedule_impression_calculation')
      
      if (unscheduleError) {
        console.warn('⚠️ Could not unschedule cron:', unscheduleError)
      } else {
        console.log('🛑 Cron job unscheduled - all stops calculated')
      }

      return new Response(JSON.stringify({
        success: true,
        message: 'All stops calculated',
        processed: 0,
        total: 0
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    console.log(`📊 Processing ${stops.length} stops...`)

    let processed = 0
    let errors = 0

    for (const stop of stops) {
      try {
        console.log(`\n🔄 Processing: ${stop.tm_ref} - ${stop.street_name}`)

        // Calculate impressions using existing service
        const impressions = await calculateStopImpressions(supabase, stop)

        if (impressions) {
          // Store in database
          const { error: upsertError } = await supabase
            .from('bus_stop_impressions')
            .upsert({
              stop_id: stop.id,
              calculation_date: new Date().toISOString(),
              total_daily_impressions: impressions.total,
              vehicular_daily_impressions: impressions.vehicular_traffic,
              pedestrian_daily_impressions: impressions.pedestrian_traffic,
              bus_passenger_daily_impressions: impressions.bus_passengers,
              catchment_residents_impressions: impressions.catchment_residents,
              catchment_tourists_impressions: impressions.catchment_tourists,
              daily_vehicles: impressions.daily_vehicles,
              daily_pedestrians: impressions.daily_pedestrians,
              daily_passengers: impressions.daily_passengers,
              vehicular_pct: impressions.vehicular_pct,
              pedestrian_pct: impressions.pedestrian_pct,
              passenger_pct: impressions.passenger_pct,
              catchment_pct: impressions.catchment_pct,
              vehicular_confidence: impressions.vehicular_confidence,
              pedestrian_confidence: impressions.pedestrian_confidence,
              passenger_confidence: impressions.passenger_confidence,
              overall_confidence: impressions.confidence_score,
              total_monthly_impressions: impressions.total * 30,
              data_sources: impressions.data_sources,
              data_sources_used: impressions.data_sources_used,
              locality: stop.locality,
              calculation_version: 'v1.0'
            }, {
              onConflict: 'stop_id'
            })

          if (upsertError) {
            console.error(`❌ Error storing data for ${stop.tm_ref}:`, upsertError)
            errors++
          } else {
            console.log(`✅ Stored: ${stop.tm_ref} - ${impressions.total} impressions`)
            processed++
          }
        } else {
          console.warn(`⚠️ No impressions calculated for ${stop.tm_ref}`)
          errors++
        }

        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, RATE_LIMIT_MS))

      } catch (error) {
        console.error(`❌ Error processing ${stop.tm_ref}:`, error)
        errors++
      }
    }

    console.log(`\n✅ Batch complete: ${processed} processed, ${errors} errors`)

    return new Response(JSON.stringify({
      success: true,
      processed,
      errors,
      total: stops.length,
      remaining: await getRemainingCount(supabase)
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('❌ Fatal error:', error)
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})

/**
 * Calculate impressions for a single stop
 */
async function calculateStopImpressions(supabase: any, stop: any) {
  try {
    // Fetch NSO locality data
    const { data: nsoData } = await supabase
      .from('nso_locality_data')
      .select('*')
      .eq('locality', stop.locality)
      .maybeSingle()

    // Fetch Malta locality config
    const { data: localityConfig } = await supabase
      .from('malta_locality_config')
      .select('*')
      .eq('locality_name', stop.locality)
      .maybeSingle()

    // Use NSO data or defaults
    const locality = nsoData ? {
      ...nsoData,
      locality_type: localityConfig?.urban_density_category || 'residential'
    } : {
      locality: stop.locality,
      population: 5000,
      annual_tourists: 10000,
      locality_type: 'residential'
    }
    
    if (!nsoData) {
      console.warn(`⚠️ No NSO data for ${stop.locality}, using defaults`)
    }

    // Fetch OSM data
    const { data: osmData } = await supabase
      .from('osm_enrichment_data')
      .select('*')
      .eq('site_id', stop.id)
      .order('query_timestamp', { ascending: false })
      .limit(1)
      .maybeSingle()

    // Fetch passenger data
    const { data: passengerData } = await supabase
      .from('bus_stop_passenger_data')
      .select('passenger_count')
      .eq('bus_stop_id', stop.id)
      .gte('year', 2022)

    let annual_passengers = 0
    if (passengerData && passengerData.length > 0) {
      const avgMonthly = passengerData.reduce((sum: number, r: any) => sum + r.passenger_count, 0) / passengerData.length
      annual_passengers = Math.round(avgMonthly * 12)
    }

    // Calculate vehicular traffic
    const vehicular = estimateVehicularTraffic(osmData, locality)
    
    // Calculate pedestrian traffic
    const pedestrian = estimatePedestrianTraffic(osmData, locality)
    
    // Calculate passenger impressions
    const passengers = calculatePassengerImpressions(annual_passengers)
    
    // Calculate catchment
    const catchment = calculateCatchmentImpressions(locality)

    const total = vehicular.impressions + pedestrian.impressions + passengers.impressions + 
                  catchment.residents + catchment.tourists

    const data_sources_used = []
    if (osmData) data_sources_used.push('osm')
    if (passengerData && passengerData.length > 0) data_sources_used.push('passengers')
    data_sources_used.push('locality')

    return {
      total,
      vehicular_traffic: vehicular.impressions,
      pedestrian_traffic: pedestrian.impressions,
      bus_passengers: passengers.impressions,
      catchment_residents: catchment.residents,
      catchment_tourists: catchment.tourists,
      daily_vehicles: vehicular.daily_vehicles,
      daily_pedestrians: pedestrian.daily_pedestrians,
      daily_passengers: passengers.daily_passengers,
      vehicular_pct: (vehicular.impressions / total * 100).toFixed(2),
      pedestrian_pct: (pedestrian.impressions / total * 100).toFixed(2),
      passenger_pct: (passengers.impressions / total * 100).toFixed(2),
      catchment_pct: ((catchment.residents + catchment.tourists) / total * 100).toFixed(2),
      vehicular_confidence: vehicular.confidence,
      pedestrian_confidence: pedestrian.confidence,
      passenger_confidence: passengers.confidence,
      confidence_score: (vehicular.confidence + pedestrian.confidence + passengers.confidence) / 3,
      data_sources: { osm: !!osmData, passengers: annual_passengers > 0, locality: true },
      data_sources_used
    }
  } catch (error) {
    console.error('Error calculating impressions:', error)
    return null
  }
}

function estimateVehicularTraffic(osmData: any, locality: any) {
  let daily_vehicles = 0
  let confidence = 0.4

  if (osmData?.road_type) {
    const roadVolumes: Record<string, number> = {
      'motorway': 20000,
      'trunk': 15000,
      'primary': 12000,
      'secondary': 8000,
      'tertiary': 5000,
      'residential': 2000
    }
    daily_vehicles = roadVolumes[osmData.road_type] || 5000
    
    if (osmData.lanes) {
      daily_vehicles *= Math.min(osmData.lanes / 2, 2.0)
    }
    confidence = 0.7
  } else {
    const localityVolumes: Record<string, number> = {
      'urban_tourist': 15000,
      'city_center': 12000,
      'beach_resort': 8000,
      'residential': 3000
    }
    daily_vehicles = localityVolumes[locality.locality_type] || 5000
  }

  const impressions = Math.round(daily_vehicles * 1.5 * 0.7 * 0.3)
  
  return { daily_vehicles, impressions, confidence }
}

function estimatePedestrianTraffic(osmData: any, locality: any) {
  const baseTraffic: Record<string, number> = {
    'urban_tourist': 1000,
    'city_center': 800,
    'beach_resort': 600,
    'residential': 100
  }
  
  let daily_pedestrians = baseTraffic[locality.locality_type] || 500
  
  if (osmData?.has_sidewalk) {
    daily_pedestrians *= 1.2
  }
  
  const impressions = Math.round(daily_pedestrians * 0.7)
  const confidence = osmData ? 0.6 : 0.3
  
  return { daily_pedestrians, impressions, confidence }
}

function calculatePassengerImpressions(annual_passengers: number) {
  if (!annual_passengers) {
    return { daily_passengers: 0, impressions: 0, confidence: 0 }
  }
  
  const daily_passengers = Math.round(annual_passengers / 365)
  const impressions = Math.round(daily_passengers * 2 * 0.8)
  
  return { daily_passengers, impressions, confidence: 1.0 }
}

function calculateCatchmentImpressions(locality: any) {
  const catchmentRatio = locality.population < 5000 ? 0.2 : 
                        locality.population > 20000 ? 0.05 : 0.1
  
  const residents = Math.round(locality.population * catchmentRatio * 0.05)
  
  // annual_tourists is yearly, convert to daily then apply catchment
  const dailyTourists = (locality.annual_tourists || 0) / 365
  const tourists = Math.round(dailyTourists * catchmentRatio * 0.1)
  
  return { residents, tourists }
}

async function getRemainingCount(supabase: any): Promise<number> {
  const { data } = await supabase
    .rpc('get_stops_needing_impression_calculation', { batch_size: 10000 })
  
  return data?.length || 0
}
