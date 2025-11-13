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

/**
 * Download photo from Google and upload to Supabase Storage
 */
async function downloadAndStorePhoto(
  photoUrl: string,
  busStopId: string,
  supabase: any
): Promise<string | null> {
  try {
    console.log('Downloading photo from Google Places...')
    
    // Download photo from Google
    const response = await fetch(photoUrl)
    if (!response.ok) {
      throw new Error(`Failed to download photo: ${response.status}`)
    }
    
    const imageBlob = await response.blob()
    const imageBuffer = await imageBlob.arrayBuffer()
    
    // Generate unique filename
    const timestamp = Date.now()
    const filename = `${busStopId}_${timestamp}.jpg`
    const storagePath = `${filename}`
    
    console.log(`Uploading to Supabase Storage: ${storagePath}`)
    
    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('bus-stop-photos')
      .upload(storagePath, imageBuffer, {
        contentType: 'image/jpeg',
        upsert: false
      })
    
    if (uploadError) {
      console.error('Upload error:', uploadError)
      return null
    }
    
    console.log(`✓ Photo uploaded successfully: ${storagePath}`)
    return storagePath
    
  } catch (error) {
    console.error('Error downloading/storing photo:', error)
    return null
  }
}

/**
 * Calculate name similarity score (0-100)
 */
function calculateNameSimilarity(name1: string, name2: string): number {
  if (!name1 || !name2) return 0
  
  const n1 = name1.toLowerCase().trim()
  const n2 = name2.toLowerCase().trim()
  
  // Exact match
  if (n1 === n2) return 100
  
  // Contains match
  if (n1.includes(n2) || n2.includes(n1)) return 80
  
  // Word overlap
  const words1 = n1.split(/\s+/)
  const words2 = n2.split(/\s+/)
  const commonWords = words1.filter(w => words2.includes(w))
  
  if (commonWords.length > 0) {
    const overlap = (commonWords.length / Math.max(words1.length, words2.length)) * 100
    return Math.round(overlap)
  }
  
  return 0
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
    let nearbyPOIs: any = null

    // Step 2: Get place details including photos, transit routes, and nearby POIs
    if (busStopPlace) {
      placeId = busStopPlace.place_id
      rating = busStopPlace.rating || null
      reviewsCount = busStopPlace.user_ratings_total || 0

      // Get detailed place information including transit routes and popular times
      console.log('Fetching place details with transit and hourly traffic information...')
      try {
        // Note: popular_times is not officially documented but sometimes returned
        const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,types,transit_details,current_opening_hours,opening_hours&key=${googleApiKey}`
        const detailsResponse = await fetch(detailsUrl)
        const detailsData = await detailsResponse.json()
        
        if (detailsData.status === 'OK' && detailsData.result) {
          // Extract transit route information if available
          if (detailsData.result.transit_details) {
            console.log('Found transit details:', detailsData.result.transit_details)
            busStopPlace.transit_details = detailsData.result.transit_details
          }
          
          // Extract popular times (hourly busyness) if available
          // Note: This field is not officially documented and may not always be present
          if (detailsData.result.popular_times) {
            console.log('Found popular times data for hourly traffic patterns')
            busStopPlace.popular_times = detailsData.result.popular_times
          }
          
          // Also check for current_opening_hours which sometimes contains busyness data
          if (detailsData.result.current_opening_hours) {
            busStopPlace.current_opening_hours = detailsData.result.current_opening_hours
          }
        }
      } catch (error) {
        console.log('Could not fetch place details:', error.message)
      }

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
      
      // Extract POI data with PAGINATION (up to 60 results across 3 pages)
      // Google Places API returns max 20 results per page
      console.log('Getting comprehensive POI data within 100m (with pagination)...')
      try {
        let allResults: any[] = []
        let nextPageToken: string | undefined = undefined
        let pageCount = 0
        const maxPages = 3 // Google allows max 3 pages (60 results total)
        
        // Pagination loop
        do {
          // Build URL
          let poiUrl = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${latitude},${longitude}&radius=100&key=${googleApiKey}`
          
          // Add pagetoken if we have one
          if (nextPageToken) {
            poiUrl += `&pagetoken=${nextPageToken}`
            // IMPORTANT: Wait 2 seconds for token to activate (Google requirement)
            console.log('Waiting 2 seconds for next page token to activate...')
            await new Promise(resolve => setTimeout(resolve, 2000))
          }
          
          const poiResponse = await fetch(poiUrl)
          const poiData = await poiResponse.json()
          
          if (poiData.status === 'OK' && poiData.results) {
            allResults = allResults.concat(poiData.results)
            nextPageToken = poiData.next_page_token
            pageCount++
            console.log(`✓ Page ${pageCount}: Got ${poiData.results.length} results (total so far: ${allResults.length})`)
          } else if (poiData.status === 'ZERO_RESULTS') {
            console.log('No more results available')
            break
          } else {
            console.log(`Page ${pageCount + 1} status:`, poiData.status)
            break
          }
        } while (nextPageToken && pageCount < maxPages)
        
        console.log(`✓ Pagination complete: ${allResults.length} total POIs across ${pageCount} pages`)
        
        // Now categorize ALL results (including essential categories)
        const poiCounts = {
          restaurants: 0,
          cafes: 0,
          bars: 0,
          retail: 0,
          hotels: 0,
          schools: 0,
          offices: 0,
          banks: 0,
          healthcare: 0,
          parking: 0,
          entertainment: 0,
          services: 0,
          transit: 0,
          total: allResults.length
        }
        
        // Exclude the bus stop itself from counts
        const filteredPlaces = allResults.filter((place: any) => 
          place.place_id !== placeId
        )
        
        filteredPlaces.forEach((place: any) => {
          const types = place.types || []
          
          // Categorize based on types (including essential categories)
          if (types.includes('restaurant') || types.includes('food')) poiCounts.restaurants++
          if (types.includes('cafe') || types.includes('coffee')) poiCounts.cafes++
          if (types.includes('bar') || types.includes('night_club')) poiCounts.bars++
          if (types.includes('store') || types.includes('shopping_mall') || types.includes('clothing_store')) poiCounts.retail++
          if (types.includes('lodging') || types.includes('hotel')) poiCounts.hotels++
          if (types.includes('school') || types.includes('university') || types.includes('primary_school') || types.includes('secondary_school')) poiCounts.schools++
          if (types.includes('office') || types.includes('real_estate_agency') || types.includes('lawyer')) poiCounts.offices++
          if (types.includes('bank') || types.includes('atm')) poiCounts.banks++
          if (types.includes('doctor') || types.includes('hospital') || types.includes('pharmacy') || types.includes('dentist') || types.includes('physiotherapist')) poiCounts.healthcare++
          if (types.includes('parking')) poiCounts.parking++
          if (types.includes('movie_theater') || types.includes('museum') || types.includes('art_gallery') || types.includes('casino')) poiCounts.entertainment++
          if (types.includes('post_office') || types.includes('laundry') || types.includes('car_repair')) poiCounts.services++
          if (types.includes('bus_station') || types.includes('transit_station') || types.includes('subway_station') || types.includes('train_station')) poiCounts.transit++
        })
        
        // Calculate total as sum of categorized POIs only
        poiCounts.total = poiCounts.restaurants + poiCounts.cafes + poiCounts.bars + 
                          poiCounts.retail + poiCounts.hotels + poiCounts.schools + 
                          poiCounts.offices + poiCounts.banks + poiCounts.healthcare + 
                          poiCounts.parking + poiCounts.entertainment + poiCounts.services + 
                          poiCounts.transit
        nearbyPOIs = poiCounts
        
        console.log(`✓ Final POI counts: ${poiCounts.total} total`)
        console.log(`  - Restaurants: ${poiCounts.restaurants}, Cafes: ${poiCounts.cafes}, Bars: ${poiCounts.bars}`)
        console.log(`  - Retail: ${poiCounts.retail}, Hotels: ${poiCounts.hotels}`)
        console.log(`  - Schools: ${poiCounts.schools}, Offices: ${poiCounts.offices}, Banks: ${poiCounts.banks}`)
        console.log(`  - Healthcare: ${poiCounts.healthcare}, Parking: ${poiCounts.parking}`)
        console.log(`  - Entertainment: ${poiCounts.entertainment}, Services: ${poiCounts.services}, Transit: ${poiCounts.transit}`)
      } catch (error) {
        console.error('Error fetching nearby POIs:', error)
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
    
    // Add POI data if available
    if (nearbyPOIs) {
      updateData.google_nearby_pois = nearbyPOIs
      updateData.google_business_density = nearbyPOIs.total / 3.14 // businesses per 100m radius (πr²/100)
      updateData.google_poi_last_updated = new Date().toISOString()
    }
    
    // Add bus route data if available
    if (busStopPlace && busStopPlace.transit_details) {
      console.log('Extracting bus routes from transit details...')
      updateData.bus_routes = busStopPlace.transit_details
    }
    
    // Add popular times (hourly traffic patterns) if available
    if (busStopPlace && busStopPlace.popular_times) {
      console.log('Storing hourly traffic patterns from Google Popular Times')
      updateData.google_popular_times = busStopPlace.popular_times
    }
    
    // If we found a place, update coordinates to match Google's more accurate data
    if (busStopPlace && busStopPlace.geometry && busStopPlace.geometry.location) {
      const googleLat = busStopPlace.geometry.location.lat
      const googleLng = busStopPlace.geometry.location.lng
      
      // Calculate distance between original and Google coordinates
      const calculateDistance = (lat1: number, lng1: number, lat2: number, lng2: number): number => {
        const R = 6371e3; // Earth radius in meters
        const φ1 = lat1 * Math.PI/180;
        const φ2 = lat2 * Math.PI/180;
        const Δφ = (lat2-lat1) * Math.PI/180;
        const Δλ = (lng2-lng1) * Math.PI/180;

        const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ/2) * Math.sin(Δλ/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

        return R * c; // Distance in meters
      }
      
      const distance = calculateDistance(
        parseFloat(latitude as any), 
        parseFloat(longitude as any),
        googleLat, 
        googleLng
      )
      
      console.log(`Coordinate discrepancy: ${distance.toFixed(2)}m for ${stop_name}`)
      
      // Save original coordinates (only if not already saved)
      const { data: existingStop } = await supabase
        .from('bus_stop_refs')
        .select('original_lat')
        .eq('id', site_id)
        .single()
      
      if (!existingStop?.original_lat) {
        updateData.original_lat = latitude
        updateData.original_lng = longitude
      }
      
      // Track discrepancy and accuracy
      updateData.coordinate_discrepancy = Math.round(distance * 100) / 100
      updateData.coordinate_needs_review = distance > 50
      updateData.coordinate_source = 'google_places'
      updateData.coordinate_accuracy = distance < 5 ? 'high' : distance < 20 ? 'medium' : 'low'
      updateData.coordinate_updated_at = new Date().toISOString()
      
      // Log warnings for large discrepancies
      if (distance > 50) {
        console.warn(`⚠️  LARGE COORDINATE CHANGE: ${distance.toFixed(2)}m for ${stop_name} - needs review`)
      } else if (distance > 20) {
        console.log(`⚠️  Moderate coordinate change: ${distance.toFixed(2)}m for ${stop_name}`)
      }
      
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

    // Download and save photo if we have one
    if (photoUrl && busStopPlace) {
      console.log('Processing photo for bus stop...')
      
      // Calculate name match confidence
      const nameSimilarity = stop_name && busStopPlace.name 
        ? calculateNameSimilarity(stop_name, busStopPlace.name)
        : 0
      
      if (nameSimilarity < 70 && stop_name) {
        console.warn(`⚠️ Name mismatch: "${stop_name}" vs "${busStopPlace.name}" (${nameSimilarity}% match)`)
      } else if (stop_name) {
        console.log(`✓ Name match: "${stop_name}" vs "${busStopPlace.name}" (${nameSimilarity}% match)`)
      }
      
      // Download and store photo in Supabase Storage
      const storagePath = await downloadAndStorePhoto(photoUrl, site_id, supabase)
      
      if (storagePath) {
        // Save to photos table with local storage path
        const { error: photoError } = await supabase
          .from('photos')
          .insert({
            bus_stop_id: site_id,
            source_type: 'google_places',
            storage_type: 'supabase_storage',
            storage_path: storagePath,
            attribution: photoAttribution,
            is_primary: true,
            is_public: true,
            status: 'active',
            name_match_confidence: nameSimilarity,
            migration_status: 'completed'
          })
        
        if (photoError) {
          console.error('Error saving photo to photos table:', photoError)
          // Don't throw - photo table is optional, continue with success
        } else {
          console.log('✓ Photo downloaded and saved successfully')
        }
      } else {
        console.warn('⚠️ Failed to download photo, skipping storage')
      }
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
