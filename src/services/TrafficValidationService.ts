// =====================================================
// TRAFFIC VALIDATION SERVICE
// =====================================================
// Cross-validates traffic estimates using correlation models
// Ensures data consistency across metrics
// =====================================================

import { supabase } from '@/integrations/supabase/client';

export interface ValidationResult {
  rule: string;
  passed: boolean;
  severity: 'error' | 'warning' | 'info';
  message: string;
  suggestion?: string;
  details?: any;
}

export interface TrafficMetrics {
  vehicular_traffic: number;
  pedestrian_footfall: number;
  daily_passengers: number;
}

export interface ValidationReport {
  busStopId: string;
  isValid: boolean;
  errors: ValidationResult[];
  warnings: ValidationResult[];
  info: ValidationResult[];
  overallConfidence: number;
}

/**
 * Traffic Validation Service
 * Implements 5 validation rules for traffic data consistency
 */
export class TrafficValidationService {
  
  /**
   * Validate all metrics for a bus stop
   */
  async validateBusStopMetrics(
    busStopId: string,
    metrics: TrafficMetrics,
    locality: string,
    poiCount: number
  ): Promise<ValidationReport> {
    
    const validations: ValidationResult[] = [];
    
    // Rule 1: Bus-Pedestrian ratio check
    validations.push(
      await this.validateBusPedestrianRatio(
        metrics.daily_passengers,
        metrics.pedestrian_footfall,
        locality
      )
    );
    
    // Rule 2: Total traffic sanity check
    validations.push(
      this.validateTotalTraffic(
        metrics.vehicular_traffic,
        metrics.pedestrian_footfall,
        metrics.daily_passengers,
        locality
      )
    );
    
    // Rule 3: POI correlation check
    validations.push(
      this.validatePOICorrelation(
        poiCount,
        metrics.vehicular_traffic + metrics.pedestrian_footfall
      )
    );
    
    // Rule 4: Similar location comparison
    validations.push(
      await this.validateAgainstSimilar(busStopId, metrics, locality)
    );
    
    // Rule 5: Geographic gradient check
    validations.push(
      await this.validateGeographicGradient(busStopId, metrics)
    );
    
    // Categorize results
    const errors = validations.filter(v => !v.passed && v.severity === 'error');
    const warnings = validations.filter(v => !v.passed && v.severity === 'warning');
    const info = validations.filter(v => v.severity === 'info');
    
    // Calculate overall confidence
    const passedCount = validations.filter(v => v.passed).length;
    const overallConfidence = passedCount / validations.length;
    
    return {
      busStopId,
      isValid: errors.length === 0,
      errors,
      warnings,
      info,
      overallConfidence
    };
  }
  
  /**
   * Rule 1: Bus-Pedestrian Ratio Check
   * Validates that pedestrian count is proportional to bus passengers
   */
  private async validateBusPedestrianRatio(
    busPassengers: number,
    pedestrians: number,
    locality: string
  ): Promise<ValidationResult> {
    
    // Get expected ratio from locality config
    const { data: localityConfig } = await supabase
      .from('malta_locality_config')
      .select('pedestrian_ratio')
      .eq('locality_name', locality)
      .single();
    
    const expectedRatio = localityConfig?.pedestrian_ratio || 3.0;
    
    if (busPassengers === 0) {
      return {
        rule: 'bus_pedestrian_ratio',
        passed: true,
        severity: 'info',
        message: 'No bus passenger data available for ratio validation'
      };
    }
    
    const actualRatio = pedestrians / busPassengers;
    
    // Allow ±40% variance
    const minRatio = expectedRatio * 0.6;
    const maxRatio = expectedRatio * 1.4;
    
    if (actualRatio < minRatio) {
      return {
        rule: 'bus_pedestrian_ratio',
        passed: false,
        severity: 'warning',
        message: `Pedestrian count lower than expected. Ratio: ${actualRatio.toFixed(1)} (expected: ${expectedRatio.toFixed(1)})`,
        suggestion: 'Check if pedestrian data is underestimated or if area has low foot traffic',
        details: { actualRatio, expectedRatio, minRatio, maxRatio }
      };
    }
    
    if (actualRatio > maxRatio) {
      return {
        rule: 'bus_pedestrian_ratio',
        passed: false,
        severity: 'warning',
        message: `Pedestrian count higher than expected. Ratio: ${actualRatio.toFixed(1)} (expected: ${expectedRatio.toFixed(1)})`,
        suggestion: 'Area may have high non-bus pedestrian activity (shopping, tourism, etc.)',
        details: { actualRatio, expectedRatio, minRatio, maxRatio }
      };
    }
    
    return {
      rule: 'bus_pedestrian_ratio',
      passed: true,
      severity: 'info',
      message: `Bus-pedestrian ratio within expected range (${actualRatio.toFixed(1)})`
    };
  }
  
  /**
   * Rule 2: Total Traffic Sanity Check
   * Validates that total traffic is reasonable for the locality
   */
  private validateTotalTraffic(
    vehicular: number,
    pedestrians: number,
    busPassengers: number,
    locality: string
  ): ValidationResult {
    
    // Calculate traffic intensity score
    const trafficScore = 
      (busPassengers * 1.0) +
      (pedestrians * 0.5) +
      (vehicular / 100 * 2.0);
    
    // Expected ranges by locality type
    const expectedRanges: Record<string, {min: number, max: number}> = {
      'Valletta': { min: 1000, max: 5000 },
      'Sliema': { min: 800, max: 4000 },
      'St. Julian\'s': { min: 800, max: 4000 },
      'Birkirkara': { min: 500, max: 3000 },
      'Mosta': { min: 300, max: 2000 },
      'default': { min: 200, max: 2000 }
    };
    
    const range = expectedRanges[locality] || expectedRanges['default'];
    
    if (trafficScore < range.min) {
      return {
        rule: 'total_traffic_sanity',
        passed: false,
        severity: 'warning',
        message: `Traffic intensity low for ${locality} (score: ${Math.round(trafficScore)}, expected: ${range.min}-${range.max})`,
        suggestion: 'All traffic metrics may be underestimated',
        details: { trafficScore, expectedRange: range }
      };
    }
    
    if (trafficScore > range.max) {
      return {
        rule: 'total_traffic_sanity',
        passed: false,
        severity: 'info',
        message: `Traffic intensity very high (score: ${Math.round(trafficScore)}, expected: ${range.min}-${range.max})`,
        suggestion: 'Verify this is a major traffic hub or adjust estimates',
        details: { trafficScore, expectedRange: range }
      };
    }
    
    return {
      rule: 'total_traffic_sanity',
      passed: true,
      severity: 'info',
      message: `Traffic intensity within expected range for ${locality}`
    };
  }
  
  /**
   * Rule 3: POI-Traffic Correlation Check
   * Validates that traffic is proportional to POI count
   */
  private validatePOICorrelation(
    poiCount: number,
    totalTraffic: number
  ): ValidationResult {
    
    if (poiCount === 0) {
      return {
        rule: 'poi_traffic_correlation',
        passed: true,
        severity: 'info',
        message: 'No POI data available for correlation check'
      };
    }
    
    // Expected traffic per POI (rough baseline)
    const expectedTrafficPerPOI = 150;
    const expectedTotal = poiCount * expectedTrafficPerPOI;
    
    // Allow ±60% variance (POIs vary widely in impact)
    const minExpected = expectedTotal * 0.4;
    const maxExpected = expectedTotal * 1.6;
    
    if (totalTraffic < minExpected) {
      return {
        rule: 'poi_traffic_correlation',
        passed: false,
        severity: 'warning',
        message: `Traffic low for ${poiCount} POIs (expected ~${expectedTotal}, got ${totalTraffic})`,
        suggestion: 'POIs may be low-impact or traffic data underestimated',
        details: { poiCount, totalTraffic, expectedTotal }
      };
    }
    
    if (totalTraffic > maxExpected) {
      return {
        rule: 'poi_traffic_correlation',
        passed: false,
        severity: 'info',
        message: `Traffic very high for ${poiCount} POIs (expected ~${expectedTotal}, got ${totalTraffic})`,
        suggestion: 'Area may have high-impact POIs (mall, hospital, school) or major road',
        details: { poiCount, totalTraffic, expectedTotal }
      };
    }
    
    return {
      rule: 'poi_traffic_correlation',
      passed: true,
      severity: 'info',
      message: 'Traffic-POI correlation within expected range'
    };
  }
  
  /**
   * Rule 4: Similar Location Comparison
   * Compares metrics with similar bus stops
   */
  private async validateAgainstSimilar(
    busStopId: string,
    metrics: TrafficMetrics,
    locality: string
  ): Promise<ValidationResult> {
    
    // Find similar bus stops in same locality
    const { data: similarStops } = await supabase
      .from('traffic_impression_data')
      .select('daily_passengers, vehicular_traffic, pedestrian_footfall, stop_id')
      .neq('stop_id', busStopId)
      .not('daily_passengers', 'is', null)
      .not('vehicular_traffic', 'is', null)
      .limit(10);
    
    if (!similarStops || similarStops.length < 3) {
      return {
        rule: 'similar_location_comparison',
        passed: true,
        severity: 'info',
        message: 'Not enough similar locations for comparison'
      };
    }
    
    // Calculate averages
    const avgPassengers = similarStops.reduce((sum, s) => sum + (s.daily_passengers || 0), 0) / similarStops.length;
    const avgVehicles = similarStops.reduce((sum, s) => sum + (s.vehicular_traffic || 0), 0) / similarStops.length;
    const avgPedestrians = similarStops.reduce((sum, s) => sum + (s.pedestrian_footfall || 0), 0) / similarStops.length;
    
    // Check variances
    const passengerVariance = Math.abs(metrics.daily_passengers - avgPassengers) / avgPassengers;
    const vehicleVariance = Math.abs(metrics.vehicular_traffic - avgVehicles) / avgVehicles;
    
    const warnings: string[] = [];
    
    if (passengerVariance > 0.5) {
      warnings.push(`Bus passengers differ by ${(passengerVariance * 100).toFixed(0)}% from similar stops`);
    }
    
    if (vehicleVariance > 0.5) {
      warnings.push(`Vehicular traffic differs by ${(vehicleVariance * 100).toFixed(0)}% from similar stops`);
    }
    
    if (warnings.length > 0) {
      return {
        rule: 'similar_location_comparison',
        passed: false,
        severity: 'info',
        message: 'Metrics differ from similar locations',
        suggestion: 'Review if differences are justified by local context',
        details: { warnings, avgPassengers, avgVehicles, avgPedestrians }
      };
    }
    
    return {
      rule: 'similar_location_comparison',
      passed: true,
      severity: 'info',
      message: 'Metrics consistent with similar locations'
    };
  }
  
  /**
   * Rule 5: Geographic Gradient Check
   * Validates that traffic changes gradually with nearby stops
   */
  private async validateGeographicGradient(
    busStopId: string,
    metrics: TrafficMetrics
  ): Promise<ValidationResult> {
    
    // Get bus stop coordinates
    const { data: busStop } = await supabase
      .from('bus_stop_refs')
      .select('lat, lng')
      .eq('id', busStopId)
      .single();
    
    if (!busStop) {
      return {
        rule: 'geographic_gradient',
        passed: true,
        severity: 'info',
        message: 'Could not perform geographic gradient check'
      };
    }
    
    // Find nearby stops (within 500m)
    // Note: This is a simplified check. In production, use PostGIS for proper distance calculation
    const { data: nearbyStops } = await supabase
      .from('bus_stop_refs')
      .select('id, lat, lng, name')
      .neq('id', busStopId)
      .limit(20);
    
    if (!nearbyStops || nearbyStops.length === 0) {
      return {
        rule: 'geographic_gradient',
        passed: true,
        severity: 'info',
        message: 'No nearby stops for gradient check'
      };
    }
    
    // Filter to stops within 500m (rough calculation)
    const nearby = nearbyStops.filter(stop => {
      const latDiff = Math.abs(stop.lat - busStop.lat);
      const lngDiff = Math.abs(stop.lng - busStop.lng);
      const distance = Math.sqrt(latDiff * latDiff + lngDiff * lngDiff) * 111000; // Rough meters
      return distance < 500;
    });
    
    if (nearby.length === 0) {
      return {
        rule: 'geographic_gradient',
        passed: true,
        severity: 'info',
        message: 'No stops within 500m for gradient check'
      };
    }
    
    // Get traffic data for nearby stops
    const { data: nearbyTraffic } = await supabase
      .from('traffic_impression_data')
      .select('stop_id, vehicular_traffic')
      .in('stop_id', nearby.map(s => s.id))
      .not('vehicular_traffic', 'is', null);
    
    if (!nearbyTraffic || nearbyTraffic.length === 0) {
      return {
        rule: 'geographic_gradient',
        passed: true,
        severity: 'info',
        message: 'No traffic data for nearby stops'
      };
    }
    
    // Check for dramatic differences
    const avgNearbyTraffic = nearbyTraffic.reduce((sum, t) => sum + (t.vehicular_traffic || 0), 0) / nearbyTraffic.length;
    const difference = Math.abs(metrics.vehicular_traffic - avgNearbyTraffic) / avgNearbyTraffic;
    
    if (difference > 1.0) { // More than 100% difference
      return {
        rule: 'geographic_gradient',
        passed: false,
        severity: 'warning',
        message: `Traffic differs significantly from nearby stops (${(difference * 100).toFixed(0)}% difference)`,
        suggestion: 'Check if there are major road differences or one-way systems',
        details: { avgNearbyTraffic, currentTraffic: metrics.vehicular_traffic }
      };
    }
    
    return {
      rule: 'geographic_gradient',
      passed: true,
      severity: 'info',
      message: 'Traffic consistent with nearby stops'
    };
  }
}
