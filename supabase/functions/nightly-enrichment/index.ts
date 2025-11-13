// Nightly Enrichment Cron Job
// Runs daily to enrich bus stops with Google Places and OSM data
// Schedule: Every night at 2:00 AM UTC

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const BATCH_SIZE = 100 // Process 100 stops per run
const GOOGLE_API_KEY = Deno.env.get('GOOGLE_MAPS_API_KEY')!
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

serve(async (req) => {
  try {
    console.log('🌙 Nightly enrichment job started')
    
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)
    
    // Get stops that need enrichment (oldest first, or never enriched)
    // Use RPC function instead of complex query
    const { data: stops, error: fetchError } = await supabase.rpc('get_stops_needing_enrichment', {
      batch_size: BATCH_SIZE
    })
    
    if (fetchError) {
      throw new Error(`Failed to fetch stops: ${fetchError.message}`)
    }
    
    if (!stops || stops.length === 0) {
      console.log('✅ All stops are up to date! Unscheduling fast-enrichment cron...')
      
      // Unschedule the fast-enrichment cron job
      const { error: unscheduleError } = await supabase.rpc('unschedule_fast_enrichment')
      
      if (unscheduleError) {
        console.log('⚠️ Could not unschedule cron (may already be stopped):', unscheduleError.message)
      } else {
        console.log('✅ Fast enrichment cron job stopped successfully!')
      }
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'All stops are up to date - fast enrichment stopped',
          processed: 0,
          cron_stopped: !unscheduleError
        }),
        { headers: { 'Content-Type': 'application/json' } }
      )
    }
    
    console.log(`📊 Found ${stops.length} stops to enrich`)
    
    const results = {
      total: stops.length,
      googleSuccess: 0,
      googleFailed: 0,
      osmSuccess: 0,
      osmFailed: 0,
      errors: [] as string[]
    }
    
    // Process each stop
    for (const stop of stops) {
      console.log(`\n🔄 Processing ${stop.tm_ref} - ${stop.street_name}`)
      
      // 1. Google Places Enrichment
      try {
        const googleResponse = await fetch(
          `${SUPABASE_URL}/functions/v1/google-places-enrich`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`
            },
            body: JSON.stringify({
              site_id: stop.id,
              latitude: stop.lat,
              longitude: stop.lng
            })
          }
        )
        
        if (googleResponse.ok) {
          results.googleSuccess++
          console.log(`  ✅ Google enrichment successful`)
        } else {
          results.googleFailed++
          const error = await googleResponse.text()
          console.log(`  ❌ Google enrichment failed: ${error}`)
          results.errors.push(`${stop.tm_ref}: Google failed - ${error}`)
        }
      } catch (error) {
        results.googleFailed++
        console.log(`  ❌ Google enrichment error: ${error.message}`)
        results.errors.push(`${stop.tm_ref}: Google error - ${error.message}`)
      }
      
      // 2. OSM Enrichment
      try {
        const { error: osmError } = await supabase.rpc('enrich_stop_with_osm', {
          stop_id: stop.id
        })
        
        if (osmError) {
          results.osmFailed++
          console.log(`  ❌ OSM enrichment failed: ${osmError.message}`)
          results.errors.push(`${stop.tm_ref}: OSM failed - ${osmError.message}`)
        } else {
          results.osmSuccess++
          console.log(`  ✅ OSM enrichment successful`)
        }
      } catch (error) {
        results.osmFailed++
        console.log(`  ❌ OSM enrichment error: ${error.message}`)
        results.errors.push(`${stop.tm_ref}: OSM error - ${error.message}`)
      }
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    
    console.log('\n📊 Enrichment Summary:')
    console.log(`  Total Stops: ${results.total}`)
    console.log(`  Google: ${results.googleSuccess} ✅ / ${results.googleFailed} ❌`)
    console.log(`  OSM: ${results.osmSuccess} ✅ / ${results.osmFailed} ❌`)
    
    if (results.errors.length > 0) {
      console.log(`\n⚠️ Errors (${results.errors.length}):`)
      results.errors.slice(0, 10).forEach(err => console.log(`  - ${err}`))
      if (results.errors.length > 10) {
        console.log(`  ... and ${results.errors.length - 10} more`)
      }
    }
    
    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${results.total} stops`,
        results
      }),
      { 
        headers: { 'Content-Type': 'application/json' },
        status: 200
      }
    )
    
  } catch (error) {
    console.error('❌ Nightly enrichment failed:', error)
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      { 
        headers: { 'Content-Type': 'application/json' },
        status: 500
      }
    )
  }
})
