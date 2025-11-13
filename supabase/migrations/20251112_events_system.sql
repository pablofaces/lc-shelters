-- =====================================================
-- EVENTS SYSTEM - Database Schema
-- Created: November 12, 2025
-- Purpose: Event intelligence and impact calculation
-- =====================================================

-- Enable PostGIS for geospatial queries (if not already enabled)
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. EVENT CATEGORIES
-- =====================================================

CREATE TABLE IF NOT EXISTS event_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  icon VARCHAR(50),
  color VARCHAR(20),
  default_impact_multiplier DECIMAL(4, 2) DEFAULT 1.5,
  default_radius_meters INTEGER DEFAULT 500,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Seed event categories
INSERT INTO event_categories (name, display_name, icon, color, default_impact_multiplier, default_radius_meters, description) VALUES
('festival', 'Festival', 'music', 'purple', 2.0, 1000, 'Large-scale festivals and celebrations'),
('concert', 'Concert', 'music-note', 'pink', 1.8, 500, 'Music concerts and performances'),
('sports', 'Sports Event', 'trophy', 'blue', 1.6, 750, 'Sporting events and competitions'),
('religious', 'Religious Event', 'church', 'gold', 1.7, 600, 'Religious celebrations and processions'),
('cultural', 'Cultural Event', 'palette', 'teal', 1.5, 500, 'Cultural exhibitions and shows'),
('market', 'Market/Fair', 'shopping-bag', 'green', 1.4, 400, 'Markets, fairs, and bazaars'),
('parade', 'Parade', 'flag', 'red', 2.5, 1500, 'Parades and processions'),
('fireworks', 'Fireworks', 'sparkles', 'orange', 2.0, 800, 'Fireworks displays'),
('conference', 'Conference', 'briefcase', 'indigo', 1.3, 300, 'Business conferences and meetings'),
('exhibition', 'Exhibition', 'image', 'cyan', 1.4, 400, 'Art and trade exhibitions')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- 2. EVENTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Basic Info
  name VARCHAR(255) NOT NULL,
  description TEXT,
  event_type VARCHAR(50) NOT NULL,
  category VARCHAR(50) REFERENCES event_categories(name),
  
  -- Location
  locality VARCHAR(100),
  venue_name VARCHAR(255),
  venue_address TEXT,
  lat DECIMAL(10, 8),
  lng DECIMAL(11, 8),
  location GEOGRAPHY(POINT, 4326), -- PostGIS geography type
  
  -- Timing
  start_date TIMESTAMP NOT NULL,
  end_date TIMESTAMP NOT NULL,
  start_time TIME,
  end_time TIME,
  is_multi_day BOOLEAN DEFAULT false,
  is_recurring BOOLEAN DEFAULT false,
  recurrence_pattern VARCHAR(50), -- daily, weekly, monthly, yearly
  
  -- Attendance
  expected_attendance INTEGER,
  actual_attendance INTEGER,
  attendance_source VARCHAR(50), -- estimated, ticket_sales, historical, official
  attendance_confidence DECIMAL(3, 2) CHECK (attendance_confidence BETWEEN 0 AND 1),
  
  -- Impact Parameters
  impact_radius_meters INTEGER DEFAULT 500,
  impact_multiplier DECIMAL(4, 2) DEFAULT 1.5,
  peak_hours JSONB, -- [{start: "18:00", end: "22:00", multiplier: 2.0}]
  
  -- Source
  source VARCHAR(50) NOT NULL, -- manual, visitmalta, showshappening, entertainment, facebook
  source_url TEXT,
  source_id VARCHAR(255),
  last_scraped_at TIMESTAMP,
  
  -- Status & Verification
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'completed')),
  verified BOOLEAN DEFAULT false,
  verified_by UUID REFERENCES auth.users(id),
  verified_at TIMESTAMP,
  rejection_reason TEXT,
  
  -- Additional Data
  tags JSONB DEFAULT '[]'::jsonb,
  images JSONB DEFAULT '[]'::jsonb, -- [{url, caption, source}]
  ticket_url TEXT,
  ticket_price_range VARCHAR(50), -- e.g., "€10-€50"
  organizer VARCHAR(255),
  contact_email VARCHAR(255),
  contact_phone VARCHAR(50),
  website_url TEXT,
  social_media JSONB, -- {facebook, instagram, twitter}
  
  -- SEO & Marketing
  seo_keywords TEXT[],
  target_audience VARCHAR(100), -- families, tourists, locals, youth, etc.
  accessibility_info TEXT,
  
  -- Audit
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  created_by UUID REFERENCES auth.users(id),
  
  -- Constraints
  CHECK (start_date <= end_date),
  CHECK (expected_attendance IS NULL OR expected_attendance > 0)
);

-- Create indexes for events
CREATE INDEX idx_events_dates ON events(start_date, end_date);
CREATE INDEX idx_events_locality ON events(locality);
CREATE INDEX idx_events_status ON events(status) WHERE status = 'approved';
CREATE INDEX idx_events_source ON events(source);
CREATE INDEX idx_events_category ON events(category);
CREATE INDEX idx_events_location_gist ON events USING GIST(location);
CREATE INDEX idx_events_upcoming ON events(start_date) WHERE status = 'approved' AND end_date >= NOW();

-- Trigger to auto-populate location from lat/lng
CREATE OR REPLACE FUNCTION update_event_location()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.lat IS NOT NULL AND NEW.lng IS NOT NULL THEN
    NEW.location = ST_SetSRID(ST_MakePoint(NEW.lng, NEW.lat), 4326)::geography;
  END IF;
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER event_location_trigger
  BEFORE INSERT OR UPDATE ON events
  FOR EACH ROW
  EXECUTE FUNCTION update_event_location();

-- =====================================================
-- 3. EVENT STOP IMPACTS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS event_stop_impacts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  bus_stop_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- Impact Calculation
  distance_meters DECIMAL(10, 2) NOT NULL,
  impact_score DECIMAL(4, 2) NOT NULL CHECK (impact_score >= 0), -- Multiplier (e.g., 1.5 = 50% boost)
  impression_boost_pct INTEGER NOT NULL, -- Percentage increase
  
  -- Time-based Impact
  affected_dates JSONB, -- Array of dates when impact applies
  peak_hours JSONB, -- Hours with maximum impact
  hourly_multipliers JSONB, -- {hour: multiplier} for each hour
  
  -- Calculation Details
  calculation_method VARCHAR(50) DEFAULT 'distance_decay',
  distance_decay_factor DECIMAL(4, 3),
  attendance_factor DECIMAL(4, 3),
  category_multiplier DECIMAL(4, 2),
  
  -- Metadata
  calculated_at TIMESTAMP DEFAULT NOW(),
  is_active BOOLEAN DEFAULT true,
  
  -- Audit
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  
  UNIQUE(event_id, bus_stop_id)
);

-- Indexes for event_stop_impacts
CREATE INDEX idx_event_impacts_event ON event_stop_impacts(event_id);
CREATE INDEX idx_event_impacts_stop ON event_stop_impacts(bus_stop_id);
CREATE INDEX idx_event_impacts_score ON event_stop_impacts(impact_score DESC);
CREATE INDEX idx_event_impacts_active ON event_stop_impacts(is_active) WHERE is_active = true;

-- =====================================================
-- 4. EVENT SCRAPING LOG
-- =====================================================

CREATE TABLE IF NOT EXISTS event_scraping_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  source VARCHAR(50) NOT NULL,
  scrape_started_at TIMESTAMP NOT NULL,
  scrape_completed_at TIMESTAMP,
  status VARCHAR(20) DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
  
  events_found INTEGER DEFAULT 0,
  events_new INTEGER DEFAULT 0,
  events_updated INTEGER DEFAULT 0,
  events_skipped INTEGER DEFAULT 0,
  
  error_message TEXT,
  error_details JSONB,
  
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_scraping_log_source ON event_scraping_log(source);
CREATE INDEX idx_scraping_log_date ON event_scraping_log(scrape_started_at DESC);

-- =====================================================
-- 5. HELPER FUNCTIONS
-- =====================================================

-- Function to calculate distance between event and bus stop
CREATE OR REPLACE FUNCTION calculate_event_stop_distance(
  p_event_id UUID,
  p_bus_stop_id UUID
)
RETURNS DECIMAL AS $$
DECLARE
  v_distance DECIMAL;
BEGIN
  SELECT 
    ST_Distance(
      e.location,
      ST_SetSRID(ST_MakePoint(b.lng, b.lat), 4326)::geography
    )
  INTO v_distance
  FROM events e
  CROSS JOIN bus_stop_refs b
  WHERE e.id = p_event_id
    AND b.id = p_bus_stop_id;
  
  RETURN v_distance;
END;
$$ LANGUAGE plpgsql;

-- Function to get active events for a date
CREATE OR REPLACE FUNCTION get_active_events(p_date DATE DEFAULT CURRENT_DATE)
RETURNS TABLE (
  event_id UUID,
  event_name VARCHAR,
  category VARCHAR,
  locality VARCHAR,
  expected_attendance INTEGER,
  impact_multiplier DECIMAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.id,
    e.name,
    e.category,
    e.locality,
    e.expected_attendance,
    e.impact_multiplier
  FROM events e
  WHERE e.status = 'approved'
    AND e.start_date::date <= p_date
    AND e.end_date::date >= p_date;
END;
$$ LANGUAGE plpgsql;

-- Function to get events affecting a bus stop
CREATE OR REPLACE FUNCTION get_events_for_stop(
  p_bus_stop_id UUID,
  p_date DATE DEFAULT CURRENT_DATE
)
RETURNS TABLE (
  event_id UUID,
  event_name VARCHAR,
  distance_meters DECIMAL,
  impact_score DECIMAL,
  impression_boost_pct INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    e.id,
    e.name,
    esi.distance_meters,
    esi.impact_score,
    esi.impression_boost_pct
  FROM events e
  JOIN event_stop_impacts esi ON esi.event_id = e.id
  WHERE esi.bus_stop_id = p_bus_stop_id
    AND e.status = 'approved'
    AND e.start_date::date <= p_date
    AND e.end_date::date >= p_date
    AND esi.is_active = true
  ORDER BY esi.impact_score DESC;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 6. RLS POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_stop_impacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE event_categories ENABLE ROW LEVEL SECURITY;

-- Event categories: Public read
CREATE POLICY "Event categories are viewable by everyone"
  ON event_categories FOR SELECT
  TO authenticated, anon
  USING (true);

-- Events: Public read for approved events
CREATE POLICY "Approved events are viewable by everyone"
  ON events FOR SELECT
  TO authenticated, anon
  USING (status = 'approved');

-- Events: Faces can see all events
CREATE POLICY "Faces can view all events"
  ON events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND t.type = 'Faces'
        AND tm.active = true
    )
  );

-- Events: Faces can insert/update/delete
CREATE POLICY "Faces can manage events"
  ON events FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND t.type = 'Faces'
        AND tm.active = true
    )
  );

-- Event impacts: Public read
CREATE POLICY "Event impacts are viewable by everyone"
  ON event_stop_impacts FOR SELECT
  TO authenticated, anon
  USING (true);

-- Event impacts: Faces can manage
CREATE POLICY "Faces can manage event impacts"
  ON event_stop_impacts FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM tenant_members tm
      JOIN tenants t ON t.id = tm.tenant_id
      WHERE tm.user_id = auth.uid()
        AND t.type = 'Faces'
        AND tm.active = true
    )
  );

-- =====================================================
-- 7. COMMENTS
-- =====================================================

COMMENT ON TABLE events IS 'Stores all events that may impact bus stop impressions';
COMMENT ON TABLE event_stop_impacts IS 'Pre-calculated impact scores for event-stop pairs';
COMMENT ON TABLE event_categories IS 'Event category definitions with default parameters';
COMMENT ON COLUMN events.impact_multiplier IS 'Base multiplier for impression boost (e.g., 1.5 = 50% increase)';
COMMENT ON COLUMN events.impact_radius_meters IS 'Maximum distance for event impact';
COMMENT ON COLUMN event_stop_impacts.impact_score IS 'Final calculated multiplier for this stop';

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================

-- Verify tables created
DO $$
BEGIN
  RAISE NOTICE 'Events system migration complete!';
  RAISE NOTICE 'Tables created: events, event_categories, event_stop_impacts, event_scraping_log';
  RAISE NOTICE 'Functions created: calculate_event_stop_distance, get_active_events, get_events_for_stop';
  RAISE NOTICE 'RLS policies enabled for security';
END $$;
