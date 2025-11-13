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

    const { routeData } = await req.json()

    if (!routeData) {
      return new Response(
        JSON.stringify({ error: 'Missing routeData parameter' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      )
    }

    console.log(`Processing route data for ${Object.keys(routeData).length} stops...`)

    let updated = 0
    let failed = 0

    // routeData format: { "VLT 02": ["1", "2", "3"], "MST 04": ["41", "42"] }
    for (const [tmRef, routes] of Object.entries(routeData)) {
      try {
        const { error } = await supabase
          .from('bus_stop_refs')
          .update({ bus_routes: routes })
          .eq('tm_ref', tmRef)

        if (error) {
          console.error(`Failed to update ${tmRef}:`, error.message)
          failed++
        } else {
          updated++
        }
      } catch (error) {
        console.error(`Error updating ${tmRef}:`, error.message)
        failed++
      }
    }

    console.log(`✅ Updated ${updated} stops, ${failed} failed`)

    return new Response(
      JSON.stringify({
        success: true,
        updated,
        failed,
        total: Object.keys(routeData).length
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )

  } catch (error) {
    console.error('Error in update-bus-routes:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
