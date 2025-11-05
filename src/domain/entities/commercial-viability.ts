// =====================================================
// COMMERCIAL VIABILITY MODULE TYPES
// =====================================================

import { BaseEntity } from './index';

// =====================================================
// COMMERCIAL VIABILITY ENTITY
// =====================================================

export interface CommercialViability extends BaseEntity {
  stop_id: string;

  // Impression calculations
  bus_passenger_daily_impressions?: number;
  vehicular_daily_impressions?: number;
  pedestrian_daily_impressions?: number;
  total_daily_impressions?: number;
  total_monthly_impressions?: number;
  adjusted_monthly_impressions?: number;
  impression_confidence?: number;

  // CPM calculations
  base_cpm?: number;
  commercial_multiplier?: number;
  infrastructure_multiplier?: number;
  visibility_multiplier?: number;
  locality_multiplier?: number;
  planning_multiplier?: number;
  competition_multiplier?: number;
  final_cpm?: number;
  recommended_monthly_rate?: number;
  annual_revenue_potential?: number;
  roi_estimate?: number;

  // Viability scores
  overall_viability_score?: number;
  impression_score?: number;
  location_score?: number;
  infrastructure_score?: number;
  planning_score?: number;
  commercial_score?: number;
  risk_assessment?: 'low' | 'medium' | 'high' | 'critical';
  recommended_action?: 'proceed' | 'review' | 'avoid';

  // Metadata
  calculation_date?: string;
  data_sources?: Record<string, any>;
  calculation_version?: string;
  confidence_level?: number;
}

// =====================================================
// TRAFFIC IMPRESSION DATA ENTITY
// =====================================================

export interface TrafficImpressionData extends BaseEntity {
  stop_id: string;

  // Raw traffic data
  daily_passengers?: number;
  vehicular_traffic?: number;
  pedestrian_footfall?: number;
  dwell_time_seconds?: number;

  // Quality indicators
  passenger_data_source?: string;
  traffic_data_source?: string;
  pedestrian_data_source?: string;
  dwell_time_source?: string;

  // Bus stop characteristics
  bus_stop_type?: 'standard' | 'sheltered' | 'premium';
  lighting_conditions?: 'excellent' | 'good' | 'poor';
  visibility_score?: number;

  // Metadata
  data_collection_date?: string;
  data_valid_until?: string;
  confidence_level?: number;
}

// =====================================================
// COMMERCIAL CONTEXT SCORES ENTITY
// =====================================================

export interface CommercialContextScores extends BaseEntity {
  stop_id: string;

  // Commercial context analysis
  poi_density_score?: number;
  retail_proximity_score?: number;
  dining_proximity_score?: number;
  accommodation_proximity_score?: number;
  competition_level?: 'low' | 'medium' | 'high';

  // Business environment indicators
  daytime_activity_score?: number;
  evening_activity_score?: number;
  weekend_activity_score?: number;

  // Overall commercial score
  overall_commercial_score?: number;

  // POI data
  poi_data?: Record<string, any>;

  // Additional properties for UI display
  total_pois?: number;
  commercial_score?: number;
  footfall_potential?: number;
  pois_by_type?: Record<string, number>;
  directional_data?: Record<string, any>;
  analysis_insights?: string[];
  business_hours_score?: number;
  peak_flow_times?: string[];
  analysis_date?: string;

  // Analysis metadata
  data_sources?: string[];
  analysis_version?: string;
}

// =====================================================
// CPM CALCULATION INTERFACES
// =====================================================

export interface ImpressionCalculationParams {
  daily_passengers: number;
  vehicular_traffic: number;
  pedestrian_footfall: number;
  dwell_time_seconds: number;
  bus_stop_type?: 'standard' | 'sheltered' | 'premium';
  lighting_conditions?: 'excellent' | 'good' | 'poor';
  visibility_score?: number;
}

export interface ImpressionResults {
  bus_passenger_impressions: number;
  vehicular_impressions: number;
  pedestrian_impressions: number;
  total_daily_impressions: number;
  total_monthly_impressions: number;
  adjusted_monthly_impressions: number;
  impression_confidence: number;
}

export interface CPMCalculationParams {
  monthly_impressions: number;
  commercial_score: number;
  infrastructure_score: number;
  visibility_score: number;
  locality_multiplier: number;
  planning_likelihood: number;
  competition_level: 'low' | 'medium' | 'high';
}

export interface CPMResults {
  base_cpm: number;
  commercial_multiplier: number;
  infrastructure_multiplier: number;
  visibility_multiplier: number;
  locality_multiplier: number;
  planning_multiplier: number;
  competition_multiplier: number;
  final_cpm: number;
  recommended_monthly_rate: number;
  annual_revenue_potential: number;
  roi_estimate: number;
}

export interface CommercialViabilityScore {
  overall_score: number;
  impression_score: number;
  location_score: number;
  infrastructure_score: number;
  planning_score: number;
  commercial_score: number;
  risk_assessment: 'low' | 'medium' | 'high' | 'critical';
  recommended_action: 'proceed' | 'review' | 'avoid';
}

// =====================================================
// INDUSTRY BENCHMARKS
// =====================================================

export interface IndustryBenchmarks {
  average_cpm: number;
  premium_cpm: number;
  low_cpm: number;
  average_monthly_impressions: number;
  high_performer_threshold: number;
  roi_range: { min: number; max: number };
  payback_period_months: number;
}
