-- =====================================================
-- Infrastructure Scoring System
-- =====================================================
-- Phase 1: Infrastructure Scoring (Week 1-2)
-- Date: November 5, 2025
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
CREATE POLICY infrastructure_tenant_isolation ON stop_infrastructure
  FOR ALL USING (
    tenant_id IN (
      SELECT tenant_id FROM tenant_members
      WHERE user_id = auth.uid() AND active = true
    )
  );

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
CREATE TRIGGER trigger_update_infrastructure_score
  BEFORE INSERT OR UPDATE ON stop_infrastructure
  FOR EACH ROW EXECUTE FUNCTION update_infrastructure_score_trigger();

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON stop_infrastructure TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
