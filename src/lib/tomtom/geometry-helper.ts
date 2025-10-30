// Traffic Priority Scoring System - TomTom Geometry Helper
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: src/lib/tomtom/geometry-helper.ts

import * as turf from '@turf/turf';

/**
 * Creates a square polygon buffer around a bus stop coordinate.
 * This is used for TomTom Traffic Density API which requires area polygons.
 *
 * @param lat - Latitude of bus stop
 * @param lon - Longitude of bus stop
 * @param radiusMeters - Buffer radius in meters (default: 50)
 * @returns GeoJSON Polygon with 50m buffer around the point
 */
export function createBufferPolygon(
  lat: number,
  lon: number,
  radiusMeters: number = 50
): GeoJSON.Polygon {
  // Create a point at the bus stop location
  const point = turf.point([lon, lat]);

  // Create a square buffer (more predictable than circle for road analysis)
  // Convert meters to degrees (approximate conversion)
  const offsetDegrees = (radiusMeters / 111320) * 1.5; // 1.5x factor for square buffer

  // Create square polygon coordinates (clockwise)
  const coordinates: GeoJSON.Position[] = [
    [lon - offsetDegrees, lat - offsetDegrees], // SW corner
    [lon + offsetDegrees, lat - offsetDegrees], // SE corner
    [lon + offsetDegrees, lat + offsetDegrees], // NE corner
    [lon - offsetDegrees, lat + offsetDegrees], // NW corner
    [lon - offsetDegrees, lat - offsetDegrees], // Close the polygon
  ];

  return {
    type: 'Polygon',
    coordinates: [coordinates],
  };
}

/**
 * Creates a circular buffer around a bus stop coordinate.
 * Alternative to square buffer - may provide more natural coverage.
 *
 * @param lat - Latitude of bus stop
 * @param lon - Longitude of bus stop
 * @param radiusMeters - Buffer radius in meters (default: 50)
 * @returns GeoJSON Polygon approximating a circle
 */
export function createCircularBuffer(
  lat: number,
  lon: number,
  radiusMeters: number = 50
): GeoJSON.Polygon {
  // Create a point at the bus stop location
  const point = turf.point([lon, lat]);

  // Create a circle buffer
  const circle = turf.circle(point, radiusMeters / 1000, { // Convert to km for Turf.js
    steps: 16, // 16-sided polygon (good approximation of circle)
    units: 'kilometers'
  });

  return circle.geometry;
}

/**
 * Validates that coordinates are within valid ranges
 */
export function validateCoordinates(lat: number, lon: number): boolean {
  return (
    lat >= -90 && lat <= 90 &&
    lon >= -180 && lon <= 180
  );
}

/**
 * Calculates the distance between two coordinates using Haversine formula
 * Used for finding nearest road segment in results
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in kilometers
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in kilometers
}

/**
 * Converts distance from kilometers to meters
 */
export function kmToMeters(km: number): number {
  return km * 1000;
}

/**
 * Converts distance from meters to kilometers
 */
export function metersToKm(meters: number): number {
  return meters / 1000;
}

/**
 * Gets the Functional Road Class name from FRC value
 */
export function getFRCName(frc: number): string {
  const frcNames: Record<number, string> = {
    0: 'Motorway/Freeway',
    1: 'Major Road',
    2: 'Other Major Road',
    3: 'Secondary Road',
    4: 'Local Connecting Road',
    5: 'Local Road',
    6: 'Local Road',
    7: 'Local Road',
    8: 'Other Road',
  };

  return frcNames[frc] || 'Unknown';
}

/**
 * Validates that a GeoJSON Polygon is properly formatted
 */
export function validatePolygon(polygon: GeoJSON.Polygon): boolean {
  if (!polygon || polygon.type !== 'Polygon') {
    return false;
  }

  const coordinates = polygon.coordinates;
  if (!coordinates || !Array.isArray(coordinates) || coordinates.length === 0) {
    return false;
  }

  // Check that it's a valid polygon (closed ring)
  const ring = coordinates[0];
  if (!Array.isArray(ring) || ring.length < 4) {
    return false;
  }

  // Check that first and last coordinates are the same (closed)
  const first = ring[0];
  const last = ring[ring.length - 1];

  return (
    Array.isArray(first) && first.length === 2 &&
    Array.isArray(last) && last.length === 2 &&
    first[0] === last[0] && first[1] === last[1]
  );
}

/**
 * Calculates the area of a polygon in square meters
 * Useful for validating polygon size before sending to TomTom
 */
export function calculatePolygonArea(polygon: GeoJSON.Polygon): number {
  try {
    const turfPolygon = turf.polygon(polygon.coordinates);
    const area = turf.area(turfPolygon); // Area in square meters
    return area;
  } catch (error) {
    console.error('Error calculating polygon area:', error);
    return 0;
  }
}

/**
 * Ensures polygon area is within TomTom limits
 * TomTom Traffic Density API limits network size to 20000 km²
 */
export function validatePolygonSize(polygon: GeoJSON.Polygon): {
  valid: boolean;
  areaKm2: number;
  maxAllowedKm2: number;
} {
  const areaM2 = calculatePolygonArea(polygon);
  const areaKm2 = areaM2 / 1000000; // Convert to km²
  const maxAllowedKm2 = 20000; // TomTom limit

  return {
    valid: areaKm2 <= maxAllowedKm2,
    areaKm2,
    maxAllowedKm2,
  };
}

/**
 * Creates a buffer polygon optimized for TomTom Traffic Density API
 * Uses square buffer for consistent road segment capture
 */
export function createTomTomBuffer(
  lat: number,
  lon: number,
  options: {
    radiusMeters?: number;
    shape?: 'square' | 'circle';
  } = {}
): GeoJSON.Polygon {
  const { radiusMeters = 50, shape = 'square' } = options;

  // Validate coordinates
  if (!validateCoordinates(lat, lon)) {
    throw new Error(`Invalid coordinates: lat=${lat}, lon=${lon}`);
  }

  // Create buffer polygon
  const polygon = shape === 'circle'
    ? createCircularBuffer(lat, lon, radiusMeters)
    : createBufferPolygon(lat, lon, radiusMeters);

  // Validate polygon
  if (!validatePolygon(polygon)) {
    throw new Error('Generated polygon is invalid');
  }

  // Validate size
  const sizeValidation = validatePolygonSize(polygon);
  if (!sizeValidation.valid) {
    throw new Error(
      `Polygon area (${sizeValidation.areaKm2.toFixed(2)} km²) exceeds TomTom limit (${sizeValidation.maxAllowedKm2} km²)`
    );
  }

  return polygon;
}

/**
 * Converts a GeoJSON Polygon to TomTom API format
 * TomTom expects coordinates as [longitude, latitude] arrays
 */
export function formatPolygonForTomTom(polygon: GeoJSON.Polygon): number[][][] {
  // TomTom expects [[[lon, lat], [lon, lat], ...]]
  return polygon.coordinates.map(ring =>
    ring.map(coord => [coord[0], coord[1]]) // Ensure [lon, lat] order
  );
}

/**
 * Creates the complete geometry object for TomTom API requests
 */
export function createTomTomGeometry(
  lat: number,
  lon: number,
  options: {
    radiusMeters?: number;
    shape?: 'square' | 'circle';
  } = {}
): GeoJSON.Polygon {
  const polygon = createTomTomBuffer(lat, lon, options);

  // Additional validation for TomTom-specific requirements
  const coordinates = polygon.coordinates[0];
  if (coordinates.length > 100) {
    console.warn('Polygon has many coordinates, consider simplifying for API efficiency');
  }

  return polygon;
}
