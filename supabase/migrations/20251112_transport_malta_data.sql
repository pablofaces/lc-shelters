-- Transport Malta Official Data Schema
-- Stores scraped route, stop, and timetable data from publictransport.com.mt

-- ============================================================================
-- 1. ROUTES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS transport_malta_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_number TEXT NOT NULL UNIQUE,
  route_name TEXT,
  frequency_minutes INTEGER, -- e.g., 60 for "every 60 minutes"
  frequency_text TEXT, -- e.g., "Scheduled Frequency every 60 minutes"
  category TEXT, -- 'airport', 'night', 'regular', 'express'
  is_active BOOLEAN DEFAULT true,
  scraped_at TIMESTAMPTZ DEFAULT NOW(),
  last_updated TIMESTAMPTZ DEFAULT NOW(),
  scrape_url TEXT,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tm_routes_number ON transport_malta_routes(route_number);
CREATE INDEX idx_tm_routes_category ON transport_malta_routes(category);
CREATE INDEX idx_tm_routes_active ON transport_malta_routes(is_active);

COMMENT ON TABLE transport_malta_routes IS 'Official bus routes from Transport Malta website';

-- ============================================================================
-- 2. ROUTE STOPS TABLE (Junction with sequence)
-- ============================================================================
CREATE TABLE IF NOT EXISTS transport_malta_route_stops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES transport_malta_routes(id) ON DELETE CASCADE,
  
  -- Stop identification
  stop_name TEXT NOT NULL,
  stop_id TEXT, -- Official Transport Malta stop ID (e.g., "2550")
  
  -- Position in route
  sequence INTEGER NOT NULL,
  direction TEXT NOT NULL, -- 'outbound', 'inbound', 'circular'
  
  -- Coordinates (if available from map)
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location GEOGRAPHY(POINT),
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(route_id, stop_id, direction, sequence)
);

CREATE INDEX idx_tm_route_stops_route ON transport_malta_route_stops(route_id);
CREATE INDEX idx_tm_route_stops_stop_id ON transport_malta_route_stops(stop_id);
CREATE INDEX idx_tm_route_stops_name ON transport_malta_route_stops(stop_name);
CREATE INDEX idx_tm_route_stops_location ON transport_malta_route_stops USING GIST(location);

COMMENT ON TABLE transport_malta_route_stops IS 'Stops served by each route with sequence and direction';

-- ============================================================================
-- 3. TIMETABLES TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS transport_malta_timetables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES transport_malta_routes(id) ON DELETE CASCADE,
  route_stop_id UUID REFERENCES transport_malta_route_stops(id) ON DELETE CASCADE,
  
  -- Time information
  direction TEXT NOT NULL,
  day_type TEXT NOT NULL, -- 'weekday', 'saturday', 'sunday', 'holiday'
  departure_time TIME NOT NULL,
  
  -- Additional context
  is_peak_hour BOOLEAN DEFAULT false,
  is_school_term BOOLEAN DEFAULT false,
  notes TEXT,
  
  -- Metadata
  valid_from DATE,
  valid_until DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tm_timetables_route ON transport_malta_timetables(route_id);
CREATE INDEX idx_tm_timetables_stop ON transport_malta_timetables(route_stop_id);
CREATE INDEX idx_tm_timetables_time ON transport_malta_timetables(departure_time);
CREATE INDEX idx_tm_timetables_day ON transport_malta_timetables(day_type);

COMMENT ON TABLE transport_malta_timetables IS 'Departure times for each route and stop';

-- ============================================================================
-- 4. STOP MAPPING TABLE (Links TM stops to our bus_stop_refs)
-- ============================================================================
CREATE TABLE IF NOT EXISTS bus_stop_transport_malta_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Our stop
  bus_stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- Transport Malta stop
  tm_stop_id TEXT NOT NULL,
  tm_stop_name TEXT NOT NULL,
  
  -- Matching confidence
  confidence_score DECIMAL(3,2) NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
  matching_method TEXT NOT NULL, -- 'exact_id', 'fuzzy_name', 'coordinate', 'manual'
  
  -- Validation
  is_verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMPTZ,
  
  -- Metadata
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(bus_stop_id, tm_stop_id)
);

CREATE INDEX idx_stop_mapping_bus_stop ON bus_stop_transport_malta_mapping(bus_stop_id);
CREATE INDEX idx_stop_mapping_tm_stop ON bus_stop_transport_malta_mapping(tm_stop_id);
CREATE INDEX idx_stop_mapping_confidence ON bus_stop_transport_malta_mapping(confidence_score);
CREATE INDEX idx_stop_mapping_verified ON bus_stop_transport_malta_mapping(is_verified);

COMMENT ON TABLE bus_stop_transport_malta_mapping IS 'Maps our bus stops to Transport Malta official stop IDs';

-- ============================================================================
-- 5. TIMETABLE INTELLIGENCE TABLE (Derived insights)
-- ============================================================================
CREATE TABLE IF NOT EXISTS transport_malta_stop_intelligence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- Service frequency analysis
  total_routes INTEGER DEFAULT 0,
  peak_hour_frequency INTEGER, -- buses per hour during peak
  off_peak_frequency INTEGER, -- buses per hour off-peak
  weekend_frequency INTEGER, -- buses per hour on weekends
  
  -- Service hours
  first_bus_time TIME,
  last_bus_time TIME,
  service_span_hours DECIMAL(4,2), -- hours of service per day
  
  -- Service quality metrics
  has_night_service BOOLEAN DEFAULT false,
  has_airport_service BOOLEAN DEFAULT false,
  has_express_service BOOLEAN DEFAULT false,
  
  -- Temporal patterns
  weekday_departures_count INTEGER,
  saturday_departures_count INTEGER,
  sunday_departures_count INTEGER,
  
  -- Peak hour analysis (7-9am, 5-7pm)
  morning_peak_departures INTEGER,
  evening_peak_departures INTEGER,
  
  -- Headway analysis (time between buses)
  avg_headway_minutes DECIMAL(5,2),
  min_headway_minutes INTEGER,
  max_headway_minutes INTEGER,
  
  -- Passenger flow indicators
  estimated_daily_capacity INTEGER, -- based on frequency × avg bus capacity
  service_quality_score DECIMAL(3,2), -- 0-1 score based on frequency, span, reliability
  
  -- Metadata
  calculated_at TIMESTAMPTZ DEFAULT NOW(),
  data_source TEXT DEFAULT 'transport_malta_timetables',
  
  UNIQUE(bus_stop_id)
);

CREATE INDEX idx_stop_intelligence_stop ON transport_malta_stop_intelligence(bus_stop_id);
CREATE INDEX idx_stop_intelligence_quality ON transport_malta_stop_intelligence(service_quality_score);

COMMENT ON TABLE transport_malta_stop_intelligence IS 'Derived intelligence from timetable analysis per stop';

-- ============================================================================
-- 6. SCRAPING LOG TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS transport_malta_scrape_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Scrape details
  scrape_type TEXT NOT NULL, -- 'full', 'incremental', 'single_route'
  started_at TIMESTAMPTZ NOT NULL,
  completed_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  
  -- Results
  routes_scraped INTEGER DEFAULT 0,
  stops_scraped INTEGER DEFAULT 0,
  timetables_scraped INTEGER DEFAULT 0,
  errors_count INTEGER DEFAULT 0,
  
  -- Status
  status TEXT NOT NULL, -- 'running', 'completed', 'failed', 'partial'
  error_message TEXT,
  
  -- Metadata
  triggered_by TEXT, -- 'cron', 'manual', 'api'
  scraper_version TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_scrape_log_started ON transport_malta_scrape_log(started_at DESC);
CREATE INDEX idx_scrape_log_status ON transport_malta_scrape_log(status);

COMMENT ON TABLE transport_malta_scrape_log IS 'Audit log of scraping operations';

-- ============================================================================
-- 7. UPDATE bus_stop_refs WITH OFFICIAL DATA
-- ============================================================================

-- Add columns for Transport Malta data
ALTER TABLE bus_stop_refs
ADD COLUMN IF NOT EXISTS tm_stop_id TEXT,
ADD COLUMN IF NOT EXISTS tm_stop_name TEXT,
ADD COLUMN IF NOT EXISTS official_routes TEXT[], -- Official routes from TM
ADD COLUMN IF NOT EXISTS routes_data_source TEXT DEFAULT 'google_directions_api',
ADD COLUMN IF NOT EXISTS service_frequency_peak INTEGER, -- buses/hour peak
ADD COLUMN IF NOT EXISTS service_frequency_offpeak INTEGER, -- buses/hour off-peak
ADD COLUMN IF NOT EXISTS first_bus TIME,
ADD COLUMN IF NOT EXISTS last_bus TIME;

CREATE INDEX IF NOT EXISTS idx_bus_stops_tm_id ON bus_stop_refs(tm_stop_id);
CREATE INDEX IF NOT EXISTS idx_bus_stops_data_source ON bus_stop_refs(routes_data_source);

COMMENT ON COLUMN bus_stop_refs.tm_stop_id IS 'Official Transport Malta stop ID';
COMMENT ON COLUMN bus_stop_refs.official_routes IS 'Official routes from Transport Malta (replaces bus_routes)';
COMMENT ON COLUMN bus_stop_refs.routes_data_source IS 'Source of route data: transport_malta_official, google_directions_api, etc.';

-- ============================================================================
-- 8. HELPER FUNCTIONS
-- ============================================================================

-- Function to update bus stop with official TM data
CREATE OR REPLACE FUNCTION update_bus_stop_with_tm_data(
  p_bus_stop_id UUID
) RETURNS VOID AS $$
BEGIN
  -- Update bus stop with Transport Malta data
  UPDATE bus_stop_refs bsr
  SET 
    tm_stop_id = m.tm_stop_id,
    tm_stop_name = m.tm_stop_name,
    official_routes = (
      SELECT array_agg(DISTINCT tmr.route_number ORDER BY tmr.route_number)
      FROM transport_malta_route_stops tmrs
      JOIN transport_malta_routes tmr ON tmr.id = tmrs.route_id
      WHERE tmrs.stop_id = m.tm_stop_id
        AND tmr.is_active = true
    ),
    routes_data_source = 'transport_malta_official',
    routes_last_updated = NOW(),
    service_frequency_peak = i.peak_hour_frequency,
    service_frequency_offpeak = i.off_peak_frequency,
    first_bus = i.first_bus_time,
    last_bus = i.last_bus_time
  FROM bus_stop_transport_malta_mapping m
  LEFT JOIN transport_malta_stop_intelligence i ON i.bus_stop_id = m.bus_stop_id
  WHERE bsr.id = p_bus_stop_id
    AND m.bus_stop_id = p_bus_stop_id
    AND m.confidence_score > 0.7;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate stop intelligence from timetables
CREATE OR REPLACE FUNCTION calculate_stop_intelligence(
  p_bus_stop_id UUID
) RETURNS VOID AS $$
DECLARE
  v_tm_stop_id TEXT;
  v_total_routes INTEGER;
  v_weekday_count INTEGER;
  v_saturday_count INTEGER;
  v_sunday_count INTEGER;
  v_morning_peak INTEGER;
  v_evening_peak INTEGER;
  v_first_bus TIME;
  v_last_bus TIME;
BEGIN
  -- Get TM stop ID
  SELECT tm_stop_id INTO v_tm_stop_id
  FROM bus_stop_transport_malta_mapping
  WHERE bus_stop_id = p_bus_stop_id
    AND confidence_score > 0.7
  LIMIT 1;
  
  IF v_tm_stop_id IS NULL THEN
    RETURN;
  END IF;
  
  -- Count total routes
  SELECT COUNT(DISTINCT tmr.id) INTO v_total_routes
  FROM transport_malta_route_stops tmrs
  JOIN transport_malta_routes tmr ON tmr.id = tmrs.route_id
  WHERE tmrs.stop_id = v_tm_stop_id
    AND tmr.is_active = true;
  
  -- Count departures by day type
  SELECT 
    COUNT(*) FILTER (WHERE day_type = 'weekday'),
    COUNT(*) FILTER (WHERE day_type = 'saturday'),
    COUNT(*) FILTER (WHERE day_type = 'sunday')
  INTO v_weekday_count, v_saturday_count, v_sunday_count
  FROM transport_malta_timetables tmt
  JOIN transport_malta_route_stops tmrs ON tmrs.id = tmt.route_stop_id
  WHERE tmrs.stop_id = v_tm_stop_id;
  
  -- Count peak hour departures
  SELECT 
    COUNT(*) FILTER (WHERE departure_time BETWEEN '07:00' AND '09:00'),
    COUNT(*) FILTER (WHERE departure_time BETWEEN '17:00' AND '19:00')
  INTO v_morning_peak, v_evening_peak
  FROM transport_malta_timetables tmt
  JOIN transport_malta_route_stops tmrs ON tmrs.id = tmt.route_stop_id
  WHERE tmrs.stop_id = v_tm_stop_id
    AND day_type = 'weekday';
  
  -- Get first and last bus
  SELECT 
    MIN(departure_time),
    MAX(departure_time)
  INTO v_first_bus, v_last_bus
  FROM transport_malta_timetables tmt
  JOIN transport_malta_route_stops tmrs ON tmrs.id = tmt.route_stop_id
  WHERE tmrs.stop_id = v_tm_stop_id
    AND day_type = 'weekday';
  
  -- Insert or update intelligence
  INSERT INTO transport_malta_stop_intelligence (
    bus_stop_id,
    total_routes,
    weekday_departures_count,
    saturday_departures_count,
    sunday_departures_count,
    morning_peak_departures,
    evening_peak_departures,
    first_bus_time,
    last_bus_time,
    peak_hour_frequency,
    off_peak_frequency,
    service_span_hours,
    calculated_at
  ) VALUES (
    p_bus_stop_id,
    v_total_routes,
    v_weekday_count,
    v_saturday_count,
    v_sunday_count,
    v_morning_peak,
    v_evening_peak,
    v_first_bus,
    v_last_bus,
    v_morning_peak, -- peak frequency (buses per 2 hours)
    GREATEST(1, v_weekday_count / 16), -- off-peak (assuming 16 hour service)
    EXTRACT(EPOCH FROM (v_last_bus - v_first_bus)) / 3600,
    NOW()
  )
  ON CONFLICT (bus_stop_id) DO UPDATE SET
    total_routes = EXCLUDED.total_routes,
    weekday_departures_count = EXCLUDED.weekday_departures_count,
    saturday_departures_count = EXCLUDED.saturday_departures_count,
    sunday_departures_count = EXCLUDED.sunday_departures_count,
    morning_peak_departures = EXCLUDED.morning_peak_departures,
    evening_peak_departures = EXCLUDED.evening_peak_departures,
    first_bus_time = EXCLUDED.first_bus_time,
    last_bus_time = EXCLUDED.last_bus_time,
    peak_hour_frequency = EXCLUDED.peak_hour_frequency,
    off_peak_frequency = EXCLUDED.off_peak_frequency,
    service_span_hours = EXCLUDED.service_span_hours,
    calculated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 9. RLS POLICIES
-- ============================================================================

-- Enable RLS
ALTER TABLE transport_malta_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_malta_route_stops ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_malta_timetables ENABLE ROW LEVEL SECURITY;
ALTER TABLE bus_stop_transport_malta_mapping ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_malta_stop_intelligence ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_malta_scrape_log ENABLE ROW LEVEL SECURITY;

-- Read policies (all authenticated users)
CREATE POLICY tm_routes_read ON transport_malta_routes FOR SELECT TO authenticated USING (true);
CREATE POLICY tm_route_stops_read ON transport_malta_route_stops FOR SELECT TO authenticated USING (true);
CREATE POLICY tm_timetables_read ON transport_malta_timetables FOR SELECT TO authenticated USING (true);
CREATE POLICY tm_mapping_read ON bus_stop_transport_malta_mapping FOR SELECT TO authenticated USING (true);
CREATE POLICY tm_intelligence_read ON transport_malta_stop_intelligence FOR SELECT TO authenticated USING (true);
CREATE POLICY tm_scrape_log_read ON transport_malta_scrape_log FOR SELECT TO authenticated USING (true);

-- Write policies (service role only for scraper)
CREATE POLICY tm_routes_write ON transport_malta_routes FOR ALL TO service_role USING (true);
CREATE POLICY tm_route_stops_write ON transport_malta_route_stops FOR ALL TO service_role USING (true);
CREATE POLICY tm_timetables_write ON transport_malta_timetables FOR ALL TO service_role USING (true);
CREATE POLICY tm_mapping_write ON bus_stop_transport_malta_mapping FOR ALL TO service_role USING (true);
CREATE POLICY tm_intelligence_write ON transport_malta_stop_intelligence FOR ALL TO service_role USING (true);
CREATE POLICY tm_scrape_log_write ON transport_malta_scrape_log FOR ALL TO service_role USING (true);

-- ============================================================================
-- COMPLETE
-- ============================================================================

COMMENT ON SCHEMA public IS 'Transport Malta official data integration complete';
