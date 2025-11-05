import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface EnrichRequest {
  site_id: string
  latitude: number
  longitude: number
  stop_name?: string
}

serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { site_id, latitude, longitude, stop_name } = await req.json() as EnrichRequest

    if (!site_id || !latitude || !longitude) {
      throw new Error('Missing required parameters: site_id, latitude, longitude')
    }

    console.log(`Enriching bus stop ${site_id} with Google Places data`)

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get Google Places API key from environment
    const googleApiKey = Deno.env.get('GOOGLE_PLACES_API_KEY')
    
    if (!googleApiKey) {
      console.warn('Google Places API key not configured, skipping Google enrichment')
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Google Places API key not configured',
          message: 'Please add GOOGLE_PLACES_API_KEY to environment variables'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      )
    }

    // Step 1: Search for the specific bus stop with multiple strategies
    console.log(`Searching for bus stop "${stop_name}" in Google Places...`)
    
    let busStopPlace = null
    
    // Strategy 1: Search with stop name + bus_station type
    if (stop_name) {
      try {
        const nameSearchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=150&type=bus_station&keyword=${encodeURIComponent(stop_name)}&key=${googleApiKey}`
        console.log(`Strategy 1: Searching with name "${stop_name}" and type bus_station`)
        const searchResponse = await fetch(nameSearchUrl)
        const searchData = await searchResponse.json()
        
        if (searchData.status === 'OK' && searchData.results && searchData.results.length > 0) {
          // Find best match by name similarity
          const exactMatch = searchData.results.find(place => 
            place.name?.toLowerCase().includes(stop_name.toLowerCase()) ||
            stop_name.toLowerCase().includes(place.name?.toLowerCase())
          )
          busStopPlace = exactMatch || searchData.results[0]
          console.log(`✓ Found bus stop (name + bus_station): ${busStopPlace.name} (${busStopPlace.place_id})`)
        }
      } catch (error) {
        console.error('Error searching with name + bus_station:', error)
      }
    }
    
    // Strategy 2: Search with stop name + transit_station type
    if (!busStopPlace && stop_name) {
      try {
        const transitNameSearchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=150&type=transit_station&keyword=${encodeURIComponent(stop_name)}&key=${googleApiKey}`
        console.log(`Strategy 2: Searching with name "${stop_name}" and type transit_station`)
        const searchResponse = await fetch(transitNameSearchUrl)
        const searchData = await searchResponse.json()
        
        if (searchData.status === 'OK' && searchData.results && searchData.results.length > 0) {
          const exactMatch = searchData.results.find(place => 
            place.name?.toLowerCase().includes(stop_name.toLowerCase()) ||
            stop_name.toLowerCase().includes(place.name?.toLowerCase())
          )
          busStopPlace = exactMatch || searchData.results[0]
          console.log(`✓ Found bus stop (name + transit_station): ${busStopPlace.name} (${busStopPlace.place_id})`)
        }
      } catch (error) {
        console.error('Error searching with name + transit_station:', error)
      }
    }
    
    // Strategy 3: Search by location only with bus_station type
    if (!busStopPlace) {
      try {
        const nearbySearchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=100&type=bus_station&key=${googleApiKey}`
        console.log('Strategy 3: Searching by location with type bus_station')
        const searchResponse = await fetch(nearbySearchUrl)
        const searchData = await searchResponse.json()
        
        if (searchData.status === 'OK' && searchData.results && searchData.results.length > 0) {
          busStopPlace = searchData.results[0]
          console.log(`✓ Found bus stop (location + bus_station): ${busStopPlace.name} (${busStopPlace.place_id})`)
        }
      } catch (error) {
        console.error('Error searching by location + bus_station:', error)
      }
    }
    
    // Strategy 4: Search by location only with transit_station type
    if (!busStopPlace) {
      try {
        const transitSearchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=100&type=transit_station&key=${googleApiKey}`
        console.log('Strategy 4: Searching by location with type transit_station')
        const searchResponse = await fetch(transitSearchUrl)
        const searchData = await searchResponse.json()
        
        if (searchData.status === 'OK' && searchData.results && searchData.results.length > 0) {
          busStopPlace = searchData.results[0]
          console.log(`✓ Found bus stop (location + transit_station): ${busStopPlace.name} (${busStopPlace.place_id})`)
        }
      } catch (error) {
        console.error('Error searching by location + transit_station:', error)
      }
    }
    
    // Strategy 5: Broad keyword search with "bus stop"
    if (!busStopPlace) {
      try {
        const keyword = stop_name ? `${stop_name} bus stop` : 'bus stop'
        const broadSearchUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=150&keyword=${encodeURIComponent(keyword)}&key=${googleApiKey}`
        console.log(`Strategy 5: Broad keyword search with "${keyword}"`)
        const searchResponse = await fetch(broadSearchUrl)
        const searchData = await searchResponse.json()
        
        if (searchData.status === 'OK' && searchData.results && searchData.results.length > 0) {
          // Filter for results that might be bus stops
          const possibleBusStop = searchData.results.find((place: any) => 
            place.name?.toLowerCase().includes('bus') || 
            place.types?.includes('bus_station') ||
            place.types?.includes('transit_station')
          )
          if (possibleBusStop) {
            busStopPlace = possibleBusStop
            console.log(`✓ Found bus stop (keyword search): ${busStopPlace.name} (${busStopPlace.place_id})`)
          }
        }
      } catch (error) {
        console.error('Error in broad keyword search:', error)
      }
    }
    
    if (!busStopPlace) {
      console.log('✗ No bus stop found in Google Places after trying all 5 strategies')
    }

    let photoUrl = null
    let photoAttribution = null
    let rating = null
    let reviewsCount = null
    let placeId = null
    let googlePOICounts: any = null

    // Step 2: Get place details including photos and nearby POIs
    if (busStopPlace) {
      placeId = busStopPlace.place_id
      rating = busStopPlace.rating || null
      reviewsCount = busStopPlace.user_ratings_total || 0

      // Get the latest photo if available
      if (busStopPlace.photos && busStopPlace.photos.length > 0) {
        const latestPhoto = busStopPlace.photos[0] // First photo is usually the most recent
        
        // Construct photo URL (max width 800px for good quality)
        photoUrl = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${latestPhoto.photo_reference}&key=${googleApiKey}`
        
        // Get attribution
        if (latestPhoto.html_attributions && latestPhoto.html_attributions.length > 0) {
          photoAttribution = latestPhoto.html_attributions[0]
        }
        
        console.log('Found latest photo for bus stop')
      }
    }

    // Step 3: Update bus stop with Google Places data
    console.log('Updating bus stop with Google Places data...')
    
    // Prepare update data
    const updateData: any = {
      google_place_id: placeId,
      google_photo_url: photoUrl,
      google_photo_attribution: photoAttribution,
      google_rating: rating,
      google_reviews_count: reviewsCount,
      google_last_updated: new Date().toISOString()
    }
    
    // If we found a place, update coordinates to match Google's more accurate data
    if (busStopPlace && busStopPlace.geometry && busStopPlace.geometry.location) {
      const googleLat = busStopPlace.geometry.location.lat
      const googleLng = busStopPlace.geometry.location.lng
      
      console.log(`Updating coordinates to Google's data: ${googleLat}, ${googleLng}`)
      updateData.lat = googleLat
      updateData.lng = googleLng
      
      // Generate Google Maps link
      updateData.google_maps_link = `https://www.google.com/maps/place/?q=place_id:${placeId}`
    }
    
    const { error: updateError } = await supabase
      .from('bus_stop_refs')
      .update(updateData)
      .eq('id', site_id)

    if (updateError) {
      console.error('Error updating bus stop:', updateError)
      throw updateError
    }

    console.log('Google Places enrichment completed successfully!')

    return new Response(
      JSON.stringify({
        success: true,
        site_id,
        message: 'Google Places enrichment completed',
        data: {
          place_id: placeId,
          has_photo: !!photoUrl,
          rating: rating,
          reviews_count: reviewsCount,
          photo_url: photoUrl
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error) {
    console.error('Error in Google Places Edge Function:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: (error as Error).message || 'Unknown error',
        type: (error as Error).name || 'Error'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  }
})
