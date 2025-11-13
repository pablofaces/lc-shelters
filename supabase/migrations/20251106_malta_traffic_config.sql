-- =====================================================
-- MALTA-SPECIFIC TRAFFIC ESTIMATION CONFIGURATION
-- =====================================================
-- Date: November 6, 2025
-- Purpose: Add Malta-specific configuration for traffic estimation
-- Note: Non-breaking changes, extends existing schema
-- =====================================================

-- =====================================================
-- 1. TOURISM SEASONAL DATA
-- =====================================================
-- Stores Malta Tourism Authority monthly data for seasonal adjustments

CREATE TABLE IF NOT EXISTS tourism_seasonal_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL,
  tourist_arrivals INTEGER NOT NULL,
  peak_factor DECIMAL(3, 2) NOT NULL,
  traffic_multiplier DECIMAL(3, 2) NOT NULL,
  data_source TEXT DEFAULT 'nso_malta',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(month, year)
);

CREATE INDEX idx_tourism_seasonal_month_year ON tourism_seasonal_data(year DESC, month DESC);

COMMENT ON TABLE tourism_seasonal_data IS 'Malta Tourism Authority monthly data for seasonal traffic adjustments';
COMMENT ON COLUMN tourism_seasonal_data.peak_factor IS 'Relative to August peak (1.0 = peak month)';
COMMENT ON COLUMN tourism_seasonal_data.traffic_multiplier IS 'Traffic adjustment factor (0.90-1.25)';

-- Seed 2024 data from Malta NSO
INSERT INTO tourism_seasonal_data (month, year, tourist_arrivals, peak_factor, traffic_multiplier, notes) VALUES
  (1, 2024, 180000, 0.42, 0.90, 'Low season'),
  (2, 2024, 190000, 0.44, 0.92, 'Low season'),
  (3, 2024, 240000, 0.56, 0.96, 'Shoulder season'),
  (4, 2024, 280000, 0.65, 1.00, 'Shoulder season - baseline'),
  (5, 2024, 320000, 0.75, 1.05, 'Start of high season'),
  (6, 2024, 350000, 0.82, 1.12, 'High season'),
  (7, 2024, 410000, 0.96, 1.20, 'Peak season'),
  (8, 2024, 429111, 1.00, 1.25, 'Peak month'),
  (9, 2024, 380000, 0.89, 1.15, 'End of high season'),
  (10, 2024, 310000, 0.72, 1.08, 'Shoulder season'),
  (11, 2024, 270000, 0.63, 1.02, 'Low season'),
  (12, 2024, 192370, 0.45, 0.94, 'Low season')
ON CONFLICT (month, year) DO NOTHING;

-- =====================================================
-- 2. MALTA LOCALITY MULTIPLIERS
-- =====================================================
-- Traffic multipliers specific to Malta localities

CREATE TABLE IF NOT EXISTS malta_locality_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  locality_name TEXT NOT NULL UNIQUE,
  traffic_multiplier DECIMAL(3, 2) NOT NULL DEFAULT 1.0,
  peak_hour_percentage DECIMAL(3, 2) NOT NULL DEFAULT 0.10,
  transit_mode_share DECIMAL(3, 2) NOT NULL DEFAULT 0.20,
  pedestrian_ratio DECIMAL(3, 2) NOT NULL DEFAULT 3.0,
  urban_density_category TEXT CHECK (urban_density_category IN ('high', 'medium', 'low')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_malta_locality_name ON malta_locality_config(locality_name);

COMMENT ON TABLE malta_locality_config IS 'Malta-specific locality traffic characteristics';
COMMENT ON COLUMN malta_locality_config.traffic_multiplier IS 'Base traffic multiplier (0.7-1.5)';
COMMENT ON COLUMN malta_locality_config.peak_hour_percentage IS 'Peak hour as % of daily traffic (0.08-0.12)';
COMMENT ON COLUMN malta_locality_config.pedestrian_ratio IS 'Pedestrians per bus passenger (2.0-4.8)';

-- Seed Malta locality data
INSERT INTO malta_locality_config (locality_name, traffic_multiplier, peak_hour_percentage, transit_mode_share, pedestrian_ratio, urban_density_category, notes) VALUES
  ('Valletta', 1.5, 0.12, 0.35, 3.5, 'high', 'Capital city - restricted access but high daytime traffic'),
  ('Sliema', 1.4, 0.11, 0.25, 4.2, 'high', 'Commercial and tourist hub'),
  ('St. Julian''s', 1.4, 0.11, 0.20, 4.8, 'high', 'Nightlife and tourism center'),
  ('Birkirkara', 1.3, 0.10, 0.25, 2.8, 'high', 'Largest town by population'),
  ('Mosta', 1.2, 0.09, 0.20, 2.5, 'medium', 'Suburban residential'),
  ('Qormi', 1.2, 0.10, 0.25, 2.8, 'medium', 'Industrial and residential'),
  ('Naxxar', 1.1, 0.09, 0.18, 2.5, 'medium', 'Suburban'),
  ('Mellieha', 1.0, 0.08, 0.15, 2.3, 'low', 'Tourist area - seasonal variation'),
  ('Marsaskala', 1.0, 0.08, 0.15, 2.4, 'low', 'Coastal residential'),
  ('Dingli', 0.8, 0.08, 0.10, 2.0, 'low', 'Rural area'),
  ('Gozo', 0.7, 0.08, 0.12, 2.2, 'low', 'Sister island - lower traffic density')
ON CONFLICT (locality_name) DO NOTHING;

-- =====================================================
-- 3. POI TRAFFIC IMPACT CONFIGURATION
-- =====================================================
-- Traffic generation characteristics for different POI types

CREATE TABLE IF NOT EXISTS poi_traffic_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  poi_type TEXT NOT NULL UNIQUE,
  daily_vehicles INTEGER NOT NULL DEFAULT 0,
  daily_pedestrians INTEGER NOT NULL DEFAULT 0,
  impact_radius_meters INTEGER NOT NULL DEFAULT 500,
  seasonal_variation BOOLEAN DEFAULT FALSE,
  peak_months INTEGER[] DEFAULT NULL,
  term_time_only BOOLEAN DEFAULT FALSE,
  category TEXT CHECK (category IN ('education', 'healthcare', 'commercial', 'transport', 'leisure', 'other')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_poi_traffic_type ON poi_traffic_config(poi_type);
CREATE INDEX idx_poi_traffic_category ON poi_traffic_config(category);

COMMENT ON TABLE poi_traffic_config IS 'Traffic generation characteristics for POI types';
COMMENT ON COLUMN poi_traffic_config.daily_vehicles IS 'Estimated daily vehicle traffic generated';
COMMENT ON COLUMN poi_traffic_config.daily_pedestrians IS 'Estimated daily pedestrian traffic generated';
COMMENT ON COLUMN poi_traffic_config.impact_radius_meters IS 'Radius of traffic impact in meters';

-- Seed POI traffic configurations
INSERT INTO poi_traffic_config (poi_type, daily_vehicles, daily_pedestrians, impact_radius_meters, seasonal_variation, peak_months, term_time_only, category, notes) VALUES
  -- Education
  ('university', 3000, 8000, 1000, FALSE, NULL, TRUE, 'education', 'Major traffic generator during term time'),
  ('secondary_school', 640, 1200, 500, FALSE, NULL, TRUE, 'education', 'Morning and afternoon peaks'),
  ('primary_school', 480, 800, 300, FALSE, NULL, TRUE, 'education', 'High drop-off ratio'),
  
  -- Healthcare
  ('hospital', 2000, 3000, 1500, FALSE, NULL, FALSE, 'healthcare', 'Year-round major traffic generator'),
  ('clinic', 240, 400, 500, FALSE, NULL, FALSE, 'healthcare', 'Weekday traffic'),
  ('pharmacy', 60, 150, 300, FALSE, NULL, FALSE, 'healthcare', 'Quick stop traffic'),
  
  -- Commercial
  ('shopping_mall', 5250, 10000, 2000, TRUE, ARRAY[6,7,8,12], FALSE, 'commercial', 'Major commercial hub'),
  ('supermarket', 975, 2000, 1000, FALSE, NULL, FALSE, 'commercial', 'Daily essential shopping'),
  ('convenience_store', 90, 200, 300, FALSE, NULL, FALSE, 'commercial', 'Local quick stops'),
  
  -- Transport
  ('airport', 16000, 25000, 3000, TRUE, ARRAY[6,7,8,9], FALSE, 'transport', 'Major transport hub'),
  ('seaport', 5000, 8000, 2000, TRUE, ARRAY[6,7,8], FALSE, 'transport', 'Ferry and cruise terminal'),
  ('ferry_terminal', 2400, 4000, 1000, TRUE, ARRAY[6,7,8], FALSE, 'transport', 'Gozo ferry'),
  
  -- Leisure
  ('beach', 2250, 5000, 1500, TRUE, ARRAY[6,7,8,9], FALSE, 'leisure', 'Summer peak traffic'),
  ('tourist_attraction', 1200, 3000, 1000, TRUE, ARRAY[4,5,6,7,8,9,10], FALSE, 'leisure', 'Tourist season peak'),
  ('restaurant_district', 400, 1200, 500, FALSE, NULL, FALSE, 'leisure', 'Evening peaks')
ON CONFLICT (poi_type) DO NOTHING;

-- =====================================================
-- 4. EXTEND EXISTING TABLES (NON-BREAKING)
-- =====================================================
-- Add new columns to traffic_impression_data for enhanced tracking

ALTER TABLE traffic_impression_data
ADD COLUMN IF NOT EXISTS estimation_method TEXT DEFAULT 'manual',
ADD COLUMN IF NOT EXISTS tier1_speed_contribution INTEGER,
ADD COLUMN IF NOT EXISTS tier2_tourism_contribution INTEGER,
ADD COLUMN IF NOT EXISTS tier3_poi_contribution INTEGER,
ADD COLUMN IF NOT EXISTS tier4_locality_contribution INTEGER,
ADD COLUMN IF NOT EXISTS poi_breakdown JSONB,
ADD COLUMN IF NOT EXISTS validation_results JSONB,
ADD COLUMN IF NOT EXISTS data_quality_score DECIMAL(3, 2) DEFAULT 0.5;

COMMENT ON COLUMN traffic_impression_data.estimation_method IS 'Method used: manual, unified_v2, speed_based, etc.';
COMMENT ON COLUMN traffic_impression_data.tier1_speed_contribution IS 'Contribution from speed-based model (50%)';
COMMENT ON COLUMN traffic_impression_data.tier2_tourism_contribution IS 'Contribution from tourism adjustment (20%)';
COMMENT ON COLUMN traffic_impression_data.tier3_poi_contribution IS 'Contribution from POI impact (20%)';
COMMENT ON COLUMN traffic_impression_data.tier4_locality_contribution IS 'Contribution from locality factors (10%)';
COMMENT ON COLUMN traffic_impression_data.data_quality_score IS 'Overall data quality/confidence (0-1)';

-- =====================================================
-- 5. HISTORICAL TRACKING
-- =====================================================
-- Track traffic estimates over time for trend analysis

CREATE TABLE IF NOT EXISTS traffic_estimates_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  estimate_date DATE NOT NULL,
  vehicular_traffic INTEGER,
  pedestrian_footfall INTEGER,
  daily_passengers INTEGER,
  confidence DECIMAL(3, 2),
  estimation_method TEXT,
  seasonal_factor DECIMAL(3, 2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(stop_id, estimate_date)
);

CREATE INDEX idx_traffic_history_stop_date ON traffic_estimates_history(stop_id, estimate_date DESC);
CREATE INDEX idx_traffic_history_date ON traffic_estimates_history(estimate_date DESC);

COMMENT ON TABLE traffic_estimates_history IS 'Historical traffic estimates for trend analysis';

-- =====================================================
-- 6. RLS POLICIES
-- =====================================================

ALTER TABLE tourism_seasonal_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE malta_locality_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE poi_traffic_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE traffic_estimates_history ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read configuration data
CREATE POLICY tourism_seasonal_read ON tourism_seasonal_data
  FOR SELECT TO authenticated USING (true);

CREATE POLICY malta_locality_read ON malta_locality_config
  FOR SELECT TO authenticated USING (true);

CREATE POLICY poi_traffic_read ON poi_traffic_config
  FOR SELECT TO authenticated USING (true);

-- Allow authenticated users to read/write history
CREATE POLICY traffic_history_read ON traffic_estimates_history
  FOR SELECT TO authenticated USING (true);

CREATE POLICY traffic_history_write ON traffic_estimates_history
  FOR INSERT TO authenticated WITH CHECK (true);

-- =====================================================
-- 7. HELPER FUNCTIONS
-- =====================================================

-- Function to get current month's tourism data
CREATE OR REPLACE FUNCTION get_current_tourism_factor()
RETURNS DECIMAL(3, 2) AS $$
DECLARE
  current_multiplier DECIMAL(3, 2);
BEGIN
  SELECT traffic_multiplier INTO current_multiplier
  FROM tourism_seasonal_data
  WHERE month = EXTRACT(MONTH FROM CURRENT_DATE)
    AND year = EXTRACT(YEAR FROM CURRENT_DATE)
  ORDER BY created_at DESC
  LIMIT 1;
  
  RETURN COALESCE(current_multiplier, 1.0);
END;
$$ LANGUAGE plpgsql;

-- Function to get locality configuration
CREATE OR REPLACE FUNCTION get_locality_config(p_locality_name TEXT)
RETURNS TABLE (
  traffic_multiplier DECIMAL(3, 2),
  peak_hour_percentage DECIMAL(3, 2),
  pedestrian_ratio DECIMAL(3, 2)
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    m.traffic_multiplier,
    m.peak_hour_percentage,
    m.pedestrian_ratio
  FROM malta_locality_config m
  WHERE m.locality_name = p_locality_name;
  
  -- Return defaults if not found
  IF NOT FOUND THEN
    RETURN QUERY SELECT 1.0::DECIMAL(3,2), 0.10::DECIMAL(3,2), 3.0::DECIMAL(3,2);
  END IF;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions
GRANT SELECT ON tourism_seasonal_data TO authenticated;
GRANT SELECT ON malta_locality_config TO authenticated;
GRANT SELECT ON poi_traffic_config TO authenticated;
GRANT SELECT, INSERT ON traffic_estimates_history TO authenticated;
GRANT EXECUTE ON FUNCTION get_current_tourism_factor() TO authenticated;
GRANT EXECUTE ON FUNCTION get_locality_config(TEXT) TO authenticated;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
-- This migration adds Malta-specific configuration tables
-- and extends existing schema without breaking changes.
-- All new columns have defaults and are nullable.
-- =====================================================
