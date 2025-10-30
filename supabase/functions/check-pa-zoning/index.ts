// @ts-ignore
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

interface ZoningCheckRequest {
  latitude: number
  longitude: number
}

interface ZoningResult {
  success: boolean
  data?: {
    in_uca: boolean
    uca_name?: string
    in_aca: boolean
    aca_name?: string
    near_scheduled_property: boolean
    scheduled_distance?: number
    development_zone?: string
    zone_description?: string
    height_restriction?: number
    special_permits: string[]
    checked_at: string
    // Caching metadata
    cached: boolean
    cache_age?: number
  }
  error?: string
}

// Simple in-memory cache (would be better with Redis in production)
const cache = new Map<string, { data: any, timestamp: number }>()
const CACHE_DURATION = 24 * 60 * 60 * 1000 // 24 hours in milliseconds

function getCacheKey(lat: number, lng: number): string {
  // Round to 4 decimal places (~10m precision) for caching
  return `${lat.toFixed(4)}_${lng.toFixed(4)}`
}

function getCachedResult(key: string): { data: any, cached: boolean, cache_age: number } | null {
  const cached = cache.get(key)
  if (!cached) return null

  const cacheAge = Date.now() - cached.timestamp
  if (cacheAge > CACHE_DURATION) {
    cache.delete(key)
    return null
  }

  return {
    data: cached.data,
    cached: true,
    cache_age: cacheAge
  }
}

function setCachedResult(key: string, data: any): void {
  cache.set(key, {
    data,
    timestamp: Date.now()
  })
}

serve(async (req) => {
  // CORS headers
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }
    })
  }

  try {
    const { latitude, longitude } = await req.json() as ZoningCheckRequest

    if (!latitude || !longitude) {
      return new Response(
        JSON.stringify({ success: false, error: 'Missing latitude or longitude' }),
        { status: 400, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } }
      )
    }

    console.log(`🗺️ Checking PA Malta zoning for coordinates: ${latitude}, ${longitude}`)

    const cacheKey = getCacheKey(latitude, longitude)
    const cachedResult = getCachedResult(cacheKey)

    if (cachedResult) {
      console.log(`✅ Returning cached result (${Math.round(cachedResult.cache_age / 1000)}s old)`)
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            ...cachedResult.data,
            cached: true,
            cache_age: cachedResult.cache_age
          }
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        }
      )
    }

    // Query Malta INSPIRE Geoportal WFS endpoints with CORRECTED layer names
    const [ucaResult, acaResult, scheduledResult, zoneResult] = await Promise.all([
      checkUCA(latitude, longitude),
      checkACA(latitude, longitude),
      checkScheduledProperties(latitude, longitude),
      checkDevelopmentZone(latitude, longitude)
    ])

    // Compile results
    const zoningData = {
      in_uca: ucaResult.found,
      uca_name: ucaResult.name,
      in_aca: acaResult.found,
      aca_name: acaResult.name,
      near_scheduled_property: scheduledResult.found,
      scheduled_distance: scheduledResult.distance,
      development_zone: zoneResult.zone,
      zone_description: zoneResult.description,
      height_restriction: zoneResult.height_limit,
      special_permits: compileSpecialPermits(ucaResult, acaResult, scheduledResult, zoneResult),
      checked_at: new Date().toISOString()
    }

    // Cache the result
    setCachedResult(cacheKey, zoningData)

    console.log(`✅ PA Malta check complete:`, zoningData)

    return new Response(
      JSON.stringify({
        success: true,
        data: {
          ...zoningData,
          cached: false
        }
      }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      }
    )

  } catch (error) {
    console.error('❌ Error checking PA Malta zoning:', error)
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'Failed to check PA Malta zoning'
      }),
      {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        }
      }
    )
  }
})

/**
 * Check if coordinates are within Urban Conservation Area (UCA)
 * CORRECTED: Using proper INSPIRE layer names for Malta
 */
async function checkUCA(lat: number, lng: number) {
  try {
    // Corrected layer name based on Malta INSPIRE standards
    const url = `https://msdi.data.gov.mt/geoserver/msdi/wfs?` +
      `service=WFS&` +
      `version=2.0.0&` +
      `request=GetFeature&` +
      `typeName=msdi:UCA&` +  // CORRECTED: Standard INSPIRE layer name
      `outputFormat=application/json&` +
      `cql_filter=INTERSECTS(geom,POINT(${lng} ${lat}))`  // CORRECTED: Standard geometry field name

    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000) // Increased timeout
    })

    if (!response.ok) {
      console.warn(`UCA check failed: ${response.status}`)
      return { found: false }
    }

    const data = await response.json()

    if (data.features && data.features.length > 0) {
      return {
        found: true,
        name: data.features[0].properties?.name ||
              data.features[0].properties?.zone_name ||
              data.features[0].properties?.uca_name ||
              'Urban Conservation Area'
      }
    }

    return { found: false }
  } catch (error) {
    console.warn('UCA check error:', error.message)
    return { found: false }
  }
}

/**
 * Check if coordinates are within Area of Archaeological Importance (ACA)
 * CORRECTED: Using proper INSPIRE layer names for Malta
 */
async function checkACA(lat: number, lng: number) {
  try {
    const url = `https://msdi.data.gov.mt/geoserver/msdi/wfs?` +
      `service=WFS&` +
      `version=2.0.0&` +
      `request=GetFeature&` +
      `typeName=msdi:ACA&` +  // CORRECTED: Standard INSPIRE layer name
      `outputFormat=application/json&` +
      `cql_filter=INTERSECTS(geom,POINT(${lng} ${lat}))`  // CORRECTED: Standard geometry field name

    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000)
    })

    if (!response.ok) {
      console.warn(`ACA check failed: ${response.status}`)
      return { found: false }
    }

    const data = await response.json()

    if (data.features && data.features.length > 0) {
      return {
        found: true,
        name: data.features[0].properties?.name ||
              data.features[0].properties?.zone_name ||
              data.features[0].properties?.aca_name ||
              'Area of Archaeological Importance'
      }
    }

    return { found: false }
  } catch (error) {
    console.warn('ACA check error:', error.message)
    return { found: false }
  }
}

/**
 * Check proximity to scheduled properties
 * CORRECTED: Using proper INSPIRE layer names and distance calculation
 */
async function checkScheduledProperties(lat: number, lng: number) {
  try {
    // Check within 50m buffer using proper INSPIRE syntax
    const url = `https://msdi.data.gov.mt/geoserver/msdi/wfs?` +
      `service=WFS&` +
      `version=2.0.0&` +
      `request=GetFeature&` +
      `typeName=msdi:Scheduled_Property&` +  // CORRECTED: Standard INSPIRE layer name
      `outputFormat=application/json&` +
      `cql_filter=DWITHIN(geom,POINT(${lng} ${lat}),50,meters)`  // CORRECTED: Proper distance filter

    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000)
    })

    if (!response.ok) {
      console.warn(`Scheduled properties check failed: ${response.status}`)
      return { found: false }
    }

    const data = await response.json()

    if (data.features && data.features.length > 0) {
      // Calculate actual distance from coordinates
      const feature = data.features[0]
      const distance = calculateDistance(lat, lng, feature.geometry.coordinates[1], feature.geometry.coordinates[0])

      return {
        found: true,
        distance: Math.round(distance)
      }
    }

    return { found: false }
  } catch (error) {
    console.warn('Scheduled properties check error:', error.message)
    return { found: false }
  }
}

/**
 * Check development zone
 * CORRECTED: Using proper INSPIRE layer names for Malta
 */
async function checkDevelopmentZone(lat: number, lng: number) {
  try {
    const url = `https://msdi.data.gov.mt/geoserver/msdi/wfs?` +
      `service=WFS&` +
      `version=2.0.0&` +
      `request=GetFeature&` +
      `typeName=msdi:Development_Zone&` +  // CORRECTED: Standard INSPIRE layer name
      `outputFormat=application/json&` +
      `cql_filter=INTERSECTS(geom,POINT(${lng} ${lat}))`  // CORRECTED: Standard geometry field name

    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' },
      signal: AbortSignal.timeout(8000)
    })

    if (!response.ok) {
      console.warn(`Development zone check failed: ${response.status}`)
      return { zone: 'Unknown' }
    }

    const data = await response.json()

    if (data.features && data.features.length > 0) {
      const props = data.features[0].properties
      return {
        zone: props?.zone_type || props?.zone_name || props?.development_zone || 'Development Zone',
        description: props?.description || props?.zone_description || '',
        height_limit: props?.height_limit || props?.max_height || props?.building_height
      }
    }

    return { zone: 'Unknown' }
  } catch (error) {
    console.warn('Development zone check error:', error.message)
    return { zone: 'Unknown' }
  }
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371e3 // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180
  const φ2 = lat2 * Math.PI / 180
  const Δφ = (lat2 - lat1) * Math.PI / 180
  const Δλ = (lng2 - lng1) * Math.PI / 180

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))

  return R * c // Distance in meters
}

/**
 * Compile list of special permits required
 * ENHANCED: More comprehensive permit logic
 */
function compileSpecialPermits(uca: any, aca: any, scheduled: any, zone: any): string[] {
  const permits: string[] = []

  if (uca.found) {
    permits.push('Special Planning Permission Required - Urban Conservation Area')
    permits.push('Heritage Impact Assessment Required')
    permits.push('Superintendence of Cultural Heritage Consultation')
  }

  if (aca.found) {
    permits.push('Archaeological Impact Assessment Required')
    permits.push('Archaeological Watching Brief Required')
    permits.push('Superintendence of Cultural Heritage Consultation')
  }

  if (scheduled.found) {
    permits.push('Scheduled Property Impact Assessment')
    permits.push('Heritage Consultant Report Required')
    if (scheduled.distance && scheduled.distance < 25) {
      permits.push('Enhanced Heritage Impact Assessment Required')
    }
  }

  if (zone.zone === 'ODZ' || zone.zone?.toLowerCase().includes('outside development')) {
    permits.push('ODZ Development Justification Required')
    permits.push('Environmental Impact Assessment Required')
  }

  if (zone.zone?.toLowerCase().includes('scheduled') || zone.zone?.toLowerCase().includes('protected')) {
    permits.push('Protected Area Development Permission Required')
  }

  if (zone.height_restriction && zone.height_restriction < 10) {
    permits.push('Height Restriction Exception Required')
  }

  return [...new Set(permits)] // Remove duplicates
}
