-- Traffic Priority Scoring System - Configurable Scoring Weights
-- Phase 3: Dual Scoring Algorithm (Week 5)
-- File: supabase/migrations/20251028_scoring_weights_config.sql

-- =====================================================
-- SCORING WEIGHTS CONFIGURATION TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS scoring_weights_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  algorithm_type VARCHAR(20) NOT NULL, -- 'council' or 'faces'
  weight_name VARCHAR(50) NOT NULL,    -- component name
  weight_value DECIMAL(5,4) NOT NULL,  -- 0.0000-1.0000 (percentage)
  is_active BOOLEAN DEFAULT TRUE,
  description TEXT,

  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  updated_by UUID REFERENCES auth.users(id),

  -- Constraints
  CONSTRAINT valid_algorithm_type CHECK (algorithm_type IN ('council', 'faces')),
  CONSTRAINT valid_weight_value CHECK (weight_value >= 0 AND weight_value <= 1),
  CONSTRAINT unique_active_weight UNIQUE (algorithm_type, weight_name, is_active) DEFERRABLE INITIALLY DEFERRED,

  UNIQUE(algorithm_type, weight_name)
);

-- =====================================================
-- SCORING WEIGHTS HISTORY TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS scoring_weights_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  algorithm_type VARCHAR(20) NOT NULL,
  weight_name VARCHAR(50) NOT NULL,
  old_value DECIMAL(5,4),
  new_value DECIMAL(5,4),
  change_reason TEXT,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT valid_history_algorithm_type CHECK (algorithm_type IN ('council', 'faces'))
);

-- =====================================================
-- DEFAULT SCORING WEIGHTS INSERTION
-- =====================================================

-- Insert default Council weights
INSERT INTO scoring_weights_config (algorithm_type, weight_name, weight_value, description) VALUES
('council', 'bus_passengers', 0.70, 'Primary public service metric - annual passenger volume'),
('council', 'accessibility', 0.15, 'Road class and traffic volume factors for passenger access'),
('council', 'service_coverage', 0.15, 'Geographic distribution for underserved areas')
ON CONFLICT (algorithm_type, weight_name) DO NOTHING;

-- Insert default Faces weights
INSERT INTO scoring_weights_config (algorithm_type, weight_name, weight_value, description) VALUES
('faces', 'traffic_volume', 0.35, 'Advertising impressions from vehicle counts'),
('faces', 'road_classification', 0.20, 'Visibility and prestige based on road importance'),
('faces', 'bus_passengers', 0.30, 'People waiting at shelter viewing advertisements'),
('faces', 'peak_hour', 0.10, 'Premium advertising slot strength'),
('faces', 'consistency', 0.05, 'Predictable traffic patterns for planning')
ON CONFLICT (algorithm_type, weight_name) DO NOTHING;

-- =====================================================
-- SCORING WEIGHTS AUDIT TRIGGER
-- =====================================================

CREATE OR REPLACE FUNCTION audit_scoring_weights_changes()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.weight_value != NEW.weight_value THEN
    INSERT INTO scoring_weights_history (
      algorithm_type,
      weight_name,
      old_value,
      new_value,
      change_reason,
      changed_by
    ) VALUES (
      NEW.algorithm_type,
      NEW.weight_name,
      OLD.weight_value,
      NEW.weight_value,
      COALESCE(NEW.description, 'Weight value updated'),
      NEW.updated_by
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_scoring_weights
  AFTER UPDATE ON scoring_weights_config
  FOR EACH ROW EXECUTE FUNCTION audit_scoring_weights_changes();

-- =====================================================
-- HELPER FUNCTIONS FOR SCORING
-- =====================================================

-- Function to get active scoring weights for an algorithm
CREATE OR REPLACE FUNCTION get_scoring_weights(algorithm_type_param TEXT)
RETURNS TABLE (
  weight_name TEXT,
  weight_value DECIMAL(5,4),
  description TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    sw.weight_name,
    sw.weight_value,
    sw.description
  FROM scoring_weights_config sw
  WHERE sw.algorithm_type = algorithm_type_param
    AND sw.is_active = TRUE
  ORDER BY sw.weight_name;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to validate that weights sum to 1.0
CREATE OR REPLACE FUNCTION validate_scoring_weights(algorithm_type_param TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  total_weight DECIMAL(5,4);
BEGIN
  SELECT COALESCE(SUM(weight_value), 0)
  INTO total_weight
  FROM scoring_weights_config
  WHERE algorithm_type = algorithm_type_param
    AND is_active = TRUE;

  -- Allow small tolerance for floating point arithmetic
  RETURN ABS(total_weight - 1.0) < 0.0001;
END;
$$ LANGUAGE plpgsql;

-- Function to update scoring weight with validation
CREATE OR REPLACE FUNCTION update_scoring_weight(
  algorithm_type_param TEXT,
  weight_name_param TEXT,
  new_value DECIMAL(5,4),
  change_reason_param TEXT DEFAULT NULL,
  updated_by_param UUID DEFAULT NULL
) RETURNS BOOLEAN AS $$
DECLARE
  old_value DECIMAL(5,4);
BEGIN
  -- Get current value
  SELECT weight_value INTO old_value
  FROM scoring_weights_config
  WHERE algorithm_type = algorithm_type_param
    AND weight_name = weight_name_param
    AND is_active = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Weight % for algorithm % not found', weight_name_param, algorithm_type_param;
  END IF;

  -- Validate new value is within bounds
  IF new_value < 0 OR new_value > 1 THEN
    RAISE EXCEPTION 'Weight value must be between 0 and 1, got %', new_value;
  END IF;

  -- Update the weight
  UPDATE scoring_weights_config
  SET
    weight_value = new_value,
    updated_by = updated_by_param,
    updated_at = NOW(),
    description = COALESCE(change_reason_param, description)
  WHERE algorithm_type = algorithm_type_param
    AND weight_name = weight_name_param
    AND is_active = TRUE;

  -- Check if weights still sum to 1.0 after update
  IF NOT validate_scoring_weights(algorithm_type_param) THEN
    -- Rollback by restoring old value
    UPDATE scoring_weights_config
    SET weight_value = old_value
    WHERE algorithm_type = algorithm_type_param
      AND weight_name = weight_name_param
      AND is_active = TRUE;

    RAISE EXCEPTION 'Weight update would make total sum != 1.0. Operation cancelled.';
  END IF;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_scoring_weights_algorithm ON scoring_weights_config(algorithm_type, is_active);
CREATE INDEX IF NOT EXISTS idx_scoring_weights_history ON scoring_weights_history(algorithm_type, changed_at);
CREATE INDEX IF NOT EXISTS idx_scoring_weights_unique ON scoring_weights_config(algorithm_type, weight_name);

-- =====================================================
-- RLS POLICIES (FACES ONLY - SCORING TUNING)
-- =====================================================

ALTER TABLE scoring_weights_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoring_weights_history ENABLE ROW LEVEL SECURITY;

-- Only Faces users can manage scoring weights
CREATE POLICY "scoring_weights_faces_only" ON scoring_weights_config
FOR ALL USING (tenant_type_check('Faces'));

CREATE POLICY "scoring_weights_history_faces_only" ON scoring_weights_history
FOR ALL USING (tenant_type_check('Faces'));

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Add comment to track migration
COMMENT ON TABLE scoring_weights_config IS 'Configurable scoring weights for Council and Faces algorithms - Phase 3 Implementation';
COMMENT ON TABLE scoring_weights_history IS 'Audit history of scoring weight changes';
