-- Migration: Add stop type classification and timetable estimation
-- Date: 2025-11-12
-- Purpose: Support major/secondary stops and time interpolation

-- 1. Add stop type classification to bus_stop_refs
ALTER TABLE bus_stop_refs 
ADD COLUMN IF NOT EXISTS stop_type VARCHAR(20) DEFAULT 'major',
ADD COLUMN IF NOT EXISTS has_timetable BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS is_request_stop BOOLEAN DEFAULT false;

-- Add check constraint
ALTER TABLE bus_stop_refs
ADD CONSTRAINT check_stop_type 
CHECK (stop_type IN ('major', 'secondary'));

-- Add index for querying by stop type
CREATE INDEX IF NOT EXISTS idx_bus_stop_refs_stop_type 
ON bus_stop_refs(stop_type);

-- 2. Create stop_timetables table for storing timetable data
CREATE TABLE IF NOT EXISTS stop_timetables (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  route_number VARCHAR(10) NOT NULL,
  direction VARCHAR(20) NOT NULL, -- 'outbound' or 'inbound'
  departure_time TIME NOT NULL,
  day_type VARCHAR(20) DEFAULT 'weekday', -- 'weekday', 'saturday', 'sunday'
  
  -- Estimation metadata
  is_estimated BOOLEAN DEFAULT false,
  estimation_method VARCHAR(50), -- 'speed_interpolation', 'exact_timetable'
  confidence_level VARCHAR(20), -- 'high', 'medium', 'low'
  
  -- Validation metadata
  validation_passed BOOLEAN DEFAULT true,
  validation_warnings JSONB,
  
  -- Calculation metadata (for estimated times)
  calculated_speed DECIMAL(5,2), -- meters per second
  distance_from_prev DECIMAL(8,2), -- meters
  distance_to_next DECIMAL(8,2), -- meters
  time_from_prev INTEGER, -- seconds
  time_to_next INTEGER, -- seconds
  based_on_stops JSONB, -- {previous: {id, name}, next: {id, name}}
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_stop_timetables_stop_route 
ON stop_timetables(stop_id, route_number);

CREATE INDEX IF NOT EXISTS idx_stop_timetables_route_direction 
ON stop_timetables(route_number, direction);

CREATE INDEX IF NOT EXISTS idx_stop_timetables_estimated 
ON stop_timetables(is_estimated) 
WHERE is_estimated = true;

CREATE INDEX IF NOT EXISTS idx_stop_timetables_confidence 
ON stop_timetables(confidence_level) 
WHERE is_estimated = true;

CREATE INDEX IF NOT EXISTS idx_stop_timetables_day_type 
ON stop_timetables(day_type);

-- Add unique constraint to prevent duplicate entries
CREATE UNIQUE INDEX IF NOT EXISTS idx_stop_timetables_unique 
ON stop_timetables(stop_id, route_number, direction, departure_time, day_type);

-- 3. Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_stop_timetables_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_stop_timetables_updated_at ON stop_timetables;
CREATE TRIGGER trigger_update_stop_timetables_updated_at
  BEFORE UPDATE ON stop_timetables
  FOR EACH ROW
  EXECUTE FUNCTION update_stop_timetables_updated_at();

-- 4. Add comments for documentation
COMMENT ON TABLE stop_timetables IS 'Stores bus timetable data including estimated times for secondary stops';
COMMENT ON COLUMN stop_timetables.is_estimated IS 'True if time is interpolated from nearby major stops';
COMMENT ON COLUMN stop_timetables.confidence_level IS 'Confidence in estimation: high (±30s), medium (±1-2min), low (±2-5min)';
COMMENT ON COLUMN stop_timetables.validation_passed IS 'True if time passed all sanity checks';
COMMENT ON COLUMN stop_timetables.calculated_speed IS 'Average speed between major stops in m/s';

COMMENT ON COLUMN bus_stop_refs.stop_type IS 'major = has timetable, secondary = time estimated';
COMMENT ON COLUMN bus_stop_refs.has_timetable IS 'True if stop appears in official timetables';
COMMENT ON COLUMN bus_stop_refs.is_request_stop IS 'True if stop is request/flag stop only';
