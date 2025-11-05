/**
 * Overpass QL Query Builder
 * Constructs optimized queries for OpenStreetMap Overpass API
 */

export interface QueryOptions {
  latitude: number
  longitude: number
  radii: number[]
  timeout?: number
  includeRoads?: boolean
  includePOIs?: boolean
  includeBuildings?: boolean
  includeNaturalFeatures?: boolean
}

export function buildOverpassQuery(options: QueryOptions): string {
  const {
    latitude,
    longitude,
    radii,
    timeout = 60,
    includeRoads = true,
    includePOIs = true,
    includeBuildings = true,
    includeNaturalFeatures = true,
  } = options

  const maxRadius = Math.max(...radii)

  const queries: string[] = []

  // Roads and highways (for immediate context)
  if (includeRoads) {
    queries.push(`
    // Roads and highways
    way(around:${maxRadius},${latitude},${longitude})["highway"];
    `)
  }

  // Points of Interest
  if (includePOIs) {
    queries.push(`
    // Amenities (restaurants, cafes, banks, etc.)
    node(around:${maxRadius},${latitude},${longitude})["amenity"];
    way(around:${maxRadius},${latitude},${longitude})["amenity"];
    
    // Shops and retail
    node(around:${maxRadius},${latitude},${longitude})["shop"];
    way(around:${maxRadius},${latitude},${longitude})["shop"];
    
    // Tourism (hotels, attractions, etc.)
    node(around:${maxRadius},${latitude},${longitude})["tourism"];
    way(around:${maxRadius},${latitude},${longitude})["tourism"];
    
    // Leisure facilities
    node(around:${maxRadius},${latitude},${longitude})["leisure"];
    way(around:${maxRadius},${latitude},${longitude})["leisure"];
    
    // Public transport
    node(around:${maxRadius},${latitude},${longitude})["public_transport"];
    way(around:${maxRadius},${latitude},${longitude})["public_transport"];
    
    // Offices
    node(around:${maxRadius},${latitude},${longitude})["office"];
    way(around:${maxRadius},${latitude},${longitude})["office"];
    `)
  }

  // Buildings
  if (includeBuildings) {
    queries.push(`
    // Buildings
    way(around:${maxRadius},${latitude},${longitude})["building"];
    relation(around:${maxRadius},${latitude},${longitude})["building"];
    `)
  }

  // Natural features
  if (includeNaturalFeatures) {
    queries.push(`
    // Natural features (water, parks, beaches)
    way(around:${maxRadius},${latitude},${longitude})["natural"];
    way(around:${maxRadius},${latitude},${longitude})["leisure"="park"];
    way(around:${maxRadius},${latitude},${longitude})["leisure"="beach"];
    relation(around:${maxRadius},${latitude},${longitude})["natural"];
    `)
  }

  const fullQuery = `
[out:json][timeout:${timeout}];
(
  ${queries.join('\n')}
);
out body;
>;
out skel qt;
  `.trim()

  return fullQuery
}

/**
 * Build a focused query for road infrastructure only
 */
export function buildRoadQuery(latitude: number, longitude: number, radius: number = 100): string {
  return `
[out:json][timeout:30];
(
  way(around:${radius},${latitude},${longitude})["highway"];
  node(around:${radius},${latitude},${longitude})["highway"="traffic_signals"];
  node(around:${radius},${latitude},${longitude})["crossing"];
);
out body;
>;
out skel qt;
  `.trim()
}

/**
 * Build a focused query for POIs only
 */
export function buildPOIQuery(latitude: number, longitude: number, radii: number[]): string {
  const maxRadius = Math.max(...radii)
  
  return `
[out:json][timeout:45];
(
  node(around:${maxRadius},${latitude},${longitude})["amenity"];
  node(around:${maxRadius},${latitude},${longitude})["shop"];
  node(around:${maxRadius},${latitude},${longitude})["tourism"];
  node(around:${maxRadius},${latitude},${longitude})["leisure"];
  node(around:${maxRadius},${latitude},${longitude})["office"];
  way(around:${maxRadius},${latitude},${longitude})["amenity"];
  way(around:${maxRadius},${latitude},${longitude})["shop"];
  way(around:${maxRadius},${latitude},${longitude})["tourism"];
);
out body;
>;
out skel qt;
  `.trim()
}

/**
 * Validate query parameters
 */
export function validateQueryParams(latitude: number, longitude: number, radii: number[]): boolean {
  // Validate latitude
  if (latitude < -90 || latitude > 90) {
    throw new Error(`Invalid latitude: ${latitude}. Must be between -90 and 90.`)
  }

  // Validate longitude
  if (longitude < -180 || longitude > 180) {
    throw new Error(`Invalid longitude: ${longitude}. Must be between -180 and 180.`)
  }

  // Validate radii
  if (radii.length === 0) {
    throw new Error('At least one radius must be specified.')
  }

  for (const radius of radii) {
    if (radius <= 0 || radius > 5000) {
      throw new Error(`Invalid radius: ${radius}. Must be between 1 and 5000 meters.`)
    }
  }

  return true
}
