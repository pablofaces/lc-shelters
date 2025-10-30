// Traffic Priority Scoring System - TomTom Result Parser
// Phase 2: TomTom Bulk Import (Week 3-4)
// File: src/lib/tomtom/result-parser.ts

import {
  TomTomTrafficDensityResult,
  SiteTrafficData,
  CreateSiteTrafficData,
} from '@/domain/entities/traffic-priority';
import { calculateDistance, getFRCName } from './geometry-helper';

/**
 * Parses TomTom Traffic Density API results and extracts traffic data for a bus stop
 */
export class TomTomResultParser {
  /**
   * Parses complete TomTom results for a bus stop location
   */
  static parseTrafficData(
    result: TomTomTrafficDensityResult,
    busStopLat: number,
    busStopLon: number,
    options: {
      quarter?: string;
      isBaseline?: boolean;
      isCurrent?: boolean;
      confidenceScore?: number;
    } = {}
  ): CreateSiteTrafficData {
    const segments = result.network.segmentResults;

    if (!segments || segments.length === 0) {
      throw new Error('No road segments found in TomTom results');
    }

    // Find the road segment closest to the bus stop
    const nearestSegment = this.findNearestSegment(segments, busStopLat, busStopLon);

    if (!nearestSegment) {
      throw new Error('Could not find a suitable road segment near the bus stop');
    }

    // Extract traffic data from the nearest segment
    const trafficData = this.extractTrafficData(nearestSegment.segment, nearestSegment.distance);

    // Apply options
    const {
      quarter = 'Q4_2024',
      isBaseline = true,
      isCurrent = true,
      confidenceScore = this.calculateConfidenceScore(nearestSegment.distance, segments.length),
    } = options;

    return {
      ...trafficData,
      quarter,
      is_baseline: isBaseline,
      is_current: isCurrent,
      data_source: 'tomtom',
      confidence_score: confidenceScore,
    };
  }

  /**
   * Finds the road segment closest to the bus stop coordinates
   */
  private static findNearestSegment(
    segments: TomTomTrafficDensityResult['network']['segmentResults'],
    busStopLat: number,
    busStopLon: number
  ): { segment: TomTomTrafficDensityResult['network']['segmentResults'][0]; distance: number } | null {
    let nearest: TomTomTrafficDensityResult['network']['segmentResults'][0] | null = null;
    let minDistance = Infinity;

    for (const segment of segments) {
      if (!segment.shape || segment.shape.length === 0) {
        continue; // Skip segments without geometry
      }

      // Calculate distance from bus stop to segment midpoint
      const midpoint = this.calculateSegmentMidpoint(segment.shape);
      const distance = calculateDistance(busStopLat, busStopLon, midpoint.lat, midpoint.lon);

      // Find the closest segment
      if (distance < minDistance) {
        minDistance = distance;
        nearest = segment;
      }
    }

    return nearest ? { segment: nearest, distance: minDistance } : null;
  }

  /**
   * Calculates the midpoint of a road segment
   */
  private static calculateSegmentMidpoint(shape: number[][]): { lat: number; lon: number } {
    if (shape.length === 0) {
      throw new Error('Cannot calculate midpoint of empty shape');
    }

    // Use the middle point of the segment
    const midIndex = Math.floor(shape.length / 2);
    const [lon, lat] = shape[midIndex];

    return { lat, lon };
  }

  /**
   * Extracts traffic data from a TomTom segment
   */
  private static extractTrafficData(
    segment: TomTomTrafficDensityResult['network']['segmentResults'][0],
    distanceFromBusStop: number
  ): Omit<CreateSiteTrafficData, 'site_id' | 'quarter' | 'is_baseline' | 'is_current' | 'data_source' | 'confidence_score'> {
    // Extract basic road information
    const functionalRoadClass = segment.frc;
    const roadClassName = getFRCName(functionalRoadClass);
    const streetName = segment.streetName || 'Unknown';
    const speedLimit = segment.speedLimit || null;
    const segmentLength = segment.distance || null;

    // Convert segment shape to GeoJSON LineString
    const segmentShape: GeoJSON.LineString = {
      type: 'LineString',
      coordinates: segment.shape.map(([lon, lat]) => [lon, lat]),
    };

    // Calculate total probe count (traffic volume)
    const totalProbeCount = this.calculateTotalProbeCount(segment.segmentProbeCounts);

    // Calculate average daily traffic
    // TomTom provides data for a date range, we need to calculate daily average
    const averageDailyTraffic = totalProbeCount > 0 ? Math.round(totalProbeCount / 92) : 0; // Assuming ~92 days in quarter

    return {
      functional_road_class: functionalRoadClass,
      road_class_name: roadClassName,
      street_name: streetName,
      speed_limit: speedLimit,
      segment_length: segmentLength,
      segment_shape: segmentShape,
      total_probe_count: totalProbeCount,
      average_daily_traffic: averageDailyTraffic,
      // hourly_traffic can be added later if we parse time-specific data
    };
  }

  /**
   * Calculates total probe count from all time sets and date ranges
   */
  private static calculateTotalProbeCount(
    segmentProbeCounts: TomTomTrafficDensityResult['network']['segmentResults'][0]['segmentProbeCounts']
  ): number {
    return segmentProbeCounts.reduce((total, count) => {
      return total + (count.probeCount || 0);
    }, 0);
  }

  /**
   * Calculates a confidence score based on distance and data quality
   */
  private static calculateConfidenceScore(distance: number, totalSegments: number): number {
    // Base confidence starts at 0.9 for good data
    let confidence = 0.9;

    // Reduce confidence if segment is far from bus stop
    if (distance > 0.1) { // More than 100m away
      confidence -= 0.2;
    } else if (distance > 0.05) { // More than 50m away
      confidence -= 0.1;
    }

    // Reduce confidence if many segments (less specific)
    if (totalSegments > 5) {
      confidence -= 0.1;
    }

    // Ensure confidence stays within bounds
    return Math.max(0.1, Math.min(1.0, confidence));
  }

  /**
   * Validates TomTom result structure
   */
  static validateResult(result: TomTomTrafficDensityResult): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (!result.network) {
      errors.push('Missing network data');
    } else if (!result.network.segmentResults) {
      errors.push('Missing segment results');
    } else if (result.network.segmentResults.length === 0) {
      errors.push('No road segments found');
    } else {
      // Validate individual segments
      result.network.segmentResults.forEach((segment, index) => {
        if (!segment.shape || segment.shape.length === 0) {
          errors.push(`Segment ${index} has no geometry`);
        }
        if (typeof segment.frc !== 'number' || segment.frc < 0 || segment.frc > 8) {
          errors.push(`Segment ${index} has invalid FRC: ${segment.frc}`);
        }
        if (!segment.segmentProbeCounts || segment.segmentProbeCounts.length === 0) {
          errors.push(`Segment ${index} has no probe count data`);
        }
      });
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Extracts all segments within a certain distance for analysis
   */
  static getNearbySegments(
    result: TomTomTrafficDensityResult,
    busStopLat: number,
    busStopLon: number,
    maxDistance: number = 0.2 // 200m
  ): Array<{
    segment: TomTomTrafficDensityResult['network']['segmentResults'][0];
    distance: number;
    traffic: number;
  }> {
    const segments = result.network.segmentResults;
    const nearby: Array<{
      segment: TomTomTrafficDensityResult['network']['segmentResults'][0];
      distance: number;
      traffic: number;
    }> = [];

    for (const segment of segments) {
      if (!segment.shape || segment.shape.length === 0) continue;

      const midpoint = this.calculateSegmentMidpoint(segment.shape);
      const distance = calculateDistance(busStopLat, busStopLon, midpoint.lat, midpoint.lon);

      if (distance <= maxDistance) {
        const traffic = this.calculateTotalProbeCount(segment.segmentProbeCounts);
        nearby.push({ segment, distance, traffic });
      }
    }

    // Sort by distance (closest first)
    return nearby.sort((a, b) => a.distance - b.distance);
  }

  /**
   * Analyzes road network around a bus stop
   */
  static analyzeRoadNetwork(
    result: TomTomTrafficDensityResult,
    busStopLat: number,
    busStopLon: number
  ): {
    totalSegments: number;
    nearbySegments: number;
    roadClasses: Record<number, number>;
    averageTraffic: number;
    nearestSegmentDistance: number;
  } {
    const segments = result.network.segmentResults;
    const nearbySegments = this.getNearbySegments(result, busStopLat, busStopLon, 0.2);

    const roadClasses: Record<number, number> = {};
    let totalTraffic = 0;

    segments.forEach(segment => {
      // Count road classes
      const frc = segment.frc;
      roadClasses[frc] = (roadClasses[frc] || 0) + 1;

      // Sum traffic
      totalTraffic += this.calculateTotalProbeCount(segment.segmentProbeCounts);
    });

    const averageTraffic = segments.length > 0 ? totalTraffic / segments.length : 0;
    const nearestSegmentDistance = nearbySegments.length > 0 ? nearbySegments[0].distance : Infinity;

    return {
      totalSegments: segments.length,
      nearbySegments: nearbySegments.length,
      roadClasses,
      averageTraffic: Math.round(averageTraffic),
      nearestSegmentDistance,
    };
  }

  /**
   * Creates a summary of TomTom results for logging/debugging
   */
  static createResultSummary(
    result: TomTomTrafficDensityResult,
    busStopLat: number,
    busStopLon: number
  ): {
    segmentCount: number;
    dateRange?: string;
    analysis: ReturnType<typeof TomTomResultParser.analyzeRoadNetwork>;
  } {
    const analysis = this.analyzeRoadNetwork(result, busStopLat, busStopLon);

    return {
      segmentCount: result.network.segmentResults.length,
      analysis,
    };
  }
}

// Export singleton instance
export const tomTomResultParser = new TomTomResultParser();
