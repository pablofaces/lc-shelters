-- Traffic Priority Scoring System - Database Schema Migration
-- Phase 1: Foundation (Week 1-2)
-- File: supabase/migrations/20251028_traffic_priority_schema.sql

-- =====================================================
-- POTENTIAL SITES TABLE (2000+ bus stop locations)
-- =====================================================

CREATE TABLE IF NOT EXISTS potential_sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_code VARCHAR(50) UNIQUE NOT NULL,
  site_name VARCHAR(255) NOT NULL,
  location GEOGRAPHY(POINT, 4326) NOT NULL, -- WGS84 lat/lon
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,

  -- Bus passenger data (for Council scoring)
  annual_bus_passengers INTEGER,
  bus_passengers_monthly INTEGER,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_latitude CHECK (latitude >= -90 AND latitude <= 90),
  CONSTRAINT valid_longitude CHECK (longitude >= -180 AND longitude <= 180),
  CONSTRAINT passenger_data_consistency CHECK (
    (annual_bus_passengers IS NULL AND bus_passengers_monthly IS NULL) OR
    (annual_bus_passengers IS NOT NULL AND bus_passengers_monthly IS NOT NULL)
  )
);

-- =====================================================
-- TRAFFIC DATA TABLE (TomTom results, versioned)
-- =====================================================

CREATE TABLE IF NOT EXISTS site_traffic_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES potential_sites(id) ON DELETE CASCADE,

  -- TomTom data
  functional_road_class INTEGER, -- 0-8 (0=Motorway, 8=Other)
  road_class_name VARCHAR(50),
  street_name VARCHAR(255),
  speed_limit INTEGER, -- km/h
  segment_length DECIMAL(8, 2), -- meters
  segment_shape JSONB, -- GeoJSON LineString

  -- Traffic metrics
  total_probe_count BIGINT, -- Total vehicle passages
  average_daily_traffic INTEGER, -- Calculated daily average
  hourly_traffic JSONB, -- Optional: hourly breakdown

  -- Data versioning
  quarter VARCHAR(20), -- e.g., 'Q4_2024', 'Q1_2025'
  is_baseline BOOLEAN DEFAULT FALSE, -- First data import
  is_current BOOLEAN DEFAULT TRUE, -- Latest data for this site

  -- Metadata
  data_source VARCHAR(50) DEFAULT 'tomtom', -- 'tomtom', 'manual'
  confidence_score DECIMAL(3,2), -- 0.00-1.00
  imported_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_frc CHECK (functional_road_class >= 0 AND functional_road_class <= 8),
  CONSTRAINT valid_quarter CHECK (quarter ~ '^Q[1-4]_\d{4}$'),
  CONSTRAINT baseline_current_exclusive CHECK (
    NOT (is_baseline = TRUE AND is_current = FALSE)
  )
);

-- =====================================================
-- COUNCIL PRIORITY SCORES (public service focus)
-- =====================================================

CREATE TABLE IF NOT EXISTS site_council_priority_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES potential_sites(id) ON DELETE CASCADE,

  -- Scoring components (70% passengers + 15% accessibility + 15% coverage)
  bus_passenger_score DECIMAL(5,3), -- 0.000-1.000
  accessibility_score DECIMAL(5,3), -- 0.000-1.000
  service_coverage_score DECIMAL(5,3), -- 0.000-1.000

  -- Overall score and tier
  overall_score DECIMAL(5,3) NOT NULL, -- 0.000-1.000
  priority_tier INTEGER NOT NULL, -- 1-10 (1=highest priority)

  -- Metadata
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_scores CHECK (
    bus_passenger_score >= 0 AND bus_passenger_score <= 1 AND
    accessibility_score >= 0 AND accessibility_score <= 1 AND
    service_coverage_score >= 0 AND service_coverage_score <= 1 AND
    overall_score >= 0 AND overall_score <= 1
  ),
  CONSTRAINT valid_tier CHECK (priority_tier >= 1 AND priority_tier <= 10),

  UNIQUE(site_id) -- One score per site
);

-- =====================================================
-- FACES PRIORITY SCORES (commercial focus, Faces-only)
-- =====================================================

CREATE TABLE IF NOT EXISTS site_faces_priority_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES potential_sites(id) ON DELETE CASCADE,

  -- Scoring components (35% traffic + 20% road class + 30% passengers + 10% peak + 5% consistency)
  traffic_volume_score DECIMAL(5,3), -- 0.000-1.000
  road_classification_score DECIMAL(5,3), -- 0.000-1.000
  bus_passenger_score DECIMAL(5,3), -- 0.000-1.000
  peak_hour_score DECIMAL(5,3), -- 0.000-1.000
  consistency_score DECIMAL(5,3), -- 0.000-1.000

  -- Commercial metrics
  estimated_monthly_revenue DECIMAL(10,2), -- € per month
  estimated_yearly_revenue DECIMAL(12,2), -- € per year

  -- Overall score and tier
  overall_score DECIMAL(5,3) NOT NULL, -- 0.000-1.000
  priority_tier INTEGER NOT NULL, -- 1-10 (1=highest priority)

  -- Metadata
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_faces_scores CHECK (
    traffic_volume_score >= 0 AND traffic_volume_score <= 1 AND
    road_classification_score >= 0 AND road_classification_score <= 1 AND
    bus_passenger_score >= 0 AND bus_passenger_score <= 1 AND
    peak_hour_score >= 0 AND peak_hour_score <= 1 AND
    consistency_score >= 0 AND consistency_score <= 1 AND
    overall_score >= 0 AND overall_score <= 1
  ),
  CONSTRAINT valid_faces_tier CHECK (priority_tier >= 1 AND priority_tier <= 10),
  CONSTRAINT positive_revenue CHECK (
    estimated_monthly_revenue >= 0 AND estimated_yearly_revenue >= 0
  ),

  UNIQUE(site_id) -- One score per site
);

-- =====================================================
-- SHELVED PROJECTS REGISTRY (future co-funding)
-- =====================================================

CREATE TABLE IF NOT EXISTS shelved_projects_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,

  -- Priority scores at time of shelving
  council_priority_tier INTEGER,
  faces_priority_tier INTEGER,

  -- Decision metadata
  shelved_reason TEXT,
  shelved_by UUID REFERENCES auth.users(id),
  shelved_at TIMESTAMPTZ DEFAULT NOW(),

  -- Co-funding potential
  cofunding_candidate BOOLEAN DEFAULT FALSE,
  cofunding_potential_score DECIMAL(5,3), -- 0.000-1.000

  -- Review tracking
  last_reviewed_at TIMESTAMPTZ,
  next_review_date DATE,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_shelved_tiers CHECK (
    council_priority_tier >= 1 AND council_priority_tier <= 10 AND
    faces_priority_tier >= 1 AND faces_priority_tier <= 10
  ),
  CONSTRAINT valid_cofunding_score CHECK (
    cofunding_potential_score >= 0 AND cofunding_potential_score <= 1
  ),

  UNIQUE(project_id) -- One registry entry per project
);

-- =====================================================
-- TOMTOM JOB QUEUE (async processing)
-- =====================================================

CREATE TABLE IF NOT EXISTS tomtom_job_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES potential_sites(id) ON DELETE CASCADE,

  -- Job tracking
  tomtom_job_id VARCHAR(100), -- TomTom's job identifier
  job_status VARCHAR(20) DEFAULT 'pending', -- pending, processing, completed, failed
  job_type VARCHAR(20) DEFAULT 'bulk_import', -- bulk_import, manual_refresh

  -- Request data
  request_payload JSONB, -- Original request sent to TomTom
  date_range JSONB, -- {"from": "2024-10-01", "to": "2024-12-31"}

  -- Response data
  response_data JSONB, -- TomTom response (when completed)
  error_message TEXT,

  -- Processing metadata
  submitted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  processing_attempts INTEGER DEFAULT 0,
  max_attempts INTEGER DEFAULT 3,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_job_status CHECK (
    job_status IN ('pending', 'submitted', 'processing', 'completed', 'failed', 'cancelled')
  ),
  CONSTRAINT valid_job_type CHECK (
    job_type IN ('bulk_import', 'manual_refresh')
  ),
  CONSTRAINT processing_attempts_limit CHECK (processing_attempts <= max_attempts)
);

-- =====================================================
-- TRAFFIC DATA REFRESH LOG (manual refresh tracking)
-- =====================================================

CREATE TABLE IF NOT EXISTS traffic_data_refresh_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES potential_sites(id) ON DELETE CASCADE,

  -- Before/after comparison
  old_faces_tier INTEGER,
  new_faces_tier INTEGER,
  tier_change INTEGER, -- Positive = improved, Negative = worsened

  -- Data changes
  old_daily_traffic INTEGER,
  new_daily_traffic INTEGER,
  traffic_change_percent DECIMAL(6,2), -- Percentage change

  -- Refresh metadata
  refresh_reason VARCHAR(50), -- 'stale_data', 'high_value_project', 'tier_mismatch', 'area_development'
  requested_by UUID REFERENCES auth.users(id),
  refresh_cost DECIMAL(6,2), -- € cost of this refresh

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_refresh_reason CHECK (
    refresh_reason IN ('stale_data', 'high_value_project', 'tier_mismatch', 'area_development', 'manual')
  ),
  CONSTRAINT tier_change_calculation CHECK (
    tier_change = new_faces_tier - old_faces_tier
  )
);

-- =====================================================
-- PROJECTS TABLE UPDATES (new columns)
-- =====================================================

-- Add traffic priority columns to existing projects table
ALTER TABLE projects
ADD COLUMN IF NOT EXISTS potential_site_id UUID REFERENCES potential_sites(id),
ADD COLUMN IF NOT EXISTS council_priority_tier INTEGER,
ADD COLUMN IF NOT EXISTS faces_priority_tier INTEGER,
ADD COLUMN IF NOT EXISTS priority_alignment VARCHAR(20), -- 'aligned', 'council_higher', 'faces_higher'
ADD COLUMN IF NOT EXISTS faces_decision VARCHAR(20), -- 'approved', 'rejected', 'deferred', 'shelved'
ADD COLUMN IF NOT EXISTS faces_decision_reason TEXT,
ADD COLUMN IF NOT EXISTS faces_decision_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS faces_decision_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS traffic_data_last_refreshed TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS deferral_until DATE,
ADD COLUMN IF NOT EXISTS review_after_date DATE;

-- Add constraints to new columns
ALTER TABLE projects
ADD CONSTRAINT valid_council_tier CHECK (
  council_priority_tier IS NULL OR (council_priority_tier >= 1 AND council_priority_tier <= 10)
),
ADD CONSTRAINT valid_faces_tier CHECK (
  faces_priority_tier IS NULL OR (faces_priority_tier >= 1 AND faces_priority_tier <= 10)
),
ADD CONSTRAINT valid_priority_alignment CHECK (
  priority_alignment IS NULL OR priority_alignment IN ('aligned', 'council_higher', 'faces_higher')
),
ADD CONSTRAINT valid_faces_decision CHECK (
  faces_decision IS NULL OR faces_decision IN ('approved', 'rejected', 'deferred', 'shelved')
);

-- =====================================================
-- INDEXES FOR PERFORMANCE (2000+ sites)
-- =====================================================

-- Potential sites
CREATE INDEX IF NOT EXISTS idx_potential_sites_location ON potential_sites USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_potential_sites_code ON potential_sites(site_code);
CREATE INDEX IF NOT EXISTS idx_potential_sites_name ON potential_sites(site_name);

-- Traffic data
CREATE INDEX IF NOT EXISTS idx_site_traffic_data_site_id ON site_traffic_data(site_id);
CREATE INDEX IF NOT EXISTS idx_site_traffic_data_quarter ON site_traffic_data(quarter);
CREATE INDEX IF NOT EXISTS idx_site_traffic_data_baseline ON site_traffic_data(is_baseline) WHERE is_baseline = TRUE;
CREATE INDEX IF NOT EXISTS idx_site_traffic_data_current ON site_traffic_data(is_current) WHERE is_current = TRUE;
CREATE INDEX IF NOT EXISTS idx_site_traffic_data_daily_traffic ON site_traffic_data(average_daily_traffic);

-- Priority scores
CREATE INDEX IF NOT EXISTS idx_council_scores_site_id ON site_council_priority_scores(site_id);
CREATE INDEX IF NOT EXISTS idx_council_scores_tier ON site_council_priority_scores(priority_tier);
CREATE INDEX IF NOT EXISTS idx_faces_scores_site_id ON site_faces_priority_scores(site_id);
CREATE INDEX IF NOT EXISTS idx_faces_scores_tier ON site_faces_priority_scores(priority_tier);

-- Shelved projects
CREATE INDEX IF NOT EXISTS idx_shelved_projects_project_id ON shelved_projects_registry(project_id);
CREATE INDEX IF NOT EXISTS idx_shelved_projects_cofunding ON shelved_projects_registry(cofunding_candidate) WHERE cofunding_candidate = TRUE;

-- Job queue
CREATE INDEX IF NOT EXISTS idx_tomtom_jobs_status ON tomtom_job_queue(job_status);
CREATE INDEX IF NOT EXISTS idx_tomtom_jobs_site_id ON tomtom_job_queue(site_id);
CREATE INDEX IF NOT EXISTS idx_tomtom_jobs_type ON tomtom_job_queue(job_type);

-- Refresh log
CREATE INDEX IF NOT EXISTS idx_refresh_log_site_id ON traffic_data_refresh_log(site_id);
CREATE INDEX IF NOT EXISTS idx_refresh_log_date ON traffic_data_refresh_log(created_at);

-- Projects updates
CREATE INDEX IF NOT EXISTS idx_projects_potential_site ON projects(potential_site_id);
CREATE INDEX IF NOT EXISTS idx_projects_faces_decision ON projects(faces_decision);
CREATE INDEX IF NOT EXISTS idx_projects_priority_tiers ON projects(council_priority_tier, faces_priority_tier);

-- =====================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE potential_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_traffic_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_council_priority_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_faces_priority_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE shelved_projects_registry ENABLE ROW LEVEL SECURITY;
ALTER TABLE tomtom_job_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE traffic_data_refresh_log ENABLE ROW LEVEL SECURITY;

-- Helper function for tenant type checking
CREATE OR REPLACE FUNCTION tenant_type_check(required_tenant_type TEXT)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM tenant_members tm
    JOIN tenants t ON t.id = tm.tenant_id
    WHERE tm.user_id = auth.uid()
    AND t.tenant_type = required_tenant_type
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Potential sites: Allow all authenticated users to read
CREATE POLICY "potential_sites_read" ON potential_sites
FOR SELECT USING (auth.jwt() IS NOT NULL);

-- Traffic data: FACES ONLY (commercial data protection)
CREATE POLICY "site_traffic_data_faces_only" ON site_traffic_data
FOR ALL USING (tenant_type_check('Faces'));

-- Council scores: Allow all authenticated users (not public)
CREATE POLICY "council_scores_authenticated" ON site_council_priority_scores
FOR SELECT USING (auth.jwt() IS NOT NULL);

-- Faces scores: FACES ONLY (commercial data protection)
CREATE POLICY "faces_scores_faces_only" ON site_faces_priority_scores
FOR ALL USING (tenant_type_check('Faces'));

-- Shelved projects: FACES ONLY (internal decision data)
CREATE POLICY "shelved_projects_faces_only" ON shelved_projects_registry
FOR ALL USING (tenant_type_check('Faces'));

-- Job queue: FACES ONLY (internal processing data)
CREATE POLICY "tomtom_jobs_faces_only" ON tomtom_job_queue
FOR ALL USING (tenant_type_check('Faces'));

-- Refresh log: FACES ONLY (internal refresh tracking)
CREATE POLICY "refresh_log_faces_only" ON traffic_data_refresh_log
FOR ALL USING (tenant_type_check('Faces'));

-- =====================================================
-- TRIGGERS FOR UPDATED_AT
-- =====================================================

-- Updated at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to all tables with updated_at
CREATE TRIGGER update_potential_sites_updated_at
  BEFORE UPDATE ON potential_sites
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_site_traffic_data_updated_at
  BEFORE UPDATE ON site_traffic_data
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_council_scores_updated_at
  BEFORE UPDATE ON site_council_priority_scores
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_faces_scores_updated_at
  BEFORE UPDATE ON site_faces_priority_scores
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_shelved_projects_updated_at
  BEFORE UPDATE ON shelved_projects_registry
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tomtom_jobs_updated_at
  BEFORE UPDATE ON tomtom_job_queue
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- AUDIT LOGGING FUNCTIONS
-- =====================================================

-- Function to log traffic data access (for Faces-only tables)
CREATE OR REPLACE FUNCTION log_traffic_data_access()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO activity_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details,
    created_at
  ) VALUES (
    auth.uid(),
    CASE
      WHEN TG_OP = 'INSERT' THEN 'created'
      WHEN TG_OP = 'UPDATE' THEN 'updated'
      WHEN TG_OP = 'DELETE' THEN 'deleted'
    END,
    TG_TABLE_NAME,
    CASE
      WHEN TG_OP = 'DELETE' THEN OLD.id
      ELSE NEW.id
    END,
    jsonb_build_object(
      'operation', TG_OP,
      'table', TG_TABLE_NAME,
      'site_id', CASE WHEN TG_OP = 'DELETE' THEN OLD.site_id ELSE NEW.site_id END
    ),
    NOW()
  );

  RETURN CASE
    WHEN TG_OP = 'DELETE' THEN OLD
    ELSE NEW
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add audit triggers to Faces-only tables
CREATE TRIGGER audit_traffic_data_access
  AFTER INSERT OR UPDATE OR DELETE ON site_traffic_data
  FOR EACH ROW EXECUTE FUNCTION log_traffic_data_access();

CREATE TRIGGER audit_faces_scores_access
  AFTER INSERT OR UPDATE OR DELETE ON site_faces_priority_scores
  FOR EACH ROW EXECUTE FUNCTION log_traffic_data_access();

CREATE TRIGGER audit_shelved_projects_access
  AFTER INSERT OR UPDATE OR DELETE ON shelved_projects_registry
  FOR EACH ROW EXECUTE FUNCTION log_traffic_data_access();

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Add comment to track migration
COMMENT ON DATABASE CURRENT_DATABASE IS 'Traffic Priority Scoring System - Schema v1.0 - ' || NOW()::TEXT;
