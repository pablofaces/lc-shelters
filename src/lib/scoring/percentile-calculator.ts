// Traffic Priority Scoring System - Percentile Calculations & Tier Mapping
// Phase 3: Dual Scoring Algorithm (Week 5)
// File: src/lib/scoring/percentile-calculator.ts

import { ScoringResult } from '@/domain/entities/traffic-priority';

/**
 * Percentile calculations and tier mapping for fair distribution
 * Ensures each tier contains approximately equal numbers of sites
 */
export class PercentileCalculator {
  /**
   * Calculate percentiles from a dataset of scores
   */
  static calculatePercentiles(scores: number[]): {
    percentiles: number[];
    min: number;
    max: number;
    median: number;
    mean: number;
  } {
    if (scores.length === 0) {
      throw new Error('Cannot calculate percentiles for empty dataset');
    }

    const sortedScores = [...scores].sort((a, b) => a - b);

    // Calculate key statistics
    const min = sortedScores[0];
    const max = sortedScores[sortedScores.length - 1];
    const median = this.calculatePercentile(sortedScores, 50);
    const mean = sortedScores.reduce((sum, score) => sum + score, 0) / sortedScores.length;

    // Calculate percentile boundaries for 10 tiers
    // This ensures roughly equal distribution across tiers
    const percentiles = [];
    for (let i = 10; i <= 90; i += 10) {
      percentiles.push(this.calculatePercentile(sortedScores, i));
    }

    return {
      percentiles, // [p10, p20, p30, p40, p50, p60, p70, p80, p90]
      min,
      max,
      median,
      mean
    };
  }

  /**
   * Calculate specific percentile from sorted data
   */
  private static calculatePercentile(sortedData: number[], percentile: number): number {
    if (percentile < 0 || percentile > 100) {
      throw new Error('Percentile must be between 0 and 100');
    }

    const index = (percentile / 100) * (sortedData.length - 1);
    const lowerIndex = Math.floor(index);
    const upperIndex = Math.ceil(index);

    if (lowerIndex === upperIndex) {
      return sortedData[lowerIndex];
    }

    // Linear interpolation between two values
    const weight = index - lowerIndex;
    return sortedData[lowerIndex] * (1 - weight) + sortedData[upperIndex] * weight;
  }

  /**
   * Map scores to tiers based on percentile distribution
   * Ensures fair distribution across 10 tiers
   */
  static mapScoresToTiers(
    scores: Array<{ id: string; score: number }>
  ): Map<string, number> {
    if (scores.length === 0) {
      return new Map();
    }

    // Extract just the score values for percentile calculation
    const scoreValues = scores.map(s => s.score);
    const percentileData = this.calculatePercentiles(scoreValues);

    // Define tier boundaries based on percentiles
    // Tier 1 = highest scores (above 90th percentile)
    // Tier 10 = lowest scores (below 10th percentile)
    const tierBoundaries = [
      percentileData.percentiles[8], // 90th percentile - above this = Tier 1
      percentileData.percentiles[7], // 80th percentile - above this = Tier 2
      percentileData.percentiles[6], // 70th percentile - above this = Tier 3
      percentileData.percentiles[5], // 60th percentile - above this = Tier 4
      percentileData.percentiles[4], // 50th percentile - above this = Tier 5
      percentileData.percentiles[3], // 40th percentile - above this = Tier 6
      percentileData.percentiles[2], // 30th percentile - above this = Tier 7
      percentileData.percentiles[1], // 20th percentile - above this = Tier 8
      percentileData.percentiles[0],  // 10th percentile - above this = Tier 9
      percentileData.min             // Below this = Tier 10
    ];

    // Map each score to its tier
    const tierMapping = new Map<string, number>();

    scores.forEach(({ id, score }) => {
      let tier = 10; // Default to lowest tier

      // Find which tier boundary this score exceeds
      for (let i = 0; i < tierBoundaries.length; i++) {
        if (score >= tierBoundaries[i]) {
          tier = i + 1; // Tier 1 for highest scores
          break;
        }
      }

      tierMapping.set(id, tier);
    });

    return tierMapping;
  }

  /**
   * Validate tier distribution to ensure fairness
   */
  static validateTierDistribution(
    tierMapping: Map<string, number>,
    totalSites: number
  ): {
    isFair: boolean;
    distribution: Record<number, number>;
    issues: string[];
  } {
    const distribution: Record<number, number> = {};
    const issues: string[] = [];

    // Count sites per tier
    for (let tier = 1; tier <= 10; tier++) {
      distribution[tier] = 0;
    }

    tierMapping.forEach(tier => {
      distribution[tier] = (distribution[tier] || 0) + 1;
    });

    // Check for fairness (each tier should have roughly 10% of sites)
    const idealTierSize = Math.round(totalSites / 10);
    const tolerance = Math.max(2, Math.round(idealTierSize * 0.3)); // 30% tolerance

    let isFair = true;

    for (let tier = 1; tier <= 10; tier++) {
      const tierSize = distribution[tier];
      const deviation = Math.abs(tierSize - idealTierSize);

      if (deviation > tolerance) {
        isFair = false;
        issues.push(
          `Tier ${tier}: ${tierSize} sites (expected ~${idealTierSize}, deviation: ${deviation})`
        );
      }
    }

    // Check for empty tiers
    const emptyTiers = Object.entries(distribution)
      .filter(([tier, count]) => count === 0)
      .map(([tier]) => parseInt(tier));

    if (emptyTiers.length > 0) {
      isFair = false;
      issues.push(`Empty tiers: ${emptyTiers.join(', ')}`);
    }

    return {
      isFair,
      distribution,
      issues
    };
  }

  /**
   * Apply minimum tier constraints
   * Ensures no tier has too few sites (avoids statistical insignificance)
   */
  static applyMinimumTierConstraints(
    tierMapping: Map<string, number>,
    minTierSize: number = 3
  ): Map<string, number> {
    const adjustedMapping = new Map(tierMapping);
    const tierCounts: Record<number, string[]> = {};

    // Group sites by current tier
    adjustedMapping.forEach((tier, siteId) => {
      if (!tierCounts[tier]) {
        tierCounts[tier] = [];
      }
      tierCounts[tier].push(siteId);
    });

    // Find tiers that are too small and redistribute
    for (let tier = 1; tier <= 10; tier++) {
      const tierSites = tierCounts[tier] || [];

      if (tierSites.length > 0 && tierSites.length < minTierSize) {
        // Move sites from this tier to adjacent tiers
        const targetTier = tier > 5 ? tier - 1 : tier + 1; // Move toward middle

        tierSites.forEach(siteId => {
          adjustedMapping.set(siteId, targetTier);
        });

        console.log(`Redistributed ${tierSites.length} sites from Tier ${tier} to Tier ${targetTier}`);
      }
    }

    return adjustedMapping;
  }

  /**
   * Generate tier distribution report
   */
  static generateTierReport(
    tierMapping: Map<string, number>,
    totalSites: number
  ): {
    summary: {
      totalSites: number;
      tiersUsed: number;
      mostPopulatedTier: number;
      leastPopulatedTier: number;
    };
    distribution: Record<number, number>;
    percentages: Record<number, number>;
  } {
    const distribution: Record<number, number> = {};
    const percentages: Record<number, number> = {};

    // Initialize all tiers
    for (let tier = 1; tier <= 10; tier++) {
      distribution[tier] = 0;
      percentages[tier] = 0;
    }

    // Count sites per tier
    tierMapping.forEach(tier => {
      distribution[tier] = (distribution[tier] || 0) + 1;
    });

    // Calculate percentages
    Object.keys(distribution).forEach(tierStr => {
      const tier = parseInt(tierStr);
      percentages[tier] = Math.round((distribution[tier] / totalSites) * 100 * 10) / 10;
    });

    // Find most and least populated tiers
    let mostPopulatedTier = 1;
    let leastPopulatedTier = 1;
    let maxCount = 0;
    let minCount = totalSites;

    Object.entries(distribution).forEach(([tierStr, count]) => {
      const tier = parseInt(tierStr);
      if (count > maxCount) {
        maxCount = count;
        mostPopulatedTier = tier;
      }
      if (count < minCount && count > 0) {
        minCount = count;
        leastPopulatedTier = tier;
      }
    });

    const tiersUsed = Object.values(distribution).filter(count => count > 0).length;

    return {
      summary: {
        totalSites,
        tiersUsed,
        mostPopulatedTier,
        leastPopulatedTier
      },
      distribution,
      percentages
    };
  }

  /**
   * Calculate priority alignment between Council and Faces scores
   */
  static calculatePriorityAlignment(
    councilTier: number,
    facesTier: number
  ): 'aligned' | 'council_higher' | 'faces_higher' {
    const difference = councilTier - facesTier;

    if (Math.abs(difference) <= 1) {
      return 'aligned'; // Within 1 tier
    } else if (difference > 1) {
      return 'council_higher'; // Council prioritizes more than Faces
    } else {
      return 'faces_higher'; // Faces prioritizes more than Council
    }
  }

  /**
   * Generate batch scoring results with tier distribution
   */
  static processBatchScoring(
    siteScores: Array<{
      siteId: string;
      councilScore?: ScoringResult;
      facesScore?: ScoringResult;
    }>
  ): {
    tierMappings: {
      council: Map<string, number>;
      faces: Map<string, number>;
    };
    alignments: Map<string, 'aligned' | 'council_higher' | 'faces_higher'>;
    statistics: {
      council: ReturnType<typeof PercentileCalculator.generateTierReport>;
      faces: ReturnType<typeof PercentileCalculator.generateTierReport>;
    };
  } {
    // Extract scores for percentile calculation
    const councilScores = siteScores
      .filter(s => s.councilScore)
      .map(s => ({ id: s.siteId, score: s.councilScore!.overall_score }));

    const facesScores = siteScores
      .filter(s => s.facesScore)
      .map(s => ({ id: s.siteId, score: s.facesScore!.overall_score }));

    // Map to tiers using percentiles
    const councilTierMapping = this.mapScoresToTiers(councilScores);
    const facesTierMapping = this.mapScoresToTiers(facesScores);

    // Calculate alignments
    const alignments = new Map<string, 'aligned' | 'council_higher' | 'faces_higher'>();

    siteScores.forEach(site => {
      const councilTier = councilTierMapping.get(site.siteId);
      const facesTier = facesTierMapping.get(site.siteId);

      if (councilTier && facesTier) {
        const alignment = this.calculatePriorityAlignment(councilTier, facesTier);
        alignments.set(site.siteId, alignment);
      }
    });

    // Generate statistics
    const councilStats = this.generateTierReport(councilTierMapping, councilScores.length);
    const facesStats = this.generateTierReport(facesTierMapping, facesScores.length);

    return {
      tierMappings: {
        council: councilTierMapping,
        faces: facesTierMapping
      },
      alignments,
      statistics: {
        council: councilStats,
        faces: facesStats
      }
    };
  }
}
