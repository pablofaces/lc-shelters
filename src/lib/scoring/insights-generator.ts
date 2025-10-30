// Traffic Priority Scoring System - Insights Generator
// Phase 3: Dual Scoring Algorithm (Week 5)
// File: src/lib/scoring/insights-generator.ts

import { ScoringResult, SitePriorityOverview } from '@/domain/entities/traffic-priority';

/**
 * Generates human-readable insights from scoring results
 * Provides actionable recommendations for decision making
 */
export class InsightsGenerator {
  /**
   * Generate comprehensive insights for a single site
   */
  static generateSiteInsights(overview: SitePriorityOverview): {
    summary: string;
    strengths: string[];
    concerns: string[];
    recommendations: string[];
    commercialPotential: string;
    publicServiceValue: string;
    decisionGuidance: string;
  } {
    const { site, traffic_data, council_score, faces_score } = overview;

    const insights = {
      summary: this.generateSummary(overview),
      strengths: this.identifyStrengths(overview),
      concerns: this.identifyConcerns(overview),
      recommendations: this.generateRecommendations(overview),
      commercialPotential: this.assessCommercialPotential(faces_score),
      publicServiceValue: this.assessPublicServiceValue(council_score),
      decisionGuidance: this.generateDecisionGuidance(overview)
    };

    return insights;
  }

  /**
   * Generate executive summary of site priority
   */
  private static generateSummary(overview: SitePriorityOverview): string {
    const { council_score, faces_score } = overview;

    if (!council_score && !faces_score) {
      return "Insufficient data for priority assessment";
    }

    const councilTier = council_score?.priority_tier;
    const facesTier = faces_score?.priority_tier;

    if (councilTier && facesTier) {
      const alignment = this.getPriorityAlignment(councilTier, facesTier);

      return `Council priority: Tier ${councilTier}, Faces priority: Tier ${facesTier}. ${alignment.description}`;
    } else if (councilTier) {
      return `Council priority: Tier ${councilTier}. No commercial assessment available.`;
    } else {
      return `Faces priority: Tier ${facesTier}. No public service assessment available.`;
    }
  }

  /**
   * Identify key strengths of the site
   */
  private static identifyStrengths(overview: SitePriorityOverview): string[] {
    const { traffic_data, council_score, faces_score } = overview;
    const strengths: string[] = [];

    // Traffic data strengths
    if (traffic_data) {
      if (traffic_data.average_daily_traffic && traffic_data.average_daily_traffic > 10000) {
        strengths.push(`High traffic volume: ${traffic_data.average_daily_traffic.toLocaleString()} vehicles/day`);
      }

      if (traffic_data.functional_road_class && traffic_data.functional_road_class <= 2) {
        strengths.push(`Located on major road (FRC ${traffic_data.functional_road_class})`);
      }

      if (traffic_data.speed_limit && traffic_data.speed_limit >= 50) {
        strengths.push(`High-speed road environment (${traffic_data.speed_limit} km/h limit)`);
      }
    }

    // Council score strengths
    if (council_score) {
      if (council_score.priority_tier <= 3) {
        strengths.push(`High public service priority (Tier ${council_score.priority_tier})`);
      }

      if (council_score.components.bus_passenger_score > 0.7) {
        strengths.push("Strong bus passenger demand");
      }

      if (council_score.components.accessibility_score > 0.7) {
        strengths.push("Excellent accessibility for passengers");
      }
    }

    // Faces score strengths
    if (faces_score) {
      if (faces_score.priority_tier <= 3) {
        strengths.push(`High commercial potential (Tier ${faces_score.priority_tier})`);
      }

      if (faces_score.components.traffic_volume > 0.7) {
        strengths.push("Excellent advertising exposure potential");
      }

      if (faces_score.components.road_classification > 0.7) {
        strengths.push("Premium road location for brand visibility");
      }

      if (faces_score.components.peak_hour > 0.7) {
        strengths.push("Strong peak hour traffic patterns");
      }
    }

    return strengths;
  }

  /**
   * Identify potential concerns or limitations
   */
  private static identifyConcerns(overview: SitePriorityOverview): string[] {
    const { traffic_data, council_score, faces_score } = overview;
    const concerns: string[] = [];

    // Traffic data concerns
    if (traffic_data) {
      if (traffic_data.average_daily_traffic && traffic_data.average_daily_traffic < 2000) {
        concerns.push(`Low traffic volume: ${traffic_data.average_daily_traffic.toLocaleString()} vehicles/day`);
      }

      if (traffic_data.functional_road_class && traffic_data.functional_road_class >= 6) {
        concerns.push(`Located on minor road (FRC ${traffic_data.functional_road_class}) - limited visibility`);
      }

      if (traffic_data.confidence_score && traffic_data.confidence_score < 0.7) {
        concerns.push(`Low data confidence (${Math.round(traffic_data.confidence_score * 100)}%)`);
      }
    }

    // Council score concerns
    if (council_score) {
      if (council_score.priority_tier >= 8) {
        concerns.push(`Low public service priority (Tier ${council_score.priority_tier})`);
      }

      if (council_score.components.bus_passenger_score < 0.3) {
        concerns.push("Limited bus passenger demand");
      }

      if (council_score.components.accessibility_score < 0.3) {
        concerns.push("Poor accessibility for passengers");
      }
    }

    // Faces score concerns
    if (faces_score) {
      if (faces_score.priority_tier >= 8) {
        concerns.push(`Low commercial potential (Tier ${faces_score.priority_tier})`);
      }

      if (faces_score.components.traffic_volume < 0.4) {
        concerns.push("Limited advertising exposure potential");
      }

      if (faces_score.components.consistency < 0.5) {
        concerns.push("Variable traffic patterns may affect advertising planning");
      }
    }

    return concerns;
  }

  /**
   * Generate actionable recommendations
   */
  private static generateRecommendations(overview: SitePriorityOverview): string[] {
    const { council_score, faces_score } = overview;
    const recommendations: string[] = [];

    if (!council_score || !faces_score) {
      recommendations.push("Complete both council and commercial assessments before decision");
      return recommendations;
    }

    const councilTier = council_score.priority_tier;
    const facesTier = faces_score.priority_tier;
    const alignment = this.getPriorityAlignment(councilTier, facesTier);

    // Priority alignment recommendations
    if (alignment.type === 'aligned') {
      if (councilTier <= 3 && facesTier <= 3) {
        recommendations.push("High priority for both stakeholders - strong candidate for approval");
        recommendations.push("Consider fast-track installation to maximize ROI");
      } else if (councilTier >= 8 && facesTier >= 8) {
        recommendations.push("Low priority for both - consider deferral or rejection");
        recommendations.push("May be suitable for future co-funding evaluation");
      }
    } else if (alignment.type === 'council_higher') {
      recommendations.push("Council prioritizes higher than commercial value suggests");
      recommendations.push("Evaluate if public service benefits justify commercial opportunity cost");
      recommendations.push("Consider partial funding or phased approach");
    } else if (alignment.type === 'faces_higher') {
      recommendations.push("Strong commercial potential despite moderate public service priority");
      recommendations.push("Faces has final approval authority - evaluate ROI potential");
      recommendations.push("Consider full commercial funding if council declines");
    }

    // Specific tier-based recommendations
    if (councilTier <= 2) {
      recommendations.push("High council priority - strong case for public funding");
    }

    if (facesTier <= 2) {
      recommendations.push("High commercial value - prioritize for maximum ROI");
    }

    if (councilTier >= 9 && facesTier >= 9) {
      recommendations.push("Low priority across both dimensions - defer or reject");
    }

    return recommendations;
  }

  /**
   * Assess commercial potential
   */
  private static assessCommercialPotential(facesScore?: ScoringResult): string {
    if (!facesScore) {
      return "Commercial potential not assessed";
    }

    const tier = facesScore.priority_tier;

    if (tier <= 2) {
      return "Excellent commercial potential - prime advertising location";
    } else if (tier <= 4) {
      return "Good commercial potential - strong advertising opportunity";
    } else if (tier <= 6) {
      return "Moderate commercial potential - acceptable advertising value";
    } else if (tier <= 8) {
      return "Limited commercial potential - marginal advertising value";
    } else {
      return "Poor commercial potential - minimal advertising opportunity";
    }
  }

  /**
   * Assess public service value
   */
  private static assessPublicServiceValue(councilScore?: ScoringResult): string {
    if (!councilScore) {
      return "Public service value not assessed";
    }

    const tier = councilScore.priority_tier;

    if (tier <= 2) {
      return "High public service value - serves significant passenger demand";
    } else if (tier <= 4) {
      return "Good public service value - benefits passenger mobility";
    } else if (tier <= 6) {
      return "Moderate public service value - limited passenger impact";
    } else if (tier <= 8) {
      return "Low public service value - minimal passenger benefit";
    } else {
      return "Very low public service value - negligible passenger impact";
    }
  }

  /**
   * Generate decision guidance for Faces
   */
  private static generateDecisionGuidance(overview: SitePriorityOverview): string {
    const { council_score, faces_score } = overview;

    if (!council_score || !faces_score) {
      return "Complete scoring assessments before making decision";
    }

    const councilTier = council_score.priority_tier;
    const facesTier = faces_score.priority_tier;

    // High priority for both
    if (councilTier <= 3 && facesTier <= 3) {
      return "APPROVE: High priority for both stakeholders - strong candidate for installation";
    }

    // High commercial, moderate public service
    if (facesTier <= 3 && councilTier <= 6) {
      return "APPROVE: Strong commercial ROI potential, acceptable public service impact";
    }

    // High commercial despite low public service
    if (facesTier <= 2) {
      return "APPROVE: Excellent commercial potential - Faces has final approval authority";
    }

    // Low priority for both
    if (councilTier >= 7 && facesTier >= 7) {
      return "DEFER/REJECT: Low priority across both dimensions - consider shelving for future evaluation";
    }

    // Moderate cases
    if (councilTier <= 5 && facesTier <= 6) {
      return "REVIEW: Moderate priority - requires detailed ROI analysis";
    }

    // Commercial override scenarios
    if (facesTier <= 4 && councilTier >= 8) {
      return "EVALUATE: Strong commercial potential despite low public service priority - assess ROI vs council objections";
    }

    return "REVIEW: Requires detailed analysis of costs, benefits, and alternatives";
  }

  /**
   * Get priority alignment description
   */
  private static getPriorityAlignment(councilTier: number, facesTier: number): {
    type: 'aligned' | 'council_higher' | 'faces_higher';
    description: string;
  } {
    const difference = councilTier - facesTier;

    if (Math.abs(difference) <= 1) {
      return {
        type: 'aligned',
        description: 'Priorities are well-aligned between stakeholders'
      };
    } else if (difference > 1) {
      return {
        type: 'council_higher',
        description: `Council prioritizes ${difference} tiers higher than commercial assessment`
      };
    } else {
      return {
        type: 'faces_higher',
        description: `Commercial potential exceeds council priority by ${Math.abs(difference)} tiers`
      };
    }
  }

  /**
   * Generate batch insights for multiple sites
   */
  static generateBatchInsights(
    sites: SitePriorityOverview[]
  ): {
    portfolioOverview: string;
    topPriorities: string[];
    concerns: string[];
    recommendations: string[];
  } {
    const insights = {
      portfolioOverview: this.generatePortfolioOverview(sites),
      topPriorities: this.identifyTopPriorities(sites),
      concerns: this.identifyPortfolioConcerns(sites),
      recommendations: this.generatePortfolioRecommendations(sites)
    };

    return insights;
  }

  /**
   * Generate portfolio overview
   */
  private static generatePortfolioOverview(sites: SitePriorityOverview[]): string {
    const totalSites = sites.length;
    const scoredSites = sites.filter(s => s.council_score && s.faces_score).length;

    const avgCouncilTier = this.calculateAverageTier(
      sites.map(s => s.council_score?.priority_tier).filter(Boolean) as number[]
    );

    const avgFacesTier = this.calculateAverageTier(
      sites.map(s => s.faces_score?.priority_tier).filter(Boolean) as number[]
    );

    return `Portfolio contains ${totalSites} sites (${scoredSites} fully scored). Average council priority: Tier ${avgCouncilTier?.toFixed(1)}, average commercial priority: Tier ${avgFacesTier?.toFixed(1)}.`;
  }

  /**
   * Identify top priority sites
   */
  private static identifyTopPriorities(sites: SitePriorityOverview[]): string[] {
    const priorities: string[] = [];

    // Top council priorities
    const topCouncil = sites
      .filter(s => s.council_score && s.council_score.priority_tier <= 2)
      .sort((a, b) => (a.council_score!.priority_tier - b.council_score!.priority_tier))
      .slice(0, 3);

    if (topCouncil.length > 0) {
      priorities.push(`Top council priorities: ${topCouncil.map(s => s.site.site_code).join(', ')}`);
    }

    // Top commercial priorities
    const topCommercial = sites
      .filter(s => s.faces_score && s.faces_score.priority_tier <= 2)
      .sort((a, b) => (a.faces_score!.priority_tier - b.faces_score!.priority_tier))
      .slice(0, 3);

    if (topCommercial.length > 0) {
      priorities.push(`Top commercial priorities: ${topCommercial.map(s => s.site.site_code).join(', ')}`);
    }

    return priorities;
  }

  /**
   * Identify portfolio concerns
   */
  private static identifyPortfolioConcerns(sites: SitePriorityOverview[]): string[] {
    const concerns: string[] = [];

    // Sites with conflicting priorities
    const conflictingSites = sites.filter(s => {
      if (!s.council_score || !s.faces_score) return false;
      const diff = Math.abs(s.council_score.priority_tier - s.faces_score.priority_tier);
      return diff >= 3; // Significant misalignment
    });

    if (conflictingSites.length > 0) {
      concerns.push(`${conflictingSites.length} sites have significant priority misalignment`);
    }

    // Sites with incomplete data
    const incompleteSites = sites.filter(s => !s.council_score || !s.faces_score);
    if (incompleteSites.length > 0) {
      concerns.push(`${incompleteSites.length} sites lack complete scoring data`);
    }

    // Low priority sites
    const lowPrioritySites = sites.filter(s =>
      (s.council_score && s.council_score.priority_tier >= 8) ||
      (s.faces_score && s.faces_score.priority_tier >= 8)
    );

    if (lowPrioritySites.length > 0) {
      concerns.push(`${lowPrioritySites.length} sites rated low priority by at least one stakeholder`);
    }

    return concerns;
  }

  /**
   * Generate portfolio recommendations
   */
  private static generatePortfolioRecommendations(sites: SitePriorityOverview[]): string[] {
    const recommendations: string[] = [];

    // Based on analysis of the portfolio
    const highPriorityBoth = sites.filter(s =>
      s.council_score && s.faces_score &&
      s.council_score.priority_tier <= 3 && s.faces_score.priority_tier <= 3
    );

    if (highPriorityBoth.length > 0) {
      recommendations.push(`Fast-track ${highPriorityBoth.length} sites with high priority for both stakeholders`);
    }

    const commercialOnly = sites.filter(s =>
      s.faces_score && s.faces_score.priority_tier <= 3 &&
      (!s.council_score || s.council_score.priority_tier >= 7)
    );

    if (commercialOnly.length > 0) {
      recommendations.push(`Evaluate ${commercialOnly.length} commercial-only opportunities for full private funding`);
    }

    return recommendations;
  }

  /**
   * Calculate average tier
   */
  private static calculateAverageTier(tiers: number[]): number | null {
    if (tiers.length === 0) return null;
    return tiers.reduce((sum, tier) => sum + tier, 0) / tiers.length;
  }
}
