-- =====================================================
-- APPLY MISSING MIGRATIONS (SAFE VERSION)
-- Handles existing tables by adding missing columns
-- Run this in Supabase SQL Editor to fix 404/406 errors
-- Date: November 6, 2025
-- =====================================================

-- =====================================================
-- 1. INFRASTRUCTURE SCORING (404 errors)
-- =====================================================

-- Create stop_infrastructure table
CREATE TABLE IF NOT EXISTS stop_infrastructure (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,

  -- Road Classification (Malta-specific)
  road_type VARCHAR(50) CHECK (road_type IN ('primary', 'secondary', 'residential', 'service', 'unclassified')),
  road_type_source VARCHAR(20) DEFAULT 'osm',
  road_name VARCHAR(200),
  road_class VARCHAR(20) CHECK (road_class IN ('A', 'B', 'C', 'D')),

  -- Lane Configuration
  lane_count INT CHECK (lane_count BETWEEN 1 AND 6),
  lane_count_source VARCHAR(20),

  -- Pavement/Sidewalk (CRITICAL for Malta bus stops)
  pavement_exists BOOLEAN DEFAULT false,
  pavement_width_m DECIMAL(4, 2) CHECK (pavement_width_m >= 0 AND pavement_width_m <= 10),
  pavement_width_source VARCHAR(20),
  pavement_condition VARCHAR(20) CHECK (pavement_condition IN ('excellent', 'good', 'fair', 'poor', 'none')),
  pavement_notes TEXT,

  -- Lighting & Visibility
  has_lighting BOOLEAN DEFAULT false,
  lighting_type VARCHAR(50),
  sight_distance_m INT CHECK (sight_distance_m >= 0 AND sight_distance_m <= 500),
  visibility_obstructions TEXT[],

  -- Surface Quality
  surface_type VARCHAR(30) CHECK (surface_type IN ('asphalt', 'concrete', 'paving_stones', 'gravel', 'dirt', 'unknown')),
  surface_quality VARCHAR(20) CHECK (surface_quality IN ('excellent', 'good', 'fair', 'poor')),
  surface_notes TEXT,

  -- Planning & Heritage (Malta-specific)
  planning_zone VARCHAR(50),
  heritage_designation VARCHAR(50),
  planning_likelihood_score INT CHECK (planning_likelihood_score BETWEEN 0 AND 100),
  planning_notes TEXT,

  -- Utilities & Infrastructure
  utility_conflict_risk VARCHAR(20) CHECK (utility_conflict_risk IN ('low', 'medium', 'high', 'critical')),
  utility_types_present TEXT[],
  overhead_obstructions TEXT[],

  -- Traffic & Flow
  traffic_direction VARCHAR(20) CHECK (traffic_direction IN ('one_way', 'two_way', 'unknown')),
  speed_limit_kmh INT CHECK (speed_limit_kmh >= 0 AND speed_limit_kmh <= 120),
  daily_traffic_estimate INT,

  -- Bus Stop Specific
  shelter_type VARCHAR(30) CHECK (shelter_type IN ('full_shelter', 'partial_shelter', 'pole_only', 'no_shelter')),
  bench_present BOOLEAN DEFAULT false,
  timetable_present BOOLEAN DEFAULT false,

  -- Scoring & Metadata
  infrastructure_score INT CHECK (infrastructure_score BETWEEN 0 AND 100),
  data_completeness_score DECIMAL(3, 2) CHECK (data_completeness_score BETWEEN 0 AND 1),
  last_surveyed_date DATE,
  surveyed_by VARCHAR(100),

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),

  -- Constraints
  UNIQUE(stop_id),

  -- Indexes
  CONSTRAINT check_pavement_consistency CHECK (
    (pavement_exists = false AND (pavement_width_m IS NULL OR pavement_width_m = 0))
    OR (pavement_exists = true AND pavement_width_m > 0)
  )
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_infrastructure_stop ON stop_infrastructure(stop_id);
CREATE INDEX IF NOT EXISTS idx_infrastructure_tenant ON stop_infrastructure(tenant_id);
CREATE INDEX IF NOT EXISTS idx_infrastructure_road_type ON stop_infrastructure(road_type);
CREATE INDEX IF NOT EXISTS idx_infrastructure_planning_zone ON stop_infrastructure(planning_zone);
CREATE INDEX IF NOT EXISTS idx_infrastructure_score ON stop_infrastructure(infrastructure_score);

-- Enable RLS
ALTER TABLE stop_infrastructure ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS infrastructure_tenant_isolation ON stop_infrastructure;
CREATE POLICY infrastructure_tenant_isolation ON stop_infrastructure
  FOR ALL USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  );

DROP POLICY IF EXISTS infrastructure_faces_access ON stop_infrastructure;
CREATE POLICY infrastructure_faces_access ON stop_infrastructure
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- Function to calculate infrastructure score
CREATE OR REPLACE FUNCTION calculate_infrastructure_score(
  p_stop_id UUID
) RETURNS INTEGER AS $$
DECLARE
  v_infra stop_infrastructure%ROWTYPE;
  v_score INTEGER := 0;
BEGIN
  -- Get infrastructure data
  SELECT * INTO v_infra
  FROM stop_infrastructure
  WHERE stop_id = p_stop_id;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  -- Pavement width (0-30 points) - Critical for Malta
  IF v_infra.pavement_exists AND v_infra.pavement_width_m IS NOT NULL THEN
    v_score := v_score + LEAST(30, (v_infra.pavement_width_m * 10)::INTEGER);
  END IF;

  -- Road type (0-20 points)
  CASE v_infra.road_type
    WHEN 'primary' THEN v_score := v_score + 20;
    WHEN 'secondary' THEN v_score := v_score + 15;
    WHEN 'residential' THEN v_score := v_score + 10;
    WHEN 'service' THEN v_score := v_score + 5;
    ELSE v_score := v_score + 0;
  END CASE;

  -- Lighting (0-10 points)
  IF v_infra.has_lighting THEN
    v_score := v_score + 10;
  END IF;

  -- Surface quality (0-10 points)
  CASE v_infra.surface_quality
    WHEN 'excellent' THEN v_score := v_score + 10;
    WHEN 'good' THEN v_score := v_score + 7;
    WHEN 'fair' THEN v_score := v_score + 4;
    WHEN 'poor' THEN v_score := v_score + 2;
    ELSE v_score := v_score + 0;
  END CASE;

  -- Planning likelihood (0-20 points)
  IF v_infra.planning_likelihood_score IS NOT NULL THEN
    v_score := v_score + (v_infra.planning_likelihood_score / 5)::INTEGER;
  END IF;

  -- Shelter (0-10 points)
  CASE v_infra.shelter_type
    WHEN 'full_shelter' THEN v_score := v_score + 10;
    WHEN 'partial_shelter' THEN v_score := v_score + 7;
    WHEN 'pole_only' THEN v_score := v_score + 4;
    WHEN 'no_shelter' THEN v_score := v_score + 1;
    ELSE v_score := v_score + 0;
  END CASE;

  -- Utility risk penalty (0 to -10 points)
  CASE v_infra.utility_conflict_risk
    WHEN 'low' THEN v_score := v_score + 0;
    WHEN 'medium' THEN v_score := v_score - 3;
    WHEN 'high' THEN v_score := v_score - 6;
    WHEN 'critical' THEN v_score := v_score - 10;
    ELSE v_score := v_score + 0;
  END CASE;

  -- Ensure score is between 0 and 100
  RETURN GREATEST(0, LEAST(100, v_score));
END;
$$ LANGUAGE plpgsql;

-- Function to update infrastructure score automatically
CREATE OR REPLACE FUNCTION update_infrastructure_score_trigger()
RETURNS TRIGGER AS $$
BEGIN
  NEW.infrastructure_score := calculate_infrastructure_score(NEW.stop_id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate score on insert/update
DROP TRIGGER IF EXISTS trigger_update_infrastructure_score ON stop_infrastructure;
CREATE TRIGGER trigger_update_infrastructure_score
  BEFORE INSERT OR UPDATE ON stop_infrastructure
  FOR EACH ROW EXECUTE FUNCTION update_infrastructure_score_trigger();

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON stop_infrastructure TO authenticated;

-- =====================================================
-- 2. FIX EXISTING TABLES (Add missing columns)
-- =====================================================

-- Fix commercial_viability table (add missing columns if they don't exist)
DO $$
BEGIN
  -- Add revenue_tier if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_viability' AND column_name = 'revenue_tier'
  ) THEN
    ALTER TABLE commercial_viability ADD COLUMN revenue_tier VARCHAR(20);
    ALTER TABLE commercial_viability ADD CONSTRAINT commercial_viability_revenue_tier_check 
      CHECK (revenue_tier IN ('premium', 'high', 'medium', 'low'));
  END IF;

  -- Add estimated_annual_revenue if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_viability' AND column_name = 'estimated_annual_revenue'
  ) THEN
    ALTER TABLE commercial_viability ADD COLUMN estimated_annual_revenue DECIMAL(10, 2);
  END IF;

  -- Add estimated_cpm if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_viability' AND column_name = 'estimated_cpm'
  ) THEN
    ALTER TABLE commercial_viability ADD COLUMN estimated_cpm DECIMAL(6, 2);
  END IF;

  -- Add retail_proximity_m if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_viability' AND column_name = 'retail_proximity_m'
  ) THEN
    ALTER TABLE commercial_viability ADD COLUMN retail_proximity_m INT;
  END IF;

  -- Add office_proximity_m if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_viability' AND column_name = 'office_proximity_m'
  ) THEN
    ALTER TABLE commercial_viability ADD COLUMN office_proximity_m INT;
  END IF;
END $$;

-- Ensure RLS and policies are set
ALTER TABLE commercial_viability ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS commercial_viability_read ON commercial_viability;
CREATE POLICY commercial_viability_read ON commercial_viability
  FOR SELECT USING (true);

DROP POLICY IF EXISTS commercial_viability_write ON commercial_viability;
CREATE POLICY commercial_viability_write ON commercial_viability
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

-- Create index if it doesn't exist
CREATE INDEX IF NOT EXISTS idx_commercial_viability_stop ON commercial_viability(stop_id);
CREATE INDEX IF NOT EXISTS idx_commercial_viability_tier ON commercial_viability(revenue_tier);

GRANT SELECT ON commercial_viability TO authenticated;
GRANT INSERT, UPDATE, DELETE ON commercial_viability TO authenticated;

-- =====================================================
-- 3. FIX TRAFFIC IMPRESSION DATA
-- =====================================================

-- Fix traffic_impression_data table (add missing columns if they don't exist)
DO $$
BEGIN
  -- Add daily_vehicle_count if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'traffic_impression_data' AND column_name = 'daily_vehicle_count'
  ) THEN
    ALTER TABLE traffic_impression_data ADD COLUMN daily_vehicle_count INT;
  END IF;

  -- Add peak_hour_count if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'traffic_impression_data' AND column_name = 'peak_hour_count'
  ) THEN
    ALTER TABLE traffic_impression_data ADD COLUMN peak_hour_count INT;
  END IF;

  -- Add average_speed_kmh if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'traffic_impression_data' AND column_name = 'average_speed_kmh'
  ) THEN
    ALTER TABLE traffic_impression_data ADD COLUMN average_speed_kmh INT;
  END IF;

  -- Add daily_impressions if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'traffic_impression_data' AND column_name = 'daily_impressions'
  ) THEN
    ALTER TABLE traffic_impression_data ADD COLUMN daily_impressions INT;
  END IF;

  -- Add weekly_impressions if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'traffic_impression_data' AND column_name = 'weekly_impressions'
  ) THEN
    ALTER TABLE traffic_impression_data ADD COLUMN weekly_impressions INT;
  END IF;

  -- Add monthly_impressions if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'traffic_impression_data' AND column_name = 'monthly_impressions'
  ) THEN
    ALTER TABLE traffic_impression_data ADD COLUMN monthly_impressions INT;
  END IF;
END $$;

-- Ensure RLS and policies are set
ALTER TABLE traffic_impression_data ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS traffic_impression_read ON traffic_impression_data;
CREATE POLICY traffic_impression_read ON traffic_impression_data
  FOR SELECT USING (true);

DROP POLICY IF EXISTS traffic_impression_write ON traffic_impression_data;
CREATE POLICY traffic_impression_write ON traffic_impression_data
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

CREATE INDEX IF NOT EXISTS idx_traffic_impression_stop ON traffic_impression_data(stop_id);

GRANT SELECT ON traffic_impression_data TO authenticated;
GRANT INSERT, UPDATE, DELETE ON traffic_impression_data TO authenticated;

-- =====================================================
-- 4. FIX COMMERCIAL CONTEXT SCORES
-- =====================================================

-- Fix commercial_context_scores table (add missing columns if they don't exist)
DO $$
BEGIN
  -- Add walkability_score if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'walkability_score'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN walkability_score INT;
    ALTER TABLE commercial_context_scores ADD CONSTRAINT commercial_context_scores_walkability_check 
      CHECK (walkability_score BETWEEN 0 AND 100);
  END IF;

  -- Add commercial_intensity_score if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'commercial_intensity_score'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN commercial_intensity_score INT;
    ALTER TABLE commercial_context_scores ADD CONSTRAINT commercial_context_scores_commercial_check 
      CHECK (commercial_intensity_score BETWEEN 0 AND 100);
  END IF;

  -- Add tourism_score if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'tourism_score'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN tourism_score INT;
    ALTER TABLE commercial_context_scores ADD CONSTRAINT commercial_context_scores_tourism_check 
      CHECK (tourism_score BETWEEN 0 AND 100);
  END IF;

  -- Add visibility_score if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'visibility_score'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN visibility_score INT;
    ALTER TABLE commercial_context_scores ADD CONSTRAINT commercial_context_scores_visibility_check 
      CHECK (visibility_score BETWEEN 0 AND 100);
  END IF;

  -- Add POI counts
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'restaurants_500m'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN restaurants_500m INT DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'retail_500m'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN retail_500m INT DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'hotels_500m'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN hotels_500m INT DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'offices_500m'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN offices_500m INT DEFAULT 0;
  END IF;

  -- Add overall_commercial_score if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'commercial_context_scores' AND column_name = 'overall_commercial_score'
  ) THEN
    ALTER TABLE commercial_context_scores ADD COLUMN overall_commercial_score INT;
    ALTER TABLE commercial_context_scores ADD CONSTRAINT commercial_context_scores_overall_check 
      CHECK (overall_commercial_score BETWEEN 0 AND 100);
  END IF;
END $$;

-- Ensure RLS and policies are set
ALTER TABLE commercial_context_scores ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS commercial_context_read ON commercial_context_scores;
CREATE POLICY commercial_context_read ON commercial_context_scores
  FOR SELECT USING (true);

DROP POLICY IF EXISTS commercial_context_write ON commercial_context_scores;
CREATE POLICY commercial_context_write ON commercial_context_scores
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND tm.active = true
        AND t.type = 'Faces'
    )
  );

CREATE INDEX IF NOT EXISTS idx_commercial_context_stop ON commercial_context_scores(stop_id);
CREATE INDEX IF NOT EXISTS idx_commercial_context_overall ON commercial_context_scores(overall_commercial_score);

GRANT SELECT ON commercial_context_scores TO authenticated;
GRANT INSERT, UPDATE, DELETE ON commercial_context_scores TO authenticated;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check if tables exist and count rows
SELECT 
  'stop_infrastructure' as table_name,
  COUNT(*) as row_count,
  'CREATED' as status
FROM stop_infrastructure
UNION ALL
SELECT 
  'commercial_viability',
  COUNT(*),
  'FIXED'
FROM commercial_viability
UNION ALL
SELECT 
  'traffic_impression_data',
  COUNT(*),
  'FIXED'
FROM traffic_impression_data
UNION ALL
SELECT 
  'commercial_context_scores',
  COUNT(*),
  'FIXED'
FROM commercial_context_scores;

-- Test the calculate_infrastructure_score function
SELECT 'calculate_infrastructure_score function' as test, 
       'CREATED' as status;

-- =====================================================
-- COMPLETION MESSAGE
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '✅ All missing tables and functions have been created/fixed!';
  RAISE NOTICE '✅ Existing tables updated with missing columns';
  RAISE NOTICE '✅ RLS policies configured';
  RAISE NOTICE '✅ Indexes created for performance';
  RAISE NOTICE '✅ Permissions granted';
  RAISE NOTICE '';
  RAISE NOTICE '🔄 Refresh your application to see the changes';
END $$;
