// OSM Enrichment Library
// Main exports for OpenStreetMap data enrichment

export { OSMEnrichmentClient, osmClient } from './enrichment-client';
export { OverpassQueryBuilder } from './query-builder';
export { OverpassResultParser } from './result-parser';
export { CacheManager } from './cache-manager';
export * from './scoring-engine';
export * from './classification';

export type {
  OSMNode,
  OSMWay,
  OSMRelation,
  OSMElement,
  OverpassResponse,
  POICategory,
  EnrichmentQuery,
  POICounts,
  RoadInfo,
  EnrichmentResult,
  OverpassQueryOptions,
  CacheEntry,
  RateLimitConfig
} from './types';

export { POI_CATEGORIES, DEFAULT_QUERY_OPTIONS, DEFAULT_RATE_LIMIT } from './types';
