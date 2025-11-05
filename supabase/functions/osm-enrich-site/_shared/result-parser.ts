import type { OSMResponse, OSMElement, ParsedOSMData, POICounts, RoadData } from './types.ts'

/**
 * Parse OpenStreetMap response and extract structured data
 */
export function parseOSMResponse(
  osmData: OSMResponse,
  centerLat: number,
  centerLng: number,
  radii: number[] = [50, 100, 250, 500]
): ParsedOSMData {
  const elements = osmData.elements || []

  // Initialize POI counts for each radius
  const poiCounts = {
    radius50m: initializePOICounts(),
    radius100m: initializePOICounts(),
    radius250m: initializePOICounts(),
    radius500m: initializePOICounts(),
  }

  // Extract road data
  const roadData = extractRoadData(elements, centerLat, centerLng)

  // Count buildings
  const buildings = countBuildings(elements)

  // Count amenities
  const amenities = countAmenities(elements)

  // Extract natural features
  const naturalFeatures = extractNaturalFeatures(elements, centerLat, centerLng)

  // Count POIs by radius
  for (const element of elements) {
    if (!element.lat || !element.lon) continue

    const distance = calculateDistance(centerLat, centerLng, element.lat, element.lon)
    const tags = element.tags || {}

    // Categorize and count POIs
    const category = categorizePOI(tags)
    if (!category) continue

    if (distance <= 50) incrementPOICount(poiCounts.radius50m, category)
    if (distance <= 100) incrementPOICount(poiCounts.radius100m, category)
    if (distance <= 250) incrementPOICount(poiCounts.radius250m, category)
    if (distance <= 500) incrementPOICount(poiCounts.radius500m, category)
  }

  // Calculate completeness score
  const completenessScore = calculateCompletenessScore({
    poiCounts: poiCounts.radius250m,
    roadData,
    buildings,
    amenities,
  })

  return {
    poiCounts,
    roadData,
    buildings,
    amenities,
    naturalFeatures,
    completenessScore,
  }
}

function initializePOICounts(): POICounts {
  return {
    hotels: 0,
    restaurants: 0,
    cafes: 0,
    retail: 0,
    banks: 0,
    schools: 0,
    healthcare: 0,
    entertainment: 0,
    offices: 0,
    parking: 0,
    transit: 0,
  }
}

function extractRoadData(elements: OSMElement[], lat: number, lng: number): RoadData {
  let roadName: string | null = null
  let roadType: string | null = null
  let speedLimit: number | null = null
  let lanes: number | null = null
  let hasSidewalk = false
  let hasLighting = false
  let hasCycleLane = false
  let surfaceType: string | null = null
  let nearestIntersectionDistance: number | null = null
  let nearestRoadDistance = Infinity

  for (const element of elements) {
    const tags = element.tags || {}

    if (tags.highway) {
      // Calculate distance to road
      const elementLat = element.lat || (element.nodes ? 0 : 0)
      const elementLng = element.lon || (element.nodes ? 0 : 0)
      
      if (elementLat && elementLng) {
        const distance = calculateDistance(lat, lng, elementLat, elementLng)
        
        if (distance < nearestRoadDistance) {
          nearestRoadDistance = distance
          roadName = tags.name || null
          roadType = tags.highway
          speedLimit = tags.maxspeed ? parseInt(tags.maxspeed.replace(/[^0-9]/g, '')) : null
          lanes = tags.lanes ? parseInt(tags.lanes) : null
          hasSidewalk = tags.sidewalk === 'yes' || tags.sidewalk === 'both' || tags.sidewalk === 'left' || tags.sidewalk === 'right'
          hasLighting = tags.lit === 'yes'
          hasCycleLane = tags.cycleway === 'lane' || tags.cycleway === 'track' || tags['cycleway:both'] === 'lane'
          surfaceType = tags.surface || null
        }
      }
    }

    // Find nearest intersection
    if (tags.highway === 'traffic_signals' || tags.crossing) {
      const elementLat = element.lat || 0
      const elementLng = element.lon || 0
      
      if (elementLat && elementLng) {
        const distance = calculateDistance(lat, lng, elementLat, elementLng)
        if (!nearestIntersectionDistance || distance < nearestIntersectionDistance) {
          nearestIntersectionDistance = distance
        }
      }
    }
  }

  return {
    roadName,
    roadType,
    speedLimit,
    lanes,
    hasSidewalk,
    hasLighting,
    hasCycleLane,
    surfaceType,
    nearestIntersectionDistance,
  }
}

function countBuildings(elements: OSMElement[]) {
  let total = 0
  let residential = 0
  let commercial = 0
  let industrial = 0

  for (const element of elements) {
    const tags = element.tags || {}
    
    if (tags.building) {
      total++
      
      if (tags.building === 'residential' || tags.building === 'house' || tags.building === 'apartments') {
        residential++
      } else if (tags.building === 'commercial' || tags.building === 'retail' || tags.building === 'office') {
        commercial++
      } else if (tags.building === 'industrial' || tags.building === 'warehouse') {
        industrial++
      }
    }
  }

  return { total, residential, commercial, industrial }
}

function countAmenities(elements: OSMElement[]) {
  const byType: Record<string, number> = {}
  let total = 0

  for (const element of elements) {
    const tags = element.tags || {}
    
    if (tags.amenity) {
      total++
      byType[tags.amenity] = (byType[tags.amenity] || 0) + 1
    }
  }

  return { total, byType }
}

function extractNaturalFeatures(elements: OSMElement[], lat: number, lng: number) {
  let distanceToCoast: number | null = null
  let distanceToWater: number | null = null
  let parks = 0
  let beaches = 0

  for (const element of elements) {
    const tags = element.tags || {}
    
    // Count parks
    if (tags.leisure === 'park') {
      parks++
    }
    
    // Count beaches
    if (tags.leisure === 'beach' || tags.natural === 'beach') {
      beaches++
    }
    
    // Calculate distance to water
    if (tags.natural === 'water' || tags.natural === 'coastline') {
      const elementLat = element.lat || 0
      const elementLng = element.lon || 0
      
      if (elementLat && elementLng) {
        const distance = calculateDistance(lat, lng, elementLat, elementLng)
        
        if (tags.natural === 'coastline') {
          if (!distanceToCoast || distance < distanceToCoast) {
            distanceToCoast = distance
          }
        }
        
        if (!distanceToWater || distance < distanceToWater) {
          distanceToWater = distance
        }
      }
    }
  }

  return {
    distanceToCoast,
    distanceToWater,
    parks,
    beaches,
  }
}

function categorizePOI(tags: Record<string, string>): string | null {
  // Hotels
  if (tags.tourism === 'hotel' || tags.tourism === 'hostel' || tags.tourism === 'guest_house') {
    return 'hotels'
  }
  
  // Restaurants
  if (tags.amenity === 'restaurant' || tags.amenity === 'fast_food') {
    return 'restaurants'
  }
  
  // Cafes
  if (tags.amenity === 'cafe' || tags.amenity === 'coffee_shop') {
    return 'cafes'
  }
  
  // Retail
  if (tags.shop) {
    return 'retail'
  }
  
  // Banks
  if (tags.amenity === 'bank' || tags.amenity === 'atm') {
    return 'banks'
  }
  
  // Schools
  if (tags.amenity === 'school' || tags.amenity === 'university' || tags.amenity === 'college') {
    return 'schools'
  }
  
  // Healthcare
  if (tags.amenity === 'hospital' || tags.amenity === 'clinic' || tags.amenity === 'doctors' || tags.amenity === 'pharmacy') {
    return 'healthcare'
  }
  
  // Entertainment
  if (tags.leisure === 'cinema' || tags.leisure === 'theatre' || tags.amenity === 'nightclub' || tags.amenity === 'bar' || tags.amenity === 'pub') {
    return 'entertainment'
  }
  
  // Offices
  if (tags.office) {
    return 'offices'
  }
  
  // Parking
  if (tags.amenity === 'parking') {
    return 'parking'
  }
  
  // Transit
  if (tags.public_transport || tags.amenity === 'bus_station') {
    return 'transit'
  }
  
  return null
}

function incrementPOICount(counts: POICounts, category: string) {
  if (category in counts) {
    counts[category]++
  }
}

function calculateCompletenessScore(data: {
  poiCounts: POICounts
  roadData: RoadData
  buildings: { total: number }
  amenities: { total: number }
}): number {
  let score = 0
  let maxScore = 100

  // Road data completeness (30 points)
  if (data.roadData.roadName) score += 10
  if (data.roadData.roadType) score += 10
  if (data.roadData.speedLimit) score += 5
  if (data.roadData.hasSidewalk !== null) score += 5

  // POI data completeness (40 points)
  const totalPOIs = Object.values(data.poiCounts).reduce((sum, count) => sum + count, 0)
  score += Math.min(40, totalPOIs * 2)

  // Building data (15 points)
  score += Math.min(15, data.buildings.total)

  // Amenity data (15 points)
  score += Math.min(15, data.amenities.total)

  return Math.round((score / maxScore) * 100) / 100
}

export function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3 // Earth radius in meters
  const φ1 = lat1 * Math.PI / 180
  const φ2 = lat2 * Math.PI / 180
  const Δφ = (lat2 - lat1) * Math.PI / 180
  const Δλ = (lon2 - lon1) * Math.PI / 180

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return R * c
}
