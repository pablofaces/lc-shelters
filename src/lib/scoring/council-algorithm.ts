// Traffic Priority Scoring System - Council Scoring Algorithm
// Phase 3: Dual Scoring Algorithm (Week 5)
// File: src/lib/scoring/council-algorithm.ts

import { ScoringResult, ScoringWeights } from '@/domain/entities/traffic-priority';
import { supabase } from '@/integrations/supabase/client';

/**
 * Council scoring algorithm - focuses on public service priorities
 * Weights are configurable and loaded from database
 */
export class CouncilScoringAlgorithm {
  private static weightsCache: ScoringWeights['council'] | null = null;
  private static cacheTimestamp: number = 0;
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Calculate council priority score for a site
   */
  static async calculateScore(siteData: {
    // Passenger data
    annual_bus_passengers?: number;
    bus_passengers_monthly?: number;

    // Location data
    latitude: number;
    longitude: number;

    // Traffic data (for accessibility scoring)
    functional_road_class?: number;
    average_daily_traffic?: number;

    // Site metadata
    site_code: string;
    site_name: string;
  }): Promise<ScoringResult> {
    const weights = await this.getWeights();

    // Component scores (0-1 scale)
    const busPassengerScore = this.calculateBusPassengerScore(siteData);
    const accessibilityScore = this.calculateAccessibilityScore(siteData);
    const serviceCoverageScore = this.calculateServiceCoverageScore(siteData);

    // Weighted overall score
    const overallScore = (
      busPassengerScore * weights.bus_passengers +
      accessibilityScore * weights.accessibility +
      serviceCoverageScore * weights.service_coverage
    );

    // Convert to tier (1-10, where 1 is highest priority)
    const priorityTier = this.scoreToTier(overallScore);

    return {
      overall_score: Math.round(overallScore * 1000) / 1000, // Round to 3 decimal places
      priority_tier: priorityTier,
      components: {
        bus_passengers: Math.round(busPassengerScore * 1000) / 1000,
        accessibility: Math.round(accessibilityScore * 1000) / 1000,
        service_coverage: Math.round(serviceCoverageScore * 1000) / 1000,
      }
    };
  }

  /**
   * Load weights from database with caching
   */
  private static async getWeights(): Promise<ScoringWeights['council']> {
    const now = Date.now();

    // Return cached weights if still valid
    if (this.weightsCache && (now - this.cacheTimestamp) < this.CACHE_DURATION) {
      return this.weightsCache;
    }

    try {
      const { data, error } = await supabase.rpc('get_scoring_weights', {
        algorithm_type_param: 'council'
      });

      if (error) throw error;

      // Convert array of objects to weights object
      const weights: ScoringWeights['council'] = {
        bus_passengers: 0.70,    // defaults
        accessibility: 0.15,
        service_coverage: 0.15
      };

      data.forEach((row: any) => {
        switch (row.weight_name) {
          case 'bus_passengers':
            weights.bus_passengers = parseFloat(row.weight_value);
            break;
          case 'accessibility':
            weights.accessibility = parseFloat(row.weight_value);
            break;
          case 'service_coverage':
            weights.service_coverage = parseFloat(row.weight_value);
            break;
        }
      });

      // Cache the weights
      this.weightsCache = weights;
      this.cacheTimestamp = now;

      return weights;

    } catch (error) {
      console.error('Failed to load Council scoring weights, using defaults:', error);

      // Return default weights on error
      const defaultWeights: ScoringWeights['council'] = {
        bus_passengers: 0.70,
        accessibility: 0.15,
        service_coverage: 0.15
      };

      this.weightsCache = defaultWeights;
      this.cacheTimestamp = now;

      return defaultWeights;
    }
  }

  /**
   * Calculate bus passenger score (configurable weight)
   * Based on annual passenger volume - higher volume = higher priority
   */
  private static calculateBusPassengerScore(siteData: {
    annual_bus_passengers?: number;
    bus_passengers_monthly?: number;
  }): number {
    // Use annual data if available, otherwise estimate from monthly
    let annualPassengers = siteData.annual_bus_passengers;

    if (!annualPassengers && siteData.bus_passengers_monthly) {
      annualPassengers = siteData.bus_passengers_monthly * 12;
    }

    if (!annualPassengers || annualPassengers <= 0) {
      return 0; // No passenger data = lowest priority
    }

    // Malta bus passenger ranges (estimated):
    // Low: < 50,000/year
    // Medium: 50,000 - 200,000/year
    // High: 200,000 - 500,000/year
    // Very High: > 500,000/year

    if (annualPassengers < 50000) {
      return 0.2; // Low priority
    } else if (annualPassengers < 200000) {
      return 0.5; // Medium priority
    } else if (annualPassengers < 500000) {
      return 0.8; // High priority
    } else {
      return 1.0; // Very high priority
    }
  }

  /**
   * Calculate accessibility score (configurable weight)
   * Based on road class and traffic volume - easier access = higher priority
   */
  private static calculateAccessibilityScore(siteData: {
    functional_road_class?: number;
    average_daily_traffic?: number;
  }): number {
    const frc = siteData.functional_road_class;
    const traffic = siteData.average_daily_traffic || 0;

    let roadClassScore = 0.5; // Default medium accessibility

    // Functional Road Class scoring (lower FRC = more important road = better accessibility)
    if (frc !== undefined) {
      if (frc <= 1) {
        roadClassScore = 1.0; // Motorway/Freeway - excellent accessibility
      } else if (frc <= 3) {
        roadClassScore = 0.8; // Major roads - very good accessibility
      } else if (frc <= 5) {
        roadClassScore = 0.6; // Secondary roads - good accessibility
      } else {
        roadClassScore = 0.3; // Local roads - limited accessibility
      }
    }

    // Traffic volume modifier (higher traffic = more people = better accessibility)
    let trafficModifier = 0.5; // Default

    if (traffic < 1000) {
      trafficModifier = 0.3; // Low traffic - harder to reach
    } else if (traffic < 5000) {
      trafficModifier = 0.6; // Medium traffic - reasonable access
    } else if (traffic < 15000) {
      trafficModifier = 0.8; // High traffic - good access
    } else {
      trafficModifier = 1.0; // Very high traffic - excellent access
    }

    // Combine road class and traffic (weighted average)
    return (roadClassScore * 0.7) + (trafficModifier * 0.3);
  }

  /**
   * Calculate service coverage score (configurable weight)
   * Based on geographic distribution to ensure broad coverage
   * This requires analyzing all sites together for percentile ranking
   */
  private static calculateServiceCoverageScore(siteData: {
    latitude: number;
    longitude: number;
  }): number {
    // For individual site scoring, return neutral score
    // This would be calculated by analyzing all sites together
    // to determine coverage gaps and prioritize underserved areas

    // For now, return 0.5 (neutral) - will be updated when processing all sites
    return 0.5;
  }

  /**
   * Convert overall score (0-1) to priority tier (1-10)
   * Tier 1 = highest priority (score closest to 1.0)
   */
  private static scoreToTier(score: number): number {
    // Define tier boundaries (percentiles)
    const tierBoundaries = [
      0.95, // Tier 1: Top 5% (scores 0.95-1.0)
      0.85, // Tier 2: Next 10% (scores 0.85-0.95)
      0.75, // Tier 3: Next 10% (scores 0.75-0.85)
      0.65, // Tier 4: Next 10% (scores 0.65-0.75)
      0.55, // Tier 5: Next 10% (scores 0.55-0.65)
      0.45, // Tier 6: Next 10% (scores 0.45-0.55)
      0.35, // Tier 7: Next 10% (scores 0.35-0.45)
      0.25, // Tier 8: Next 10% (scores 0.25-0.35)
      0.15, // Tier 9: Next 10% (scores 0.15-0.25)
      0.0   // Tier 10: Bottom 15% (scores 0.0-0.15)
    ];

    // Find which tier this score falls into
    for (let i = 0; i < tierBoundaries.length; i++) {
      if (score >= tierBoundaries[i]) {
        return i + 1; // Tier numbers start at 1
      }
    }

    return 10; // Default to lowest tier
  }

  /**
   * Calculate coverage scores for all sites together
   * This analyzes geographic distribution to prioritize underserved areas
   */
  static calculateCoverageScoresForAllSites(
    allSites: Array<{
      id: string;
      latitude: number;
      longitude: number;
      existingCoverage?: boolean; // Whether area already has shelters
    }>
  ): Map<string, number> {
    const coverageScores = new Map<string, number>();

    // For each site, calculate how underserved its area is
    allSites.forEach(site => {
      let coverageScore = 0.5; // Default neutral score

      // Check distance to nearest existing shelter (simplified)
      const nearestDistance = this.findNearestExistingShelter(site, allSites);

      if (nearestDistance > 2000) { // More than 2km from existing shelter
        coverageScore = 0.9; // High priority - underserved area
      } else if (nearestDistance > 1000) { // 1-2km from existing shelter
        coverageScore = 0.7; // Medium-high priority
      } else if (nearestDistance > 500) { // 0.5-1km from existing shelter
        coverageScore = 0.5; // Neutral priority
      } else {
        coverageScore = 0.3; // Low priority - well served area
      }

      coverageScores.set(site.id, coverageScore);
    });

    return coverageScores;
  }

  /**
   * Find distance to nearest existing shelter (simplified implementation)
   */
  private static findNearestExistingShelter(
    targetSite: { latitude: number; longitude: number; existingCoverage?: boolean },
    allSites: Array<{ latitude: number; longitude: number; existingCoverage?: boolean }>
  ): number {
    let minDistance = Infinity;

    allSites.forEach(site => {
      if (site === targetSite) return; // Skip self

      // Only consider sites that already have coverage
      if (site.existingCoverage !== true) return;

      const distance = this.calculateDistance(
        targetSite.latitude, targetSite.longitude,
        site.latitude, site.longitude
      );

      if (distance < minDistance) {
        minDistance = distance;
      }
    });

    return minDistance === Infinity ? 5000 : minDistance; // Default 5km if no existing shelters
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   */
  private static calculateDistance(
    lat1: number, lon1: number,
    lat2: number, lon2: number
  ): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c * 1000; // Distance in meters
  }

  /**
   * Clear weights cache (useful for testing or when weights are updated)
   */
  static clearWeightsCache(): void {
    this.weightsCache = null;
    this.cacheTimestamp = 0;
  }

  /**
   * Get current weights (for transparency/debugging)
   */
  static async getCurrentWeights(): Promise<ScoringWeights['council']> {
    return await this.getWeights();
  }

  /**
   * Generate insights about the scoring for a specific site
   */
  static async generateInsights(
    siteData: any,
    scoreResult: ScoringResult
  ): Promise<string[]> {
    const weights = await this.getWeights();
    const insights: string[] = [];

    // Bus passenger insights
    if (scoreResult.components.bus_passengers < 0.3) {
      insights.push("Low passenger volume - consider deferring or co-funding");
    } else if (scoreResult.components.bus_passengers > 0.8) {
      insights.push("High passenger volume - strong public service case");
    }

    // Weight information
    insights.push(`Council weights: Passengers ${Math.round(weights.bus_passengers * 100)}%, Accessibility ${Math.round(weights.accessibility * 100)}%, Coverage ${Math.round(weights.service_coverage * 100)}%`);

    // Accessibility insights
    if (scoreResult.components.accessibility > 0.7) {
      insights.push("Excellent accessibility - easy for passengers to reach");
    } else if (scoreResult.components.accessibility < 0.4) {
      insights.push("Limited accessibility - may require additional infrastructure");
    }

    // Overall tier insights
    if (scoreResult.priority_tier <= 3) {
      insights.push(`Tier ${scoreResult.priority_tier} - High priority for council funding`);
    } else if (scoreResult.priority_tier >= 8) {
      insights.push(`Tier ${scoreResult.priority_tier} - Low priority - consider commercial partnership`);
    }

    return insights;
  }
}
