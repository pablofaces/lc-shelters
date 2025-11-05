// OSM Enrichment Domain Entities
// Generated from database schema: 2025-10-31

export interface OSMEnrichmentData {
  id: string;
  site_id: string;
  query_timestamp: string;
  query_radius_meters: number;
  osm_response: Record<string, any>;
  poi_counts_50m?: Record<string, number>;
  poi_counts_100m?: Record<string, number>;
  poi_counts_250m?: Record<string, number>;
  poi_counts_500m?: Record<string, number>;
  road_name?: string;
  road_type?: string;
  speed_limit?: number;
  lanes?: number;
  has_sidewalk?: boolean;
  has_lighting?: boolean;
  nearest_intersection_distance?: number;
  distance_to_coast?: number;
  nearest_landmark?: string;
  locality?: string;
  district?: string;
  completeness_score?: number;
  data_source?: string;
  created_at: string;
  updated_at: string;
}

export interface SiteLocationIntelligence {
  id: string;
  site_id: string;
  enrichment_data_id?: string;
  walkability_score?: number;
  commercial_intensity?: number;
  tourism_score?: number;
  transit_connectivity?: number;
  visibility_score?: number;
  zone_type?: string;
  zone_subtype?: string;
  catchment_area?: string;
  planning_zone?: string;
  audience_primary?: string;
  audience_primary_confidence?: number;
  audience_secondary?: string;
  audience_secondary_confidence?: number;
  audience_tertiary?: string;
  audience_tertiary_confidence?: number;
  demographic_age_range?: string;
  demographic_income_level?: string;
  demographic_languages?: Record<string, any>;
  premium_tier?: number; // 1-5
  targeting_tags?: string[];
  campaign_categories?: string[];
  brand_affinities?: string[];
  daily_impressions_estimate?: number;
  dwell_time_seconds?: number;
  engagement_potential?: string;
  seasonal_variance?: Record<string, any>;
  time_of_day_modifiers?: Record<string, any>;
  peak_hours?: string[];
  peak_days?: string[];
  base_rate_multiplier?: number;
  suggested_cpm?: number;
  intelligence_version?: number;
  calculated_at?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface SiteAudienceProfile {
  id: string;
  site_id: string;
  intelligence_id?: string;
  segment_name: string;
  segment_type: string;
  segment_percentage?: number;
  characteristics?: Record<string, any>;
  behavioral_tags?: string[];
  time_patterns?: Record<string, any>;
  seasonal_patterns?: Record<string, any>;
  attention_level?: string;
  receptivity_score?: number;
  data_source?: string;
  confidence_score?: number;
  created_at: string;
  updated_at: string;
}

export interface OSMJob {
  id: string;
  site_id?: string;
  job_type: string;
  job_status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  priority?: number;
  request_config?: Record<string, any>;
  total_queries?: number;
  completed_queries?: number;
  failed_queries?: number;
  progress_percentage?: number;
  result_data?: Record<string, any>;
  error_message?: string;
  error_details?: Record<string, any>;
  retry_count?: number;
  max_retries?: number;
  submitted_at?: string;
  started_at?: string;
  completed_at?: string;
  failed_at?: string;
  next_retry_at?: string;
  created_at: string;
  updated_at: string;
}

export interface APIIntegration {
  id: string;
  integration_name: string;
  integration_type: string;
  status: 'active' | 'inactive' | 'testing';
  secret_vault_name?: string;
  base_url?: string;
  rate_limit_per_minute?: number;
  rate_limit_per_day?: number;
  custom_config?: Record<string, any>;
  total_requests?: number;
  total_requests_today?: number;
  last_request_at?: string;
  requests_reset_at?: string;
  estimated_monthly_cost?: number;
  actual_monthly_cost?: number;
  cost_per_request?: number;
  alert_threshold_percentage?: number;
  alert_email?: string;
  last_alert_sent_at?: string;
  health_status?: 'healthy' | 'degraded' | 'down';
  last_health_check_at?: string;
  health_check_interval_minutes?: number;
  created_by?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// View types
export interface SiteIntelligenceSummary {
  site_id: string;
  site_code?: string;
  site_name?: string;
  latitude?: number;
  longitude?: number;
  locality?: string;
  average_daily_traffic?: number;
  functional_road_class?: number;
  road_class_name?: string;
  traffic_street_name?: string;
  walkability_score?: number;
  commercial_intensity?: number;
  tourism_score?: number;
  transit_connectivity?: number;
  visibility_score?: number;
  zone_type?: string;
  audience_primary?: string;
  audience_primary_confidence?: number;
  premium_tier?: number;
  targeting_tags?: string[];
  daily_impressions_estimate?: number;
  suggested_cpm?: number;
  council_score?: number;
  council_tier?: number;
  faces_score?: number;
  faces_tier?: number;
  intelligence_updated_at?: string;
  traffic_updated_at?: string;
}

export interface ProgrammaticInventory {
  asset_id: string;
  name: string;
  lat: number;
  lng: number;
  locality?: string;
  available: boolean;
  format: string;
  daily_impressions: number;
  vehicle_traffic?: number;
  dwell_time_seconds: number;
  zone_type?: string;
  tourism_score?: number;
  commercial_intensity?: number;
  premium_tier?: number;
  visibility_score?: number;
  primary_demographic?: string;
  audience_primary_confidence?: number;
  categories?: string[];
  brand_categories?: string[];
  peak_hours?: string[];
  peak_days?: string[];
  seasonal_variance?: Record<string, any>;
  base_cpm?: number;
  tier_multiplier?: number;
  time_of_day_modifiers?: Record<string, any>;
}

// Insert types (for creating new records)
export type OSMEnrichmentDataInsert = Omit<OSMEnrichmentData, 'id' | 'created_at' | 'updated_at'>;
export type SiteLocationIntelligenceInsert = Omit<SiteLocationIntelligence, 'id' | 'created_at' | 'updated_at'>;
export type SiteAudienceProfileInsert = Omit<SiteAudienceProfile, 'id' | 'created_at' | 'updated_at'>;
export type OSMJobInsert = Omit<OSMJob, 'id' | 'created_at' | 'updated_at' | 'progress_percentage'>;
export type APIIntegrationInsert = Omit<APIIntegration, 'id' | 'created_at' | 'updated_at'>;

// Update types (for updating existing records)
export type OSMEnrichmentDataUpdate = Partial<OSMEnrichmentDataInsert>;
export type SiteLocationIntelligenceUpdate = Partial<SiteLocationIntelligenceInsert>;
export type SiteAudienceProfileUpdate = Partial<SiteAudienceProfileInsert>;
export type OSMJobUpdate = Partial<OSMJobInsert>;
export type APIIntegrationUpdate = Partial<APIIntegrationInsert>;
