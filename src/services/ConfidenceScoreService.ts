/**
 * Confidence Score Service
 * 
 * Calculates confidence scores for metrics based on data completeness,
 * freshness, and quality. Provides transparency about data reliability.
 * 
 * @version 1.0.0
 */

import { CALCULATION_CONSTANTS, getDataFreshnessScore } from '@/config/calculation-constants';

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface ConfidenceFactors {
  dataCompleteness: number;      // 0-1 scale
  dataFreshness: number;          // 0-1 scale
  dataQuality: number;            // 0-1 scale
}

export interface ConfidenceScore {
  score: number;                  // 0-100 scale
  level: 'high' | 'medium' | 'low';
  factors: ConfidenceFactors;
  details: ConfidenceDetail[];
}

export interface ConfidenceDetail {
  name: string;
  value: number;                  // 0-1 scale
  weight: number;
  contribution: number;           // Weighted contribution to final score
  description: string;
}

export interface DataAvailability {
  hasOSMData: boolean;
  hasGoogleData: boolean;
  hasNSOData: boolean;
  hasTrafficData: boolean;
  hasBusPassengerData: boolean;
  hasInfrastructureData: boolean;
}

export interface DataTimestamps {
  osmUpdated?: Date;
  googleUpdated?: Date;
  nsoUpdated?: Date;
  trafficUpdated?: Date;
  busPassengerUpdated?: Date;
  infrastructureUpdated?: Date;
}

// ============================================
// CONFIDENCE SCORE SERVICE
// ============================================

export class ConfidenceScoreService {
  
  /**
   * Calculate overall confidence score for a bus stop's metrics
   */
  static calculateConfidence(
    availability: DataAvailability,
    timestamps: DataTimestamps
  ): ConfidenceScore {
    
    // Calculate individual factors
    const dataCompleteness = this.calculateDataCompleteness(availability);
    const dataFreshness = this.calculateDataFreshness(timestamps);
    const dataQuality = this.calculateDataQuality(availability);
    
    const factors: ConfidenceFactors = {
      dataCompleteness,
      dataFreshness,
      dataQuality
    };
    
    // Calculate weighted final score
    const { CONFIDENCE_WEIGHTS } = CALCULATION_CONSTANTS;
    const finalScore = 
      (dataCompleteness * CONFIDENCE_WEIGHTS.DATA_COMPLETENESS) +
      (dataFreshness * CONFIDENCE_WEIGHTS.DATA_FRESHNESS) +
      (dataQuality * CONFIDENCE_WEIGHTS.DATA_QUALITY);
    
    // Generate detailed breakdown
    const details: ConfidenceDetail[] = [
      {
        name: 'Data Completeness',
        value: dataCompleteness,
        weight: CONFIDENCE_WEIGHTS.DATA_COMPLETENESS,
        contribution: dataCompleteness * CONFIDENCE_WEIGHTS.DATA_COMPLETENESS,
        description: this.getCompletenessDescription(dataCompleteness, availability)
      },
      {
        name: 'Data Freshness',
        value: dataFreshness,
        weight: CONFIDENCE_WEIGHTS.DATA_FRESHNESS,
        contribution: dataFreshness * CONFIDENCE_WEIGHTS.DATA_FRESHNESS,
        description: this.getFreshnessDescription(dataFreshness, timestamps)
      },
      {
        name: 'Data Quality',
        value: dataQuality,
        weight: CONFIDENCE_WEIGHTS.DATA_QUALITY,
        contribution: dataQuality * CONFIDENCE_WEIGHTS.DATA_QUALITY,
        description: this.getQualityDescription(dataQuality, availability)
      }
    ];
    
    return {
      score: Math.round(finalScore * 100),
      level: this.getConfidenceLevel(finalScore),
      factors,
      details
    };
  }
  
  /**
   * Calculate data completeness score (0-1)
   * Based on how many data sources are available
   */
  private static calculateDataCompleteness(availability: DataAvailability): number {
    let score = 0;
    let maxScore = 0;
    
    // OSM data (20 points)
    maxScore += 0.20;
    if (availability.hasOSMData) {
      score += 0.20;
    }
    
    // Google Places data (15 points)
    maxScore += 0.15;
    if (availability.hasGoogleData) {
      score += 0.15;
    }
    
    // NSO data (25 points - official government data is valuable)
    maxScore += 0.25;
    if (availability.hasNSOData) {
      score += 0.25;
    }
    
    // Traffic data (15 points)
    maxScore += 0.15;
    if (availability.hasTrafficData) {
      score += 0.15;
    }
    
    // Bus passenger data (15 points)
    maxScore += 0.15;
    if (availability.hasBusPassengerData) {
      score += 0.15;
    }
    
    // Infrastructure data (10 points)
    maxScore += 0.10;
    if (availability.hasInfrastructureData) {
      score += 0.10;
    }
    
    return score / maxScore;
  }
  
  /**
   * Calculate data freshness score (0-1)
   * Based on how recent the data is
   */
  private static calculateDataFreshness(timestamps: DataTimestamps): number {
    const scores: number[] = [];
    
    // Calculate freshness for each available timestamp
    if (timestamps.osmUpdated) {
      scores.push(getDataFreshnessScore(timestamps.osmUpdated));
    }
    if (timestamps.googleUpdated) {
      scores.push(getDataFreshnessScore(timestamps.googleUpdated));
    }
    if (timestamps.nsoUpdated) {
      scores.push(getDataFreshnessScore(timestamps.nsoUpdated));
    }
    if (timestamps.trafficUpdated) {
      scores.push(getDataFreshnessScore(timestamps.trafficUpdated));
    }
    if (timestamps.busPassengerUpdated) {
      scores.push(getDataFreshnessScore(timestamps.busPassengerUpdated));
    }
    if (timestamps.infrastructureUpdated) {
      scores.push(getDataFreshnessScore(timestamps.infrastructureUpdated));
    }
    
    // Return average freshness score
    if (scores.length === 0) return 0;
    return scores.reduce((sum, s) => sum + s, 0) / scores.length;
  }
  
  /**
   * Calculate data quality score (0-1)
   * Based on reliability of data sources
   */
  private static calculateDataQuality(availability: DataAvailability): number {
    const { DATA_SOURCE_WEIGHTS } = CALCULATION_CONSTANTS;
    let totalWeight = 0;
    let weightedScore = 0;
    
    // NSO data (highest quality - official government)
    if (availability.hasNSOData) {
      weightedScore += DATA_SOURCE_WEIGHTS.NSO;
      totalWeight += 1;
    }
    
    // OSM data (high quality - community verified)
    if (availability.hasOSMData) {
      weightedScore += DATA_SOURCE_WEIGHTS.OSM;
      totalWeight += 1;
    }
    
    // Google Places data (high quality - commercial)
    if (availability.hasGoogleData) {
      weightedScore += DATA_SOURCE_WEIGHTS.GOOGLE_PLACES;
      totalWeight += 1;
    }
    
    // Traffic data (medium quality - estimated)
    if (availability.hasTrafficData) {
      weightedScore += DATA_SOURCE_WEIGHTS.ESTIMATED;
      totalWeight += 1;
    }
    
    // Bus passenger data (medium quality - estimated)
    if (availability.hasBusPassengerData) {
      weightedScore += DATA_SOURCE_WEIGHTS.ESTIMATED;
      totalWeight += 1;
    }
    
    // Infrastructure data (high quality - manually verified)
    if (availability.hasInfrastructureData) {
      weightedScore += DATA_SOURCE_WEIGHTS.MANUAL;
      totalWeight += 1;
    }
    
    if (totalWeight === 0) return 0;
    return weightedScore / totalWeight;
  }
  
  /**
   * Get confidence level classification
   */
  private static getConfidenceLevel(score: number): 'high' | 'medium' | 'low' {
    if (score >= 0.75) return 'high';
    if (score >= 0.50) return 'medium';
    return 'low';
  }
  
  /**
   * Generate human-readable description of completeness
   */
  private static getCompletenessDescription(
    score: number,
    availability: DataAvailability
  ): string {
    const sources: string[] = [];
    
    if (availability.hasNSOData) sources.push('NSO');
    if (availability.hasOSMData) sources.push('OSM');
    if (availability.hasGoogleData) sources.push('Google Places');
    if (availability.hasTrafficData) sources.push('Traffic');
    if (availability.hasBusPassengerData) sources.push('Bus Passengers');
    if (availability.hasInfrastructureData) sources.push('Infrastructure');
    
    if (sources.length === 0) {
      return 'No data sources available';
    }
    
    if (score >= 0.80) {
      return `Excellent data coverage from ${sources.length} sources: ${sources.join(', ')}`;
    }
    
    if (score >= 0.60) {
      return `Good data coverage from ${sources.length} sources: ${sources.join(', ')}`;
    }
    
    return `Limited data coverage from ${sources.length} sources: ${sources.join(', ')}`;
  }
  
  /**
   * Generate human-readable description of freshness
   */
  private static getFreshnessDescription(
    score: number,
    timestamps: DataTimestamps
  ): string {
    const dates = Object.values(timestamps).filter(d => d !== undefined) as Date[];
    
    if (dates.length === 0) {
      return 'No timestamp information available';
    }
    
    const mostRecent = new Date(Math.max(...dates.map(d => d.getTime())));
    const daysSince = (Date.now() - mostRecent.getTime()) / (1000 * 60 * 60 * 24);
    
    if (score >= 0.80) {
      return `Data is fresh (last updated ${Math.round(daysSince)} days ago)`;
    }
    
    if (score >= 0.50) {
      return `Data is moderately fresh (last updated ${Math.round(daysSince)} days ago)`;
    }
    
    return `Data is stale (last updated ${Math.round(daysSince)} days ago)`;
  }
  
  /**
   * Generate human-readable description of quality
   */
  private static getQualityDescription(
    score: number,
    availability: DataAvailability
  ): string {
    const highQualitySources: string[] = [];
    
    if (availability.hasNSOData) highQualitySources.push('NSO (official)');
    if (availability.hasOSMData) highQualitySources.push('OSM (verified)');
    if (availability.hasGoogleData) highQualitySources.push('Google Places');
    if (availability.hasInfrastructureData) highQualitySources.push('Infrastructure (verified)');
    
    if (highQualitySources.length === 0) {
      return 'Data quality is limited (estimated values only)';
    }
    
    if (score >= 0.85) {
      return `High-quality data from reliable sources: ${highQualitySources.join(', ')}`;
    }
    
    if (score >= 0.70) {
      return `Good quality data from: ${highQualitySources.join(', ')}`;
    }
    
    return `Mixed quality data from: ${highQualitySources.join(', ')}`;
  }
  
  /**
   * Get confidence badge color for UI
   */
  static getConfidenceBadgeColor(level: 'high' | 'medium' | 'low'): string {
    switch (level) {
      case 'high':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-red-100 text-red-800 border-red-200';
    }
  }
  
  /**
   * Get confidence icon for UI
   */
  static getConfidenceIcon(level: 'high' | 'medium' | 'low'): string {
    switch (level) {
      case 'high':
        return '✓';
      case 'medium':
        return '⚠';
      case 'low':
        return '!';
    }
  }
  
  /**
   * Check if confidence is sufficient to display metric
   */
  static isSufficientConfidence(score: number): boolean {
    return score >= CALCULATION_CONSTANTS.CONFIDENCE_MIN * 100;
  }
  
  /**
   * Get recommendation based on confidence score
   */
  static getConfidenceRecommendation(score: number, level: 'high' | 'medium' | 'low'): string {
    if (level === 'high') {
      return 'This metric is highly reliable and can be used with confidence.';
    }
    
    if (level === 'medium') {
      return 'This metric is reasonably reliable but may benefit from additional data sources.';
    }
    
    return 'This metric has limited reliability. Consider enriching data or use with caution.';
  }
}
