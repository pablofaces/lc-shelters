// OpenStreetMap Overpass API Types

export interface OSMNode {
  type: 'node';
  id: number;
  lat: number;
  lon: number;
  tags?: Record<string, string>;
}

export interface OSMWay {
  type: 'way';
  id: number;
  nodes: number[];
  tags?: Record<string, string>;
  center?: {
    lat: number;
    lon: number;
  };
}

export interface OSMRelation {
  type: 'relation';
  id: number;
  members: Array<{
    type: 'node' | 'way' | 'relation';
    ref: number;
    role: string;
  }>;
  tags?: Record<string, string>;
}

export type OSMElement = OSMNode | OSMWay | OSMRelation;

export interface OverpassResponse {
  version: number;
  generator: string;
  osm3s: {
    timestamp_osm_base: string;
    copyright: string;
  };
  elements: OSMElement[];
}

export interface POICategory {
  amenity?: string[];
  shop?: string[];
  tourism?: string[];
  leisure?: string[];
  office?: string[];
  public_transport?: string[];
  highway?: string[];
  building?: string[];
}

export const POI_CATEGORIES: POICategory = {
  amenity: [
    'restaurant', 'cafe', 'bar', 'pub', 'fast_food',
    'bank', 'atm', 'pharmacy', 'hospital', 'clinic',
    'school', 'university', 'library', 'post_office',
    'police', 'fire_station', 'parking', 'fuel',
    'place_of_worship', 'theatre', 'cinema'
  ],
  shop: [
    'supermarket', 'convenience', 'clothes', 'shoes',
    'bakery', 'butcher', 'electronics', 'furniture',
    'jewelry', 'mall', 'department_store'
  ],
  tourism: [
    'hotel', 'hostel', 'guest_house', 'museum',
    'attraction', 'viewpoint', 'information'
  ],
  leisure: [
    'park', 'playground', 'sports_centre', 'stadium',
    'swimming_pool', 'fitness_centre', 'garden'
  ],
  office: [
    'company', 'government', 'lawyer', 'estate_agent',
    'insurance', 'travel_agent'
  ],
  public_transport: [
    'station', 'stop_position', 'platform', 'stop_area'
  ],
  highway: [
    'bus_stop', 'crossing', 'traffic_signals'
  ],
  building: [
    'commercial', 'retail', 'office', 'hotel',
    'apartments', 'house', 'school', 'hospital'
  ]
};

export interface EnrichmentQuery {
  latitude: number;
  longitude: number;
  radius: number; // meters
  categories?: string[]; // Filter specific POI categories
}

export interface POICounts {
  [category: string]: number;
}

export interface RoadInfo {
  name?: string;
  type?: string; // highway type (primary, secondary, residential, etc.)
  speed_limit?: number;
  lanes?: number;
  has_sidewalk?: boolean;
  has_lighting?: boolean;
}

export interface EnrichmentResult {
  query: EnrichmentQuery;
  timestamp: string;
  raw_response: OverpassResponse;
  poi_counts_50m: POICounts;
  poi_counts_100m: POICounts;
  poi_counts_250m: POICounts;
  poi_counts_500m: POICounts;
  road_info?: RoadInfo;
  nearest_intersection_distance?: number;
  distance_to_coast?: number;
  nearest_landmark?: string;
  locality?: string;
  district?: string;
  completeness_score: number; // 0-1 score of data quality
}

export interface OverpassQueryOptions {
  timeout?: number; // seconds
  maxsize?: number; // bytes
  format?: 'json' | 'xml';
}

export const DEFAULT_QUERY_OPTIONS: OverpassQueryOptions = {
  timeout: 180,
  maxsize: 536870912, // 512MB
  format: 'json'
};

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  expiresAt: number;
}

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerDay: number;
  minDelayMs: number; // Minimum delay between requests
}

export const DEFAULT_RATE_LIMIT: RateLimitConfig = {
  requestsPerMinute: 60,
  requestsPerDay: 10000,
  minDelayMs: 1000 // 1 second between requests
};
