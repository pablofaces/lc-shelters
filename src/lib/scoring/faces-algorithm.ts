// Traffic Priority Scoring System - Faces Scoring Algorithm
// Phase 3: Dual Scoring Algorithm (Week 5)
// File: src/lib/scoring/faces-algorithm.ts

import { ScoringResult, ScoringWeights } from '@/domain/entities/traffic-priority';
import { supabase } from '@/integrations/supabase/client';

/**
 * Faces scoring algorithm - focuses on commercial advertising potential
 * Weights are configurable and loaded from database
 */
export class FacesScoringAlgorithm {
  private static weightsCache: ScoringWeights['faces'] | null = null;
  private static cacheTimestamp: number = 0;
  private static readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  /**
   * Calculate Faces priority score for a site
   */
  static async calculateScore(siteData: {
    // Traffic data
    functional_road_class?: number;
    average_daily_traffic?: number;
    hourly_traffic?: Record<string, number>;
    street_name?: string;

    // Passenger data
    annual_bus_passengers?: number;
    bus_passengers_monthly?: number;

    // Location data
    latitude: number;
    longitude: number;

    // Site metadata
    site_code: string;
    site_name: string;
  }): ScoringResult {
    // Component scores (0-1 scale)
    const trafficVolumeScore = this.calculateTrafficVolumeScore(siteData);
    const roadClassificationScore = this.calculateRoadClassificationScore(siteData);
    const busPassengerScore = this.calculateBusPassengerScore(siteData);
    const peakHourScore = this.calculatePeakHourScore(siteData);
    const consistencyScore = this.calculateConsistencyScore(siteData);

    // Weighted overall score
    const overallScore = (
      trafficVolumeScore * this.WEIGHTS.traffic_volume +
      roadClassificationScore * this.WEIGHTS.road_classification +
      busPassengerScore * this.WEIGHTS.bus_passengers +
      peakHourScore * this.WEIGHTS.peak_hour +
      consistencyScore * this.WEIGHTS.consistency
    );

    // Convert to tier (1-10, where 1 is highest priority)
    const priorityTier = this.scoreToTier(overallScore);

    return {
      overall_score: Math.round(overallScore * 1000) / 1000, // Round to 3 decimal places
      priority_tier: priorityTier,
      components: {
        traffic_volume: Math.round(trafficVolumeScore * 1000) / 1000,
        road_classification: Math.round(roadClassificationScore * 1000) / 1000,
        bus_passengers: Math.round(busPassengerScore * 1000) / 1000,
        peak_hour: Math.round(peakHourScore * 1000) / 1000,
        consistency: Math.round(consistencyScore * 1000) / 1000,
      }
    };
  }

  /**
   * Calculate traffic volume score (35% weight)
   * Higher traffic = more potential advertising impressions
   */
  private static calculateTrafficVolumeScore(siteData: {
    average_daily_traffic?: number;
  }): number {
    const traffic = siteData.average_daily_traffic || 0;

    // Malta traffic volume ranges (estimated):
    // Very Low: < 1,000 vehicles/day
    // Low: 1,000 - 5,000 vehicles/day
    // Medium: 5,000 - 15,000 vehicles/day
    // High: 15,000 - 30,000 vehicles/day
    // Very High: > 30,000 vehicles/day

    if (traffic < 1000) {
      return 0.1; // Very low - minimal advertising value
    } else if (traffic < 5000) {
      return 0.3; // Low - limited impressions
    } else if (traffic < 15000) {
      return 0.6; // Medium - good impressions
    } else if (traffic < 30000) {
      return 0.8; // High - excellent impressions
    } else {
      return 1.0; // Very high - maximum advertising potential
    }
  }

  /**
   * Calculate road classification score (20% weight)
   * More important roads = better visibility and prestige
   */
  private static calculateRoadClassificationScore(siteData: {
    functional_road_class?: number;
    street_name?: string;
  }): number {
    const frc = siteData.functional_road_class;
    const streetName = siteData.street_name?.toLowerCase() || '';

    if (frc === undefined) {
      return 0.5; // Neutral score if no data
    }

    // Functional Road Class scoring (lower FRC = more important road)
    let baseScore = 0.5;

    if (frc <= 1) {
      baseScore = 1.0; // Motorway/Freeway - maximum prestige
    } else if (frc <= 2) {
      baseScore = 0.9; // Major roads - high prestige
    } else if (frc <= 4) {
      baseScore = 0.7; // Secondary roads - good visibility
    } else if (frc <= 6) {
      baseScore = 0.5; // Local roads - moderate visibility
    } else {
      baseScore = 0.2; // Minor roads - limited visibility
    }

    // Bonus for named/important streets
    const importantStreetKeywords = ['triq', 'main', 'high', 'principal', 'coast'];
    const hasImportantName = importantStreetKeywords.some(keyword =>
      streetName.includes(keyword)
    );

    if (hasImportantName) {
      baseScore = Math.min(1.0, baseScore + 0.1); // Small bonus for named streets
    }

    return baseScore;
  }

  /**
   * Calculate bus passenger score (30% weight)
   * More passengers = more people seeing the shelter = better advertising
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
      return 0.2; // Some base value - people still wait even without data
    }

    // Passenger volume scoring for advertising potential
    // More passengers = more potential viewers
    if (annualPassengers < 25000) {
      return 0.2; // Low - limited viewers
    } else if (annualPassengers < 100000) {
      return 0.4; // Medium-low
    } else if (annualPassengers < 250000) {
      return 0.7; // Medium-high - good viewer numbers
    } else if (annualPassengers < 500000) {
      return 0.9; // High - excellent viewer potential
    } else {
      return 1.0; // Very high - maximum advertising opportunity
    }
  }

  /**
   * Calculate peak hour score (10% weight)
   * Peak traffic times = prime advertising slots
   */
  private static calculatePeakHourScore(siteData: {
    average_daily_traffic?: number;
    hourly_traffic?: Record<string, number>;
  }): number {
    const dailyTraffic = siteData.average_daily_traffic || 0;
    const hourlyData = siteData.hourly_traffic;

    if (!hourlyData || dailyTraffic === 0) {
      return 0.5; // Neutral score if no hourly data
    }

    // Identify peak hours (assuming standard business hours)
    const peakHours = ['07:00-08:00', '08:00-09:00', '17:00-18:00', '18:00-19:00'];
    const offPeakHours = ['02:00-03:00', '03:00-04:00', '04:00-05:00'];

    let peakHourTotal = 0;
    let offPeakHourTotal = 0;
    let peakHourCount = 0;
    let offPeakHourCount = 0;

    // Sum traffic in peak vs off-peak hours
    Object.entries(hourlyData).forEach(([hourRange, traffic]) => {
      if (peakHours.includes(hourRange)) {
        peakHourTotal += traffic;
        peakHourCount++;
      } else if (offPeakHours.includes(hourRange)) {
        offPeakHourTotal += traffic;
        offPeakHourCount++;
      }
    });

    if (peakHourCount === 0 || offPeakHourCount === 0) {
      return 0.5; // Neutral if insufficient data
    }

    const avgPeakHourTraffic = peakHourTotal / peakHourCount;
    const avgOffPeakHourTraffic = offPeakHourTotal / offPeakHourCount;

    // Calculate peak hour strength (how much higher peak is vs off-peak)
    const peakStrengthRatio = avgPeakHourTraffic / Math.max(avgOffPeakHourTraffic, 1);

    // Score based on peak strength
    if (peakStrengthRatio < 1.2) {
      return 0.3; // Weak peaks - limited premium advertising time
    } else if (peakStrengthRatio < 1.5) {
      return 0.5; // Moderate peaks
    } else if (peakStrengthRatio < 2.0) {
      return 0.7; // Strong peaks - good premium slots
    } else if (peakStrengthRatio < 3.0) {
      return 0.9; // Very strong peaks - excellent premium advertising
    } else {
      return 1.0; // Extreme peaks - maximum advertising value
    }
  }

  /**
   * Calculate consistency score (5% weight)
   * Predictable traffic patterns = reliable advertising planning
   */
  private static calculateConsistencyScore(siteData: {
    hourly_traffic?: Record<string, number>;
  }): number {
    const hourlyData = siteData.hourly_traffic;

    if (!hourlyData || Object.keys(hourlyData).length < 24) {
      return 0.5; // Neutral score if insufficient data
    }

    // Calculate coefficient of variation (CV) for hourly traffic
    const trafficValues = Object.values(hourlyData);
    const mean = trafficValues.reduce((sum, val) => sum + val, 0) / trafficValues.length;
    const variance = trafficValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / trafficValues.length;
    const stdDev = Math.sqrt(variance);

    // Coefficient of variation (lower = more consistent)
    const cv = stdDev / Math.max(mean, 1);

    // Score based on consistency (lower CV = higher score)
    if (cv < 0.3) {
      return 1.0; // Very consistent - excellent for planning
    } else if (cv < 0.5) {
      return 0.8; // Consistent - good for planning
    } else if (cv < 0.7) {
      return 0.6; // Moderately consistent
    } else if (cv < 1.0) {
      return 0.4; // Variable - harder to plan
    } else {
      return 0.2; // Highly variable - challenging for advertising
    }
  }

  /**
   * Convert overall score (0-1) to priority tier (1-10)
   * Tier 1 = highest priority (score closest to 1.0)
   */
  private static scoreToTier(score: number): number {
    // Define tier boundaries (percentiles) - optimized for commercial potential
    const tierBoundaries = [
      0.92, // Tier 1: Top 8% (scores 0.92-1.0) - Prime commercial locations
      0.82, // Tier 2: Next 10% (scores 0.82-0.92)
      0.72, // Tier 3: Next 10% (scores 0.72-0.82)
      0.62, // Tier 4: Next 10% (scores 0.62-0.72)
      0.52, // Tier 5: Next 10% (scores 0.52-0.62)
      0.42, // Tier 6: Next 10% (scores 0.42-0.52)
      0.32, // Tier 7: Next 10% (scores 0.32-0.42)
      0.22, // Tier 8: Next 10% (scores 0.22-0.32)
      0.12, // Tier 9: Next 10% (scores 0.12-0.22)
      0.0   // Tier 10: Bottom 12% (scores 0.0-0.12) - Minimal commercial value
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
   * Calculate estimated monthly revenue for a site
   * Based on traffic volume and passenger numbers
   */
  static calculateEstimatedRevenue(siteData: {
    average_daily_traffic?: number;
    annual_bus_passengers?: number;
    functional_road_class?: number;
  }): { monthly: number; yearly: number } {
    const traffic = siteData.average_daily_traffic || 0;
    const passengers = siteData.annual_bus_passengers || 0;
    const frc = siteData.functional_road_class || 8;

    // Base revenue per impression (€)
    const baseCPM = 5.00; // €5 per 1000 impressions

    // Calculate daily impressions (traffic + passengers)
    const dailyTrafficImpressions = traffic * 2; // Assume 2 impressions per vehicle (approach + departure)
    const dailyPassengerImpressions = passengers / 365; // Daily passenger volume
    const totalDailyImpressions = dailyTrafficImpressions + dailyPassengerImpressions;

    // Premium multiplier based on road class
    const premiumMultiplier = Math.max(1.0, 3.0 - (frc * 0.2)); // Higher for important roads

    // Monthly revenue estimate
    const monthlyImpressions = totalDailyImpressions * 30;
    const monthlyRevenue = (monthlyImpressions / 1000) * baseCPM * premiumMultiplier;

    return {
      monthly: Math.round(monthlyRevenue * 100) / 100, // Round to cents
      yearly: Math.round(monthlyRevenue * 12 * 100) / 100
    };
  }

  /**
   * Get scoring weights for transparency
   */
  static getWeights(): ScoringWeights['faces'] {
    return this.WEIGHTS;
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

    // Traffic volume insights
    if (scoreResult.components.traffic_volume > 0.8) {
      insights.push("Excellent traffic volume - prime advertising location");
    } else if (scoreResult.components.traffic_volume < 0.4) {
      insights.push("Low traffic volume - limited advertising potential");
    }

    // Road classification insights
    if (scoreResult.components.road_classification > 0.8) {
      insights.push("High-visibility road - maximum brand exposure");
    }

    // Weight information
    insights.push(`Faces weights: Traffic ${Math.round(weights.traffic_volume * 100)}%, Road Class ${Math.round(weights.road_classification * 100)}%, Passengers ${Math.round(weights.bus_passengers * 100)}%, Peak Hour ${Math.round(weights.peak_hour * 100)}%, Consistency ${Math.round(weights.consistency * 100)}%`);

    // Peak hour insights
    if (scoreResult.components.peak_hour > 0.7) {
      insights.push("Strong peak hours - ideal for premium advertising slots");
    }

    // Overall tier insights
    if (scoreResult.priority_tier <= 2) {
      insights.push(`Tier ${scoreResult.priority_tier} - Top commercial priority - high ROI potential`);
    } else if (scoreResult.priority_tier >= 9) {
      insights.push(`Tier ${scoreResult.priority_tier} - Low commercial value - consider rejection or deferral`);
    }

    // Revenue estimate
    const revenue = this.calculateEstimatedRevenue(siteData);
    if (revenue.monthly > 1000) {
      insights.push(`High revenue potential: €${revenue.monthly}/month`);
    } else if (revenue.monthly < 200) {
      insights.push(`Low revenue potential: €${revenue.monthly}/month`);
    }

    return insights;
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
  static async getCurrentWeights(): Promise<ScoringWeights['faces']> {
    return await this.getWeights();
  }
}
