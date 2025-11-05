import { EnrichmentQuery, OverpassQueryOptions, DEFAULT_QUERY_OPTIONS, POI_CATEGORIES } from './types';

/**
 * Builds Overpass QL queries for OSM data enrichment
 */
export class OverpassQueryBuilder {
  private options: OverpassQueryOptions;

  constructor(options: Partial<OverpassQueryOptions> = {}) {
    this.options = { ...DEFAULT_QUERY_OPTIONS, ...options };
  }

  /**
   * Build a comprehensive enrichment query for a location
   */
  buildEnrichmentQuery(query: EnrichmentQuery): string {
    const { latitude, longitude, radius } = query;

    // Build query parts
    const settings = this.buildSettings();
    const poiQuery = this.buildPOIQuery(latitude, longitude, radius);
    const roadQuery = this.buildRoadQuery(latitude, longitude, radius);
    const landmarkQuery = this.buildLandmarkQuery(latitude, longitude, radius);
    const output = this.buildOutput();

    return `${settings}\n(\n${poiQuery}\n${roadQuery}\n${landmarkQuery}\n);\n${output}`;
  }

  /**
   * Build query settings (timeout, output format)
   */
  private buildSettings(): string {
    return `[out:${this.options.format}][timeout:${this.options.timeout}];`;
  }

  /**
   * Build POI query for all categories
   */
  private buildPOIQuery(lat: number, lon: number, radius: number): string {
    const queries: string[] = [];

    // Query each POI category
    Object.entries(POI_CATEGORIES).forEach(([key, values]) => {
      if (values && values.length > 0) {
        // Build regex pattern: ^(value1|value2|value3)$
        const valueList = values.join('|');
        queries.push(`  node["${key}"~"^(${valueList})$"](around:${radius},${lat},${lon});`);
        queries.push(`  way["${key}"~"^(${valueList})$"](around:${radius},${lat},${lon});`);
      }
    });

    return queries.join('\n');
  }

  /**
   * Build road/highway query
   */
  private buildRoadQuery(lat: number, lon: number, radius: number): string {
    return `  way["highway"](around:${radius},${lat},${lon});
  way["highway"]["name"](around:${radius},${lat},${lon});
  way["highway"]["maxspeed"](around:${radius},${lat},${lon});
  way["highway"]["lanes"](around:${radius},${lat},${lon});
  way["highway"]["sidewalk"](around:${radius},${lat},${lon});
  way["highway"]["lit"](around:${radius},${lat},${lon});`;
  }

  /**
   * Build landmark query (notable features)
   */
  private buildLandmarkQuery(lat: number, lon: number, radius: number): string {
    return `  node["historic"](around:${radius},${lat},${lon});
  way["historic"](around:${radius},${lat},${lon});
  node["tourism"="attraction"](around:${radius},${lat},${lon});
  way["tourism"="attraction"](around:${radius},${lat},${lon});
  node["natural"="coastline"](around:${radius * 2},${lat},${lon});
  way["natural"="coastline"](around:${radius * 2},${lat},${lon});`;
  }

  /**
   * Build output format
   */
  private buildOutput(): string {
    return 'out center;';
  }

  /**
   * Build a simple POI count query for a specific radius
   */
  buildPOICountQuery(lat: number, lon: number, radius: number, category?: string): string {
    const settings = this.buildSettings();
    
    let query = '';
    if (category) {
      // Query specific category
      const [key, value] = category.split(':');
      query = `  node["${key}"="${value}"](around:${radius},${lat},${lon});
  way["${key}"="${value}"](around:${radius},${lat},${lon});`;
    } else {
      // Query all POIs
      query = this.buildPOIQuery(lat, lon, radius);
    }

    return `${settings}\n(\n${query}\n);\nout count;`;
  }

  /**
   * Build a query to find nearest road
   */
  buildNearestRoadQuery(lat: number, lon: number, maxDistance: number = 100): string {
    const settings = this.buildSettings();
    return `${settings}
(
  way["highway"](around:${maxDistance},${lat},${lon});
);
out center;`;
  }

  /**
   * Build a query to find intersections near location
   */
  buildIntersectionQuery(lat: number, lon: number, radius: number): string {
    const settings = this.buildSettings();
    return `${settings}
(
  node["highway"="crossing"](around:${radius},${lat},${lon});
  node["highway"="traffic_signals"](around:${radius},${lat},${lon});
);
out;`;
  }

  /**
   * Build a query for administrative boundaries (locality, district)
   */
  buildAdminBoundaryQuery(lat: number, lon: number): string {
    const settings = this.buildSettings();
    return `${settings}
is_in(${lat},${lon})->.a;
area.a["admin_level"~"^(6|7|8|9|10)$"]["name"];
out tags;`;
  }

  /**
   * Build a custom query with specific tags
   */
  buildCustomQuery(
    lat: number,
    lon: number,
    radius: number,
    tags: Record<string, string>
  ): string {
    const settings = this.buildSettings();
    const tagQueries = Object.entries(tags)
      .map(([key, value]) => `  node["${key}"="${value}"](around:${radius},${lat},${lon});\n  way["${key}"="${value}"](around:${radius},${lat},${lon});`)
      .join('\n');

    return `${settings}\n(\n${tagQueries}\n);\nout center;`;
  }

  /**
   * Validate query parameters
   */
  static validateQuery(query: EnrichmentQuery): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (query.latitude < -90 || query.latitude > 90) {
      errors.push('Latitude must be between -90 and 90');
    }

    if (query.longitude < -180 || query.longitude > 180) {
      errors.push('Longitude must be between -180 and 180');
    }

    if (query.radius <= 0) {
      errors.push('Radius must be greater than 0');
    }

    if (query.radius > 10000) {
      errors.push('Radius must be less than 10000 meters (10km)');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }
}
