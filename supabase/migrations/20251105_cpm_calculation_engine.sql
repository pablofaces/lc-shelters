-- =====================================================
-- COMMERCIAL VIABILITY & CPM CALCULATION SYSTEM
-- =====================================================
-- Phase 3: CPM Calculation Engine (Week 5)
-- Date: November 5, 2025
-- =====================================================

-- Create commercial_viability table for storing calculated scores
CREATE TABLE IF NOT EXISTS commercial_viability (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,

  -- Impression calculations
  bus_passenger_daily_impressions INTEGER DEFAULT 0,
  vehicular_daily_impressions INTEGER DEFAULT 0,
  pedestrian_daily_impressions INTEGER DEFAULT 0,
  total_daily_impressions INTEGER DEFAULT 0,
  total_monthly_impressions INTEGER DEFAULT 0,
  adjusted_monthly_impressions INTEGER DEFAULT 0,
  impression_confidence DECIMAL(3, 2) DEFAULT 0.5,

  -- CPM calculations
  base_cpm DECIMAL(10, 2) DEFAULT 12.00,
  commercial_multiplier DECIMAL(3, 2) DEFAULT 1.0,
  infrastructure_multiplier DECIMAL(3, 2) DEFAULT 1.0,
  visibility_multiplier DECIMAL(3, 2) DEFAULT 1.0,
  locality_multiplier DECIMAL(3, 2) DEFAULT 1.0,
  planning_multiplier DECIMAL(3, 2) DEFAULT 1.0,
  competition_multiplier DECIMAL(3, 2) DEFAULT 1.0,
  final_cpm DECIMAL(10, 2) DEFAULT 0.00,
  recommended_monthly_rate INTEGER DEFAULT 0,
  annual_revenue_potential INTEGER DEFAULT 0,
  roi_estimate INTEGER DEFAULT 20,

  -- Viability scores
  overall_viability_score INTEGER CHECK (overall_viability_score BETWEEN 0 AND 100),
  impression_score INTEGER CHECK (impression_score BETWEEN 0 AND 100),
  location_score INTEGER CHECK (location_score BETWEEN 0 AND 100),
  infrastructure_score INTEGER CHECK (infrastructure_score BETWEEN 0 AND 100),
  planning_score INTEGER CHECK (planning_score BETWEEN 0 AND 100),
  commercial_score INTEGER CHECK (commercial_score BETWEEN 0 AND 100),
  risk_assessment TEXT CHECK (risk_assessment IN ('low', 'medium', 'high', 'critical')),
  recommended_action TEXT CHECK (recommended_action IN ('proceed', 'review', 'avoid')),

  -- Metadata
  calculation_date TIMESTAMPTZ DEFAULT NOW(),
  data_sources JSONB, -- Store source data references
  calculation_version TEXT DEFAULT '1.0',
  confidence_level DECIMAL(3, 2) DEFAULT 0.5,

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),

  -- Constraints
  UNIQUE(stop_id),

  -- Indexes
  CONSTRAINT check_positive_impressions CHECK (
    bus_passenger_daily_impressions >= 0 AND
    vehicular_daily_impressions >= 0 AND
    pedestrian_daily_impressions >= 0 AND
    total_daily_impressions >= 0 AND
    total_monthly_impressions >= 0
  ),

  CONSTRAINT check_positive_cpm CHECK (
    base_cpm >= 0 AND
    final_cpm >= 0 AND
    recommended_monthly_rate >= 0
  )
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_commercial_viability_stop ON commercial_viability(stop_id);
CREATE INDEX IF NOT EXISTS idx_commercial_viability_score ON commercial_viability(overall_viability_score);
CREATE INDEX IF NOT EXISTS idx_commercial_viability_cpm ON commercial_viability(final_cpm);
CREATE INDEX IF NOT EXISTS idx_commercial_viability_risk ON commercial_viability(risk_assessment);
CREATE INDEX IF NOT EXISTS idx_commercial_viability_action ON commercial_viability(recommended_action);
CREATE INDEX IF NOT EXISTS idx_commercial_viability_calc_date ON commercial_viability(calculation_date);

-- Enable RLS
ALTER TABLE commercial_viability ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Allow access to all authenticated users (commercial data is not sensitive)
CREATE POLICY commercial_viability_read ON commercial_viability
  FOR SELECT TO authenticated USING (true);

CREATE POLICY commercial_viability_write ON commercial_viability
  FOR ALL TO authenticated USING (true);

-- Create traffic_impression_data table for storing raw traffic data
CREATE TABLE IF NOT EXISTS traffic_impression_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,

  -- Raw traffic data
  daily_passengers INTEGER DEFAULT 0,
  vehicular_traffic INTEGER DEFAULT 0,
  pedestrian_footfall INTEGER DEFAULT 0,
  dwell_time_seconds INTEGER DEFAULT 180, -- 3 minutes default

  -- Quality indicators
  passenger_data_source TEXT DEFAULT 'estimated',
  traffic_data_source TEXT DEFAULT 'estimated',
  pedestrian_data_source TEXT DEFAULT 'estimated',
  dwell_time_source TEXT DEFAULT 'estimated',

  -- Bus stop characteristics affecting impressions
  bus_stop_type TEXT DEFAULT 'standard' CHECK (bus_stop_type IN ('standard', 'sheltered', 'premium')),
  lighting_conditions TEXT DEFAULT 'good' CHECK (lighting_conditions IN ('excellent', 'good', 'poor')),
  visibility_score INTEGER DEFAULT 70 CHECK (visibility_score BETWEEN 0 AND 100),

  -- Metadata
  data_collection_date DATE,
  data_valid_until DATE,
  confidence_level DECIMAL(3, 2) DEFAULT 0.5,

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),

  -- Constraints
  UNIQUE(stop_id),

  -- Check constraints
  CONSTRAINT check_positive_traffic_data CHECK (
    daily_passengers >= 0 AND
    vehicular_traffic >= 0 AND
    pedestrian_footfall >= 0 AND
    dwell_time_seconds >= 0
  )
);

-- Create indexes for traffic data
CREATE INDEX IF NOT EXISTS idx_traffic_impression_stop ON traffic_impression_data(stop_id);
CREATE INDEX IF NOT EXISTS idx_traffic_impression_type ON traffic_impression_data(bus_stop_type);

-- Enable RLS for traffic data
ALTER TABLE traffic_impression_data ENABLE ROW LEVEL SECURITY;

-- RLS Policies for traffic data
CREATE POLICY traffic_impression_read ON traffic_impression_data
  FOR SELECT TO authenticated USING (true);

CREATE POLICY traffic_impression_write ON traffic_impression_data
  FOR ALL TO authenticated USING (true);

-- Create commercial_context_scores table for POI analysis results
CREATE TABLE IF NOT EXISTS commercial_context_scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,

  -- Commercial context analysis
  poi_density_score INTEGER DEFAULT 0 CHECK (poi_density_score BETWEEN 0 AND 100),
  retail_proximity_score INTEGER DEFAULT 0 CHECK (retail_proximity_score BETWEEN 0 AND 100),
  dining_proximity_score INTEGER DEFAULT 0 CHECK (dining_proximity_score BETWEEN 0 AND 100),
  accommodation_proximity_score INTEGER DEFAULT 0 CHECK (accommodation_proximity_score BETWEEN 0 AND 100),
  competition_level TEXT DEFAULT 'medium' CHECK (competition_level IN ('low', 'medium', 'high')),

  -- Business environment indicators
  daytime_activity_score INTEGER DEFAULT 0 CHECK (daytime_activity_score BETWEEN 0 AND 100),
  evening_activity_score INTEGER DEFAULT 0 CHECK (evening_activity_score BETWEEN 0 AND 100),
  weekend_activity_score INTEGER DEFAULT 0 CHECK (weekend_activity_score BETWEEN 0 AND 100),

  -- Overall commercial score
  overall_commercial_score INTEGER DEFAULT 0 CHECK (overall_commercial_score BETWEEN 0 AND 100),

  -- POI counts by category and radius
  poi_data JSONB, -- Store detailed POI analysis results

  -- Analysis metadata
  analysis_date TIMESTAMPTZ DEFAULT NOW(),
  data_sources TEXT[] DEFAULT ARRAY['osm'],
  analysis_version TEXT DEFAULT '1.0',

  -- Audit
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),

  -- Constraints
  UNIQUE(stop_id)
);

-- Create indexes for commercial context
CREATE INDEX IF NOT EXISTS idx_commercial_context_stop ON commercial_context_scores(stop_id);
CREATE INDEX IF NOT EXISTS idx_commercial_context_score ON commercial_context_scores(overall_commercial_score);
CREATE INDEX IF NOT EXISTS idx_commercial_context_competition ON commercial_context_scores(competition_level);

-- Enable RLS for commercial context
ALTER TABLE commercial_context_scores ENABLE ROW LEVEL SECURITY;

-- RLS Policies for commercial context
CREATE POLICY commercial_context_read ON commercial_context_scores
  FOR SELECT TO authenticated USING (true);

CREATE POLICY commercial_context_write ON commercial_context_scores
  FOR ALL TO authenticated USING (true);

-- Function to calculate overall commercial viability
CREATE OR REPLACE FUNCTION calculate_commercial_viability(
  p_stop_id UUID
) RETURNS INTEGER AS $$
DECLARE
  v_impressions INTEGER := 0;
  v_location_score INTEGER := 0;
  v_infrastructure_score INTEGER := 0;
  v_planning_score INTEGER := 0;
  v_commercial_score INTEGER := 0;
  v_overall_score INTEGER := 0;
BEGIN
  -- Get impression score (from traffic_impression_data)
  SELECT
    CASE
      WHEN total_monthly_impressions > 50000 THEN 100
      WHEN total_monthly_impressions > 25000 THEN 75
      WHEN total_monthly_impressions > 10000 THEN 50
      WHEN total_monthly_impressions > 5000 THEN 25
      ELSE 10
    END INTO v_impressions
  FROM commercial_viability
  WHERE stop_id = p_stop_id;

  -- Get location score (from site_location_intelligence)
  SELECT
    COALESCE(visibility_score, 0) INTO v_location_score
  FROM site_location_intelligence
  WHERE site_id = p_stop_id;

  -- Get infrastructure score (from stop_infrastructure)
  SELECT
    COALESCE(infrastructure_score, 0) INTO v_infrastructure_score
  FROM stop_infrastructure
  WHERE stop_id = p_stop_id;

  -- Get planning score (from stop_infrastructure)
  SELECT
    COALESCE(planning_likelihood_score, 0) INTO v_planning_score
  FROM stop_infrastructure
  WHERE stop_id = p_stop_id;

  -- Get commercial score (from commercial_context_scores)
  SELECT
    COALESCE(overall_commercial_score, 50) INTO v_commercial_score
  FROM commercial_context_scores
  WHERE stop_id = p_stop_id;

  -- Calculate weighted overall score
  v_overall_score := ROUND((
    COALESCE(v_impressions, 0) * 0.25 +
    COALESCE(v_location_score, 0) * 0.20 +
    COALESCE(v_infrastructure_score, 0) * 0.20 +
    COALESCE(v_planning_score, 0) * 0.15 +
    COALESCE(v_commercial_score, 0) * 0.20
  ));

  -- Ensure score is within bounds
  v_overall_score := GREATEST(0, LEAST(100, v_overall_score));

  RETURN v_overall_score;
END;
$$ LANGUAGE plpgsql;

-- Function to get risk assessment based on scores
CREATE OR REPLACE FUNCTION get_risk_assessment(
  p_overall_score INTEGER,
  p_planning_score INTEGER DEFAULT 0
) RETURNS TEXT AS $$
BEGIN
  IF p_overall_score >= 75 AND p_planning_score >= 70 THEN
    RETURN 'low';
  ELSIF p_overall_score >= 60 AND p_planning_score >= 50 THEN
    RETURN 'medium';
  ELSIF p_overall_score >= 40 OR p_planning_score >= 30 THEN
    RETURN 'high';
  ELSE
    RETURN 'critical';
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to get recommended action based on risk
CREATE OR REPLACE FUNCTION get_recommended_action(
  p_risk_level TEXT
) RETURNS TEXT AS $$
BEGIN
  CASE p_risk_level
    WHEN 'low' THEN RETURN 'proceed';
    WHEN 'medium' THEN RETURN 'review';
    WHEN 'high' THEN RETURN 'review';
    WHEN 'critical' THEN RETURN 'avoid';
    ELSE RETURN 'review';
  END CASE;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-update commercial viability when related data changes
CREATE OR REPLACE FUNCTION update_commercial_viability_trigger()
RETURNS TRIGGER AS $$
BEGIN
  -- Update or insert commercial viability record
  INSERT INTO commercial_viability (
    stop_id,
    overall_viability_score,
    location_score,
    infrastructure_score,
    planning_score,
    commercial_score,
    risk_assessment,
    recommended_action,
    updated_at
  ) VALUES (
    COALESCE(NEW.stop_id, OLD.stop_id),
    calculate_commercial_viability(COALESCE(NEW.stop_id, OLD.stop_id)),
    COALESCE(
      (SELECT visibility_score FROM site_location_intelligence WHERE site_id = COALESCE(NEW.stop_id, OLD.stop_id)),
      0
    ),
    COALESCE(
      (SELECT infrastructure_score FROM stop_infrastructure WHERE stop_id = COALESCE(NEW.stop_id, OLD.stop_id)),
      0
    ),
    COALESCE(
      (SELECT planning_likelihood_score FROM stop_infrastructure WHERE stop_id = COALESCE(NEW.stop_id, OLD.stop_id)),
      0
    ),
    COALESCE(
      (SELECT overall_commercial_score FROM commercial_context_scores WHERE stop_id = COALESCE(NEW.stop_id, OLD.stop_id)),
      50
    ),
    get_risk_assessment(
      calculate_commercial_viability(COALESCE(NEW.stop_id, OLD.stop_id)),
      COALESCE(
        (SELECT planning_likelihood_score FROM stop_infrastructure WHERE stop_id = COALESCE(NEW.stop_id, OLD.stop_id)),
        0
      )
    ),
    get_recommended_action(
      get_risk_assessment(
        calculate_commercial_viability(COALESCE(NEW.stop_id, OLD.stop_id)),
        COALESCE(
          (SELECT planning_likelihood_score FROM stop_infrastructure WHERE stop_id = COALESCE(NEW.stop_id, OLD.stop_id)),
          0
        )
      )
    ),
    NOW()
  )
  ON CONFLICT (stop_id) DO UPDATE SET
    overall_viability_score = EXCLUDED.overall_viability_score,
    location_score = EXCLUDED.location_score,
    infrastructure_score = EXCLUDED.infrastructure_score,
    planning_score = EXCLUDED.planning_score,
    commercial_score = EXCLUDED.commercial_score,
    risk_assessment = EXCLUDED.risk_assessment,
    recommended_action = EXCLUDED.recommended_action,
    updated_at = EXCLUDED.updated_at;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Create triggers to auto-update commercial viability
CREATE TRIGGER trigger_update_commercial_viability_infrastructure
  AFTER INSERT OR UPDATE ON stop_infrastructure
  FOR EACH ROW EXECUTE FUNCTION update_commercial_viability_trigger();

CREATE TRIGGER trigger_update_commercial_viability_location
  AFTER INSERT OR UPDATE ON site_location_intelligence
  FOR EACH ROW EXECUTE FUNCTION update_commercial_viability_trigger();

CREATE TRIGGER trigger_update_commercial_viability_context
  AFTER INSERT OR UPDATE ON commercial_context_scores
  FOR EACH ROW EXECUTE FUNCTION update_commercial_viability_trigger();

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON commercial_viability TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON traffic_impression_data TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON commercial_context_scores TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Add comments
COMMENT ON TABLE commercial_viability IS 'Calculated commercial viability scores and CPM data for bus stops';
COMMENT ON TABLE traffic_impression_data IS 'Raw traffic and passenger data for impression calculations';
COMMENT ON TABLE commercial_context_scores IS 'Commercial context analysis including POI density and competition';

COMMENT ON COLUMN commercial_viability.final_cpm IS 'Calculated Cost Per Mille in EUR (€)';
COMMENT ON COLUMN commercial_viability.recommended_monthly_rate IS 'Recommended monthly billboard rental rate in EUR (€)';
COMMENT ON COLUMN commercial_viability.annual_revenue_potential IS 'Estimated annual revenue potential in EUR (€)';
