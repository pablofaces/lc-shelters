import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    console.log('Starting bus route import from Malta Public Transport website...')

    // Fetch all routes from Malta Public Transport
    const routesUrl = 'https://www.publictransport.com.mt/routes-timetables-view-all-routes/'
    const routesResponse = await fetch(routesUrl)
    const routesHtml = await routesResponse.text()

    // Extract route numbers from the page
    const routePattern = /route-(\d+[A-Z]?)/gi
    const routeMatches = routesHtml.matchAll(routePattern)
    const routeNumbers = new Set<string>()
    
    for (const match of routeMatches) {
      routeNumbers.add(match[1])
    }

    console.log(`Found ${routeNumbers.size} routes to process`)

    let totalStopsUpdated = 0
    const routeData: Record<string, any> = {}

    // For each route, fetch the route details page
    for (const routeNumber of Array.from(routeNumbers).slice(0, 10)) { // Start with first 10 routes for testing
      try {
        console.log(`Processing route ${routeNumber}...`)
        
        const routeUrl = `https://www.publictransport.com.mt/en/route-details?routeId=${routeNumber}`
        const routeResponse = await fetch(routeUrl)
        const routeHtml = await routeResponse.text()

        // Extract stop references from the route page
        // Look for patterns like "VLT 02", "MST 04", etc.
        const stopPattern = /([A-Z]{3,4})\s+(\d{2})/g
        const stopMatches = routeHtml.matchAll(stopPattern)
        const stops: string[] = []

        for (const match of stopMatches) {
          const stopRef = `${match[1]} ${match[2]}`
          stops.push(stopRef)
        }

        if (stops.length > 0) {
          console.log(`Route ${routeNumber}: Found ${stops.length} stops`)
          
          // Update each stop with this route
          for (const stopRef of stops) {
            // Get current routes for this stop
            const { data: stopData, error: fetchError } = await supabase
              .from('bus_stop_refs')
              .select('id, bus_routes')
              .eq('tm_ref', stopRef)
              .single()

            if (fetchError || !stopData) {
              continue
            }

            // Add this route to the stop's routes
            const currentRoutes = stopData.bus_routes || []
            if (!currentRoutes.includes(routeNumber)) {
              currentRoutes.push(routeNumber)
              
              const { error: updateError } = await supabase
                .from('bus_stop_refs')
                .update({ bus_routes: currentRoutes })
                .eq('id', stopData.id)

              if (!updateError) {
                totalStopsUpdated++
              }
            }
          }
        }

        // Rate limiting - wait 1 second between requests
        await new Promise(resolve => setTimeout(resolve, 1000))

      } catch (error) {
        console.error(`Error processing route ${routeNumber}:`, error.message)
      }
    }

    console.log(`✅ Import complete! Updated ${totalStopsUpdated} stops`)

    return new Response(
      JSON.stringify({
        success: true,
        message: `Imported routes for ${totalStopsUpdated} stops`,
        routesProcessed: routeNumbers.size,
        stopsUpdated: totalStopsUpdated
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in import-bus-routes:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
