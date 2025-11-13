import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const BATCH_SIZE = 50 // Process 50 stops per run
const DESTINATIONS = [
  'Valletta, Malta',
  'Sliema, Malta',
  "St. Julian's, Malta",
  'Bugibba, Malta',
  'Malta International Airport',
  'Marsaxlokk, Malta',
  'Mosta, Malta',
  'Rabat, Malta'
]

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const googleApiKey = Deno.env.get('GOOGLE_PLACES_API_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log('🚌 Starting route extraction from Google Directions API...')

    // Get stops that need route extraction
    const { data: stops, error: fetchError } = await supabase.rpc(
      'get_stops_needing_route_extraction',
      { batch_size: BATCH_SIZE }
    )

    if (fetchError) {
      throw new Error(`Failed to fetch stops: ${fetchError.message}`)
    }

    if (!stops || stops.length === 0) {
      console.log('✅ All stops have routes! Unscheduling cron...')
      
      // Unschedule the cron job
      const { error: unscheduleError } = await supabase.rpc('unschedule_route_extraction')
      
      if (unscheduleError) {
        console.log('⚠️ Could not unschedule cron:', unscheduleError.message)
      } else {
        console.log('✅ Route extraction cron stopped successfully!')
      }
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'All stops have routes - extraction stopped',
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
        console.log(`\n🔍 Extracting routes for ${stop.tm_ref} (${stop.street_name})...`)
        
        const routes = new Set<string>()

        // Query each destination to find all routes
        for (const destination of DESTINATIONS) {
          try {
            const response = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': googleApiKey,
                'X-Goog-FieldMask': 'routes.legs.steps.transitDetails'
              },
              body: JSON.stringify({
                origin: {
                  location: {
                    latLng: {
                      latitude: parseFloat(stop.lat),
                      longitude: parseFloat(stop.lng)
                    }
                  }
                },
                destination: {
                  address: destination
                },
                travelMode: 'TRANSIT',
                computeAlternativeRoutes: true,
                transitPreferences: {
                  allowedTravelModes: ['BUS']
                }
              })
            })

            if (!response.ok) {
              console.log(`⚠️ API error for ${destination}: ${response.status}`)
              continue
            }

            const data = await response.json()

            // Extract route numbers from all alternatives
            data.routes?.forEach((route: any) => {
              route.legs?.forEach((leg: any) => {
                leg.steps?.forEach((step: any) => {
                  const transitLine = step.transitDetails?.transitLine
                  if (transitLine?.nameShort && transitLine?.vehicle?.type === 'BUS') {
                    routes.add(transitLine.nameShort)
                  }
                })
              })
            })

            // Rate limiting - wait 100ms between requests
            await new Promise(resolve => setTimeout(resolve, 100))

          } catch (error) {
            console.log(`⚠️ Error querying ${destination}:`, error.message)
          }
        }

        // Update the stop with extracted routes
        const routesArray = Array.from(routes).sort()
        
        if (routesArray.length > 0) {
          const { error: updateError } = await supabase
            .from('bus_stop_refs')
            .update({ 
              bus_routes: routesArray,
              routes_last_updated: new Date().toISOString()
            })
            .eq('id', stop.id)

          if (updateError) {
            console.log(`❌ Failed to update ${stop.tm_ref}:`, updateError.message)
            failCount++
          } else {
            console.log(`✅ ${stop.tm_ref}: Found ${routesArray.length} routes: ${routesArray.join(', ')}`)
            successCount++
          }
        } else {
          // No routes found - mark as processed anyway
          const { error: updateError } = await supabase
            .from('bus_stop_refs')
            .update({ 
              bus_routes: [],
              routes_last_updated: new Date().toISOString()
            })
            .eq('id', stop.id)

          if (updateError) {
            failCount++
          } else {
            console.log(`⚠️ ${stop.tm_ref}: No routes found`)
            successCount++
          }
        }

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
    console.error('❌ Error in extract-routes-google:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
