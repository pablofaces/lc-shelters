// =====================================================
// CPM CALCULATION ENGINE
// =====================================================
// Calculates commercial viability through Cost Per Mille (CPM)
// impressions and revenue potential for outdoor advertising
// =====================================================

export interface ImpressionCalculationParams {
  daily_passengers: number;
  vehicular_traffic: number;
  pedestrian_footfall: number;
  dwell_time_seconds: number;
  bus_stop_type?: 'standard' | 'sheltered' | 'premium';
  lighting_conditions?: 'excellent' | 'good' | 'poor';
  visibility_score?: number; // 0-100
}

export interface ImpressionResults {
  bus_passenger_impressions: number;
  vehicular_impressions: number;
  pedestrian_impressions: number;
  total_daily_impressions: number;
  total_monthly_impressions: number;
  adjusted_monthly_impressions: number; // After quality adjustments
  impression_confidence: number; // 0-1
}

export interface CPMCalculationParams {
  monthly_impressions: number;
  commercial_score: number; // 0-100 (from commercial context analysis)
  infrastructure_score: number; // 0-100 (from infrastructure scoring)
  visibility_score: number; // 0-100 (from location intelligence)
  locality_multiplier: number; // From localities table (0.5-2.0)
  planning_likelihood: number; // 0-100 (from planning analysis)
  competition_level: 'low' | 'medium' | 'high'; // From POI density
}

export interface CPMResults {
  base_cpm: number; // €10-15 base for Malta
  commercial_multiplier: number; // 0.5-2.0
  infrastructure_multiplier: number; // 0.8-1.5
  visibility_multiplier: number; // 0.7-1.3
  locality_multiplier: number; // 0.5-2.0
  planning_multiplier: number; // 0.8-1.2
  competition_multiplier: number; // 0.9-1.1
  final_cpm: number; // Adjusted CPM
  recommended_monthly_rate: number; // € rate for billboard rental
  annual_revenue_potential: number; // € annual revenue
  roi_estimate: number; // Expected ROI percentage
}

export interface CommercialViabilityScore {
  overall_score: number; // 0-100
  impression_score: number; // 0-100
  location_score: number; // 0-100
  infrastructure_score: number; // 0-100
  planning_score: number; // 0-100
  commercial_score: number; // 0-100
  risk_assessment: 'low' | 'medium' | 'high' | 'critical';
  recommended_action: 'proceed' | 'review' | 'avoid';
}

export class CPMCalculationService {
  private readonly MALTA_BASE_CPM = 12; // €12 base CPM for Malta outdoor advertising
  private readonly DAYS_PER_MONTH = 30.44; // Average days per month

  /**
   * Calculate daily and monthly impressions for a bus stop
   */
  calculateImpressions(params: ImpressionCalculationParams): ImpressionResults {
    const {
      daily_passengers,
      vehicular_traffic,
      pedestrian_footfall,
      dwell_time_seconds,
      bus_stop_type = 'standard',
      lighting_conditions = 'good',
      visibility_score = 70,
    } = params;

    // Bus passenger impressions (Malta-specific: 2 views per passenger)
    const base_bus_impressions = daily_passengers * 2;

    // Adjust for bus stop type
    const bus_type_multiplier = {
      standard: 1.0,
      sheltered: 1.2, // Better visibility and dwell time
      premium: 1.4,   // Enhanced shelter and lighting
    }[bus_stop_type];

    const bus_passenger_impressions = Math.round(base_bus_impressions * bus_type_multiplier);

    // Vehicular impressions (1 view per vehicle, adjusted for speed)
    // Malta has slower traffic in urban areas
    const base_vehicular_impressions = vehicular_traffic * 0.8; // 80% visibility rate
    const vehicular_impressions = Math.round(base_vehicular_impressions);

    // Pedestrian impressions (based on dwell time and footfall)
    const dwell_minutes = dwell_time_seconds / 60;
    const dwell_multiplier = Math.min(3.0, Math.max(0.5, dwell_minutes)); // 0.5x to 3x based on dwell time

    // Adjust for lighting and visibility
    const lighting_multiplier = {
      excellent: 1.2,
      good: 1.0,
      poor: 0.7,
    }[lighting_conditions];

    const visibility_multiplier = visibility_score / 100; // 0-1 multiplier

    const base_pedestrian_impressions = pedestrian_footfall * dwell_multiplier;
    const pedestrian_impressions = Math.round(
      base_pedestrian_impressions * lighting_multiplier * visibility_multiplier
    );

    // Total calculations
    const total_daily_impressions = bus_passenger_impressions + vehicular_impressions + pedestrian_impressions;
    const total_monthly_impressions = Math.round(total_daily_impressions * this.DAYS_PER_MONTH);

    // Quality adjustments for more realistic estimates
    const quality_adjustment = this.calculateQualityAdjustment(params);
    const adjusted_monthly_impressions = Math.round(total_monthly_impressions * quality_adjustment);

    // Calculate confidence based on data completeness
    const impression_confidence = this.calculateImpressionConfidence(params);

    return {
      bus_passenger_impressions,
      vehicular_impressions,
      pedestrian_impressions,
      total_daily_impressions,
      total_monthly_impressions,
      adjusted_monthly_impressions,
      impression_confidence,
    };
  }

  /**
   * Calculate CPM and commercial viability
   */
  calculateCPM(params: CPMCalculationParams): CPMResults {
    const {
      monthly_impressions,
      commercial_score,
      infrastructure_score,
      visibility_score,
      locality_multiplier,
      planning_likelihood,
      competition_level,
    } = params;

    // Base CPM for Malta outdoor advertising market
    const base_cpm = this.MALTA_BASE_CPM;

    // Commercial viability multiplier (0.5x - 2.0x)
    // Higher commercial score = higher CPM potential
    const commercial_multiplier = 0.5 + (commercial_score / 100) * 1.5;

    // Infrastructure quality multiplier (0.8x - 1.5x)
    // Better infrastructure = higher CPM potential
    const infrastructure_multiplier = 0.8 + (infrastructure_score / 100) * 0.7;

    // Visibility multiplier (0.7x - 1.3x)
    const visibility_multiplier = 0.7 + (visibility_score / 100) * 0.6;

    // Planning likelihood multiplier (0.8x - 1.2x)
    // Higher planning success = higher CPM potential
    const planning_multiplier = 0.8 + (planning_likelihood / 100) * 0.4;

    // Competition multiplier (0.9x - 1.1x)
    // High competition slightly increases CPM, low competition slightly decreases
    const competition_multiplier = {
      low: 0.95,    // Less competition = slightly lower CPM
      medium: 1.0,  // Balanced market
      high: 1.05,   // High competition = slightly higher CPM
    }[competition_level];

    // Calculate final CPM
    const final_cpm = base_cpm *
      commercial_multiplier *
      infrastructure_multiplier *
      visibility_multiplier *
      locality_multiplier *
      planning_multiplier *
      competition_multiplier;

    // Round to 2 decimal places
    const rounded_cpm = Math.round(final_cpm * 100) / 100;

    // Calculate monthly revenue (impressions / 1000 * CPM)
    const recommended_monthly_rate = Math.round((monthly_impressions / 1000) * rounded_cpm);

    // Annual revenue potential
    const annual_revenue_potential = recommended_monthly_rate * 12;

    // Estimated ROI (industry average 15-25% for outdoor advertising)
    const roi_estimate = 20; // Conservative estimate

    return {
      base_cpm,
      commercial_multiplier: Math.round(commercial_multiplier * 100) / 100,
      infrastructure_multiplier: Math.round(infrastructure_multiplier * 100) / 100,
      visibility_multiplier: Math.round(visibility_multiplier * 100) / 100,
      locality_multiplier,
      planning_multiplier: Math.round(planning_multiplier * 100) / 100,
      competition_multiplier,
      final_cpm: rounded_cpm,
      recommended_monthly_rate,
      annual_revenue_potential,
      roi_estimate,
    };
  }

  /**
   * Calculate overall commercial viability score
   */
  calculateCommercialViability(
    impressionResults: ImpressionResults,
    cpmResults: CPMResults,
    additionalFactors: {
      planning_score: number;
      commercial_context_score: number;
      infrastructure_score: number;
      location_score: number;
    }
  ): CommercialViabilityScore {
    const { planning_score, commercial_context_score, infrastructure_score, location_score } = additionalFactors;

    // Weight different factors for overall score
    const weights = {
      impressions: 0.25,  // 25% - Traffic/impression potential
      location: 0.20,     // 20% - Geographic advantages
      infrastructure: 0.20, // 20% - Site quality
      planning: 0.15,     // 15% - Regulatory feasibility
      commercial: 0.20,   // 20% - Business environment
    };

    // Normalize impression score (0-100 based on monthly impressions)
    const impression_score = Math.min(100, Math.max(0,
      (impressionResults.adjusted_monthly_impressions / 50000) * 100 // 50K impressions = 100 score
    ));

    // Calculate weighted overall score
    const overall_score = Math.round(
      impression_score * weights.impressions +
      location_score * weights.location +
      infrastructure_score * weights.infrastructure +
      planning_score * weights.planning +
      commercial_context_score * weights.commercial
    );

    // Risk assessment based on score and planning likelihood
    let risk_assessment: 'low' | 'medium' | 'high' | 'critical';
    if (overall_score >= 75 && planning_score >= 70) {
      risk_assessment = 'low';
    } else if (overall_score >= 60 && planning_score >= 50) {
      risk_assessment = 'medium';
    } else if (overall_score >= 40 || planning_score >= 30) {
      risk_assessment = 'high';
    } else {
      risk_assessment = 'critical';
    }

    // Recommended action
    let recommended_action: 'proceed' | 'review' | 'avoid';
    if (risk_assessment === 'low') {
      recommended_action = 'proceed';
    } else if (risk_assessment === 'medium') {
      recommended_action = 'review';
    } else {
      recommended_action = 'avoid';
    }

    return {
      overall_score,
      impression_score: Math.round(impression_score),
      location_score,
      infrastructure_score,
      planning_score,
      commercial_score: commercial_context_score,
      risk_assessment,
      recommended_action,
    };
  }

  /**
   * Calculate quality adjustment factor for more realistic impressions
   */
  private calculateQualityAdjustment(params: ImpressionCalculationParams): number {
    const { visibility_score = 70, lighting_conditions = 'good', bus_stop_type = 'standard' } = params;

    let adjustment = 1.0;

    // Visibility adjustment
    adjustment *= (visibility_score / 100) * 0.2 + 0.8; // 80-100% of base

    // Lighting adjustment
    const lighting_adjustment = {
      excellent: 1.1,
      good: 1.0,
      poor: 0.8,
    }[lighting_conditions];
    adjustment *= lighting_adjustment;

    // Bus stop type adjustment (already partially accounted for in impressions)
    const type_adjustment = {
      standard: 0.95, // Slightly conservative for standard stops
      sheltered: 1.0,
      premium: 1.05,
    }[bus_stop_type];
    adjustment *= type_adjustment;

    // Seasonal adjustment (Malta tourism patterns)
    // Assume calculations are for peak season, adjust down slightly for annual average
    adjustment *= 0.85;

    return Math.max(0.5, Math.min(1.5, adjustment)); // Clamp between 50% and 150%
  }

  /**
   * Calculate confidence level for impression estimates
   */
  private calculateImpressionConfidence(params: ImpressionCalculationParams): number {
    const {
      daily_passengers,
      vehicular_traffic,
      pedestrian_footfall,
      visibility_score = 70,
    } = params;

    let confidence = 0.5; // Base confidence

    // Data completeness boosts confidence
    if (daily_passengers > 0) confidence += 0.1;
    if (vehicular_traffic > 0) confidence += 0.1;
    if (pedestrian_footfall > 0) confidence += 0.1;
    if (visibility_score > 0) confidence += 0.1;

    // Data quality boosts confidence
    if (daily_passengers > 100) confidence += 0.05; // Substantial passenger data
    if (vehicular_traffic > 500) confidence += 0.05; // Substantial traffic data

    // Visibility quality boosts confidence
    if (visibility_score >= 80) confidence += 0.1; // High visibility = high confidence

    return Math.min(0.95, confidence); // Cap at 95% (no estimate is perfect)
  }

  /**
   * Get industry benchmarks for Malta outdoor advertising
   */
  getIndustryBenchmarks() {
    return {
      average_cpm: 12, // €12 average CPM
      premium_cpm: 18, // €18 for prime locations
      low_cpm: 8,      // €8 for poor locations
      average_monthly_impressions: 25000, // 25K impressions/month
      high_performer_threshold: 50000,    // 50K+ = high performer
      roi_range: { min: 15, max: 25 },    // 15-25% typical ROI
      payback_period_months: 24,           // 2 years typical payback
    };
  }

  /**
   * Validate calculation inputs
   */
  validateInputs(params: ImpressionCalculationParams | CPMCalculationParams): {
    is_valid: boolean;
    errors: string[];
    warnings: string[];
  } {
    const errors: string[] = [];
    const warnings: string[] = [];

    if ('daily_passengers' in params) {
      // Impression calculation validation
      const imp = params as ImpressionCalculationParams;

      if (imp.daily_passengers < 0) errors.push('Daily passengers cannot be negative');
      if (imp.vehicular_traffic < 0) errors.push('Vehicular traffic cannot be negative');
      if (imp.pedestrian_footfall < 0) errors.push('Pedestrian footfall cannot be negative');
      if (imp.dwell_time_seconds < 0 || imp.dwell_time_seconds > 3600) {
        errors.push('Dwell time must be between 0 and 3600 seconds');
      }

      if (imp.daily_passengers === 0 && imp.vehicular_traffic === 0 && imp.pedestrian_footfall === 0) {
        warnings.push('All traffic metrics are zero - impression estimates will be zero');
      }
    } else {
      // CPM calculation validation
      const cpm = params as CPMCalculationParams;

      if (cpm.monthly_impressions < 0) errors.push('Monthly impressions cannot be negative');
      if (cpm.commercial_score < 0 || cpm.commercial_score > 100) {
        errors.push('Commercial score must be between 0 and 100');
      }
      if (cpm.locality_multiplier < 0.1 || cpm.locality_multiplier > 5.0) {
        warnings.push('Locality multiplier seems unusual (typical range: 0.5-2.0)');
      }
    }

    return {
      is_valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}
