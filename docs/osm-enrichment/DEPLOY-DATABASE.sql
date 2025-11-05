-- =====================================================
-- OSM ENRICHMENT - DATABASE MIGRATION
-- =====================================================
-- Project: dmejdxjbvzltxwrafdub
-- Date: 2025-10-31
-- Description: Creates 5 tables, indexes, views, and RLS policies
-- =====================================================

-- STEP 1: CREATE TABLES
-- =====================================================

BEGIN;

-- Drop existing tables (in reverse dependency order)
DROP TABLE IF EXISTS site_audience_profiles CASCADE;
DROP TABLE IF EXISTS site_location_intelligence CASCADE;
DROP TABLE IF EXISTS osm_enrichment_data CASCADE;
DROP TABLE IF EXISTS osm_job_queue CASCADE;
DROP TABLE IF EXISTS api_integrations CASCADE;

-- Drop existing views
DROP VIEW IF EXISTS site_intelligence_summary CASCADE;
DROP VIEW IF EXISTS programmatic_inventory CASCADE;

-- 1. OSM Enrichment Data (Raw)
CREATE TABLE osm_enrichment_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  query_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  query_radius_meters INT NOT NULL,
  osm_response JSONB NOT NULL,
  poi_counts_50m JSONB,
  poi_counts_100m JSONB,
  poi_counts_250m JSONB,
  poi_counts_500m JSONB,
  road_name TEXT,
  road_type TEXT,
  speed_limit INT,
  lanes INT,
  has_sidewalk BOOLEAN,
  has_lighting BOOLEAN,
  nearest_intersection_distance FLOAT,
  distance_to_coast FLOAT,
  nearest_landmark TEXT,
  locality TEXT,
  district TEXT,
  completeness_score FLOAT,
  data_source TEXT DEFAULT 'overpass',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Site Location Intelligence (Processed)
CREATE TABLE site_location_intelligence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL UNIQUE REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  enrichment_data_id UUID REFERENCES osm_enrichment_data(id),
  walkability_score FLOAT,
  commercial_intensity FLOAT,
  tourism_score FLOAT,
  transit_connectivity FLOAT,
  visibility_score FLOAT,
  zone_type TEXT,
  zone_subtype TEXT,
  catchment_area TEXT,
  planning_zone TEXT,
  audience_primary TEXT,
  audience_primary_confidence FLOAT,
  audience_secondary TEXT,
  audience_secondary_confidence FLOAT,
  audience_tertiary TEXT,
  audience_tertiary_confidence FLOAT,
  demographic_age_range TEXT,
  demographic_income_level TEXT,
  demographic_languages JSONB,
  premium_tier INT CHECK (premium_tier BETWEEN 1 AND 5),
  targeting_tags JSONB,
  campaign_categories JSONB,
  brand_affinities JSONB,
  daily_impressions_estimate INT,
  dwell_time_seconds INT,
  engagement_potential TEXT,
  seasonal_variance JSONB,
  time_of_day_modifiers JSONB,
  peak_hours JSONB,
  peak_days JSONB,
  base_rate_multiplier FLOAT,
  suggested_cpm DECIMAL(10, 2),
  intelligence_version INT DEFAULT 1,
  calculated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Site Audience Profiles
CREATE TABLE site_audience_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  intelligence_id UUID REFERENCES site_location_intelligence(id),
  segment_name TEXT NOT NULL,
  segment_type TEXT NOT NULL,
  segment_percentage FLOAT,
  characteristics JSONB,
  behavioral_tags JSONB,
  time_patterns JSONB,
  seasonal_patterns JSONB,
  attention_level TEXT,
  receptivity_score FLOAT,
  data_source TEXT,
  confidence_score FLOAT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. OSM Job Queue
CREATE TABLE osm_job_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES bus_stop_refs(id) ON DELETE SET NULL,
  job_type TEXT NOT NULL,
  job_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (job_status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  priority INT DEFAULT 0,
  request_config JSONB,
  total_queries INT,
  completed_queries INT DEFAULT 0,
  failed_queries INT DEFAULT 0,
  progress_percentage FLOAT GENERATED ALWAYS AS 
    (CASE WHEN total_queries > 0 
     THEN (completed_queries::FLOAT / total_queries * 100) 
     ELSE 0 END) STORED,
  result_data JSONB,
  error_message TEXT,
  error_details JSONB,
  retry_count INT DEFAULT 0,
  max_retries INT DEFAULT 3,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  next_retry_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. API Integrations
CREATE TABLE api_integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  integration_name TEXT NOT NULL UNIQUE,
  integration_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'testing')),
  secret_vault_name TEXT, -- Reference to Supabase Vault secret (e.g., 'TOMTOM_API_KEY')
  base_url TEXT,
  rate_limit_per_minute INT,
  rate_limit_per_day INT,
  custom_config JSONB,
  total_requests INT DEFAULT 0,
  total_requests_today INT DEFAULT 0,
  last_request_at TIMESTAMPTZ,
  requests_reset_at DATE DEFAULT CURRENT_DATE,
  estimated_monthly_cost DECIMAL(10, 2),
  actual_monthly_cost DECIMAL(10, 2),
  cost_per_request DECIMAL(10, 4),
  alert_threshold_percentage INT DEFAULT 80,
  alert_email TEXT,
  last_alert_sent_at TIMESTAMPTZ,
  health_status TEXT CHECK (health_status IN ('healthy', 'degraded', 'down', NULL)),
  last_health_check_at TIMESTAMPTZ,
  health_check_interval_minutes INT DEFAULT 30,
  created_by UUID REFERENCES auth.users(id),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;

-- =====================================================
-- STEP 2: CREATE INDEXES
-- =====================================================

-- OSM Enrichment Data Indexes
CREATE INDEX idx_osm_enrichment_site_id ON osm_enrichment_data(site_id);
CREATE INDEX idx_osm_enrichment_timestamp ON osm_enrichment_data(query_timestamp DESC);
CREATE INDEX idx_osm_enrichment_radius ON osm_enrichment_data(query_radius_meters);
CREATE INDEX idx_osm_poi_counts_50m ON osm_enrichment_data USING GIN(poi_counts_50m);
CREATE INDEX idx_osm_poi_counts_250m ON osm_enrichment_data USING GIN(poi_counts_250m);
CREATE INDEX idx_osm_poi_counts_500m ON osm_enrichment_data USING GIN(poi_counts_500m);

-- Location Intelligence Indexes
CREATE INDEX idx_location_intelligence_site_id ON site_location_intelligence(site_id);
CREATE INDEX idx_location_intelligence_zone_type ON site_location_intelligence(zone_type);
CREATE INDEX idx_location_intelligence_audience_primary ON site_location_intelligence(audience_primary);
CREATE INDEX idx_location_intelligence_premium_tier ON site_location_intelligence(premium_tier DESC);
CREATE INDEX idx_location_intelligence_expires_at ON site_location_intelligence(expires_at);
CREATE INDEX idx_location_intelligence_targeting_tags ON site_location_intelligence USING GIN(targeting_tags);
CREATE INDEX idx_location_intelligence_campaign_categories ON site_location_intelligence USING GIN(campaign_categories);

-- Audience Profiles Indexes
CREATE INDEX idx_audience_profiles_site_id ON site_audience_profiles(site_id);
CREATE INDEX idx_audience_profiles_segment_type ON site_audience_profiles(segment_type);
CREATE INDEX idx_audience_profiles_confidence ON site_audience_profiles(confidence_score DESC);
CREATE INDEX idx_audience_profiles_characteristics ON site_audience_profiles USING GIN(characteristics);
CREATE INDEX idx_audience_profiles_behavioral_tags ON site_audience_profiles USING GIN(behavioral_tags);

-- Job Queue Indexes
CREATE INDEX idx_osm_jobs_site_id ON osm_job_queue(site_id);
CREATE INDEX idx_osm_jobs_status ON osm_job_queue(job_status);
CREATE INDEX idx_osm_jobs_priority ON osm_job_queue(priority DESC, created_at);
CREATE INDEX idx_osm_jobs_next_retry ON osm_job_queue(next_retry_at) 
  WHERE job_status = 'failed' AND retry_count < max_retries;

-- API Integrations Indexes
CREATE INDEX idx_api_integrations_name ON api_integrations(integration_name);
CREATE INDEX idx_api_integrations_status ON api_integrations(status);
CREATE INDEX idx_api_integrations_type ON api_integrations(integration_type);
CREATE INDEX idx_api_integrations_health ON api_integrations(health_status);

-- =====================================================
-- STEP 3: CREATE VIEWS
-- =====================================================

-- Site Intelligence Summary View
CREATE OR REPLACE VIEW site_intelligence_summary AS
SELECT
  ps.id AS site_id,
  ps.tm_ref AS site_code,
  ps.street_name AS site_name,
  ps.lat AS latitude,
  ps.lng AS longitude,
  ps.locality,
  std.average_daily_traffic,
  std.functional_road_class,
  std.road_class_name,
  std.street_name AS traffic_street_name,
  sli.walkability_score,
  sli.commercial_intensity,
  sli.tourism_score,
  sli.transit_connectivity,
  sli.visibility_score,
  sli.zone_type,
  sli.audience_primary,
  sli.audience_primary_confidence,
  sli.premium_tier,
  sli.targeting_tags,
  sli.daily_impressions_estimate,
  sli.suggested_cpm,
  scps.overall_score AS council_score,
  scps.priority_tier AS council_tier,
  sfps.overall_score AS faces_score,
  sfps.priority_tier AS faces_tier,
  sli.calculated_at AS intelligence_updated_at,
  std.imported_at AS traffic_updated_at
FROM bus_stop_refs ps
LEFT JOIN site_traffic_data std ON std.site_id = ps.id AND std.is_current = true
LEFT JOIN site_location_intelligence sli ON sli.site_id = ps.id
LEFT JOIN site_council_priority_scores scps ON scps.site_id = ps.id
LEFT JOIN site_faces_priority_scores sfps ON sfps.site_id = ps.id;

-- Programmatic Inventory View
CREATE OR REPLACE VIEW programmatic_inventory AS
SELECT
  ps.tm_ref AS asset_id,
  ps.street_name AS name,
  ps.lat,
  ps.lng,
  ps.locality,
  true AS available,
  'bus_shelter' AS format,
  COALESCE(std.average_daily_traffic, 0) * 365 AS daily_impressions,
  std.average_daily_traffic AS vehicle_traffic,
  180 AS dwell_time_seconds,
  sli.zone_type,
  sli.tourism_score,
  sli.commercial_intensity,
  sli.premium_tier,
  sli.visibility_score,
  sli.audience_primary AS primary_demographic,
  sli.audience_primary_confidence,
  sli.targeting_tags AS categories,
  sli.campaign_categories AS brand_categories,
  sli.peak_hours,
  sli.peak_days,
  sli.seasonal_variance,
  sli.suggested_cpm AS base_cpm,
  sli.base_rate_multiplier AS tier_multiplier,
  sli.time_of_day_modifiers
FROM bus_stop_refs ps
LEFT JOIN site_traffic_data std ON std.site_id = ps.id AND std.is_current = true
LEFT JOIN site_location_intelligence sli ON sli.site_id = ps.id
WHERE sli.id IS NOT NULL;

-- =====================================================
-- STEP 4: ENABLE ROW LEVEL SECURITY
-- =====================================================

-- Row Level Security for api_integrations (Faces only)
ALTER TABLE api_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Faces users can view API integrations" ON api_integrations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role IN ('Owner', 'Admin')
    )
  );

CREATE POLICY "Faces admins can manage API integrations" ON api_integrations
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
        AND tm.role = 'Owner'
    )
  );

-- RLS for site_location_intelligence (Faces only for full access)
ALTER TABLE site_location_intelligence ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Everyone can view basic intelligence" ON site_location_intelligence
  FOR SELECT
  USING (true); -- Basic data visible to all authenticated users

CREATE POLICY "Faces can manage intelligence data" ON site_location_intelligence
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- =====================================================
-- STEP 5: SEED INITIAL DATA
-- =====================================================

-- Insert OpenStreetMap integration
INSERT INTO api_integrations (
  integration_name,
  integration_type,
  status,
  secret_vault_name,
  base_url,
  rate_limit_per_minute,
  rate_limit_per_day,
  custom_config
) VALUES (
  'openstreetmap',
  'data_source',
  'active',
  NULL, -- OpenStreetMap Overpass API is public, no key needed
  'https://overpass-api.de/api/interpreter',
  60,
  10000,
  '{"timeout": 180, "max_retries": 3}'::jsonb
) ON CONFLICT (integration_name) DO NOTHING;

-- Insert TomTom integration reference
INSERT INTO api_integrations (
  integration_name,
  integration_type,
  status,
  secret_vault_name,
  base_url,
  rate_limit_per_minute,
  rate_limit_per_day,
  custom_config
) VALUES (
  'tomtom',
  'data_source',
  'active',
  'TOMTOM_API_KEY', -- Reference to Supabase Vault secret
  'https://api.tomtom.com/traffic/trafficstats/trafficdensity/1',
  60,
  5000,
  '{"map_type": "ORBIS", "probe_source": "ALL"}'::jsonb
) ON CONFLICT (integration_name) DO NOTHING;

-- =====================================================
-- DEPLOYMENT COMPLETE!
-- =====================================================
-- Next: Run validation queries to verify deployment
