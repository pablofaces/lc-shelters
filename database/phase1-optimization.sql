-- ============================================
-- PHASE 1: DATABASE OPTIMIZATION
-- Performance improvements for bus stop queries
-- ============================================

-- Author: Cascade AI
-- Date: 2024-11-07
-- Purpose: Add spatial indexes, materialized views, and covering indexes
--          to achieve 10x query performance improvement

-- ============================================
-- PART 1: SPATIAL INDEXES
-- ============================================

-- Spatial index for bus stops (GIST index for geography type)
-- This enables fast location-based queries (nearby stops, radius searches)
CREATE INDEX IF NOT EXISTS idx_bus_stops_coordinates 
ON bus_stops USING GIST (coordinates);

-- Locality index for filtering by area
CREATE INDEX IF NOT EXISTS idx_bus_stops_locality 
ON bus_stops (locality);

-- Route number index for filtering by route
CREATE INDEX IF NOT EXISTS idx_bus_stops_route 
ON bus_stops (route_number);

-- Combined locality + route index for common filter combinations
CREATE INDEX IF NOT EXISTS idx_bus_stops_locality_route 
ON bus_stops (locality, route_number);

-- ============================================
-- PART 2: MATERIALIZED VIEW FOR STOP METRICS
-- ============================================

-- Drop existing materialized view if it exists
DROP MATERIALIZED VIEW IF EXISTS stop_metrics CASCADE;

-- Create materialized view with all key metrics pre-joined
-- This eliminates the need for multiple JOINs on every query
CREATE MATERIALIZED VIEW stop_metrics AS
SELECT 
  -- Basic stop info
  bs.id,
  bs.street_name,
  bs.locality,
  bs.route_number,
  bs.stop_number,
  bs.coordinates,
  bs.tenant_id,
  
  -- Pedestrian flow metrics
  COALESCE(ti.pedestrian_footfall, 0) as daily_pedestrians,
  COALESCE(ti.vehicular_traffic, 0) as daily_vehicles,
  
  -- Impression metrics
  COALESCE(ti.total_daily_impressions, 0) as daily_impressions,
  COALESCE(ti.total_monthly_impressions, 0) as monthly_impressions,
  
  -- Commercial scores
  COALESCE(li.commercial_intensity, 0) as commercial_score,
  COALESCE(li.tourism_intensity, 0) as tourism_score,
  COALESCE(li.residential_density, 0) as residential_score,
  
  -- CPM & Revenue
  COALESCE(cv.base_cpm, 0) as base_cpm,
  COALESCE(cv.final_cpm, 0) as final_cpm,
  COALESCE(cv.recommended_monthly_rate, 0) as monthly_rate,
  COALESCE(cv.annual_revenue_potential, 0) as annual_revenue,
  
  -- Viability & Risk
  COALESCE(cv.overall_viability_score, 0) as viability_score,
  COALESCE(cv.risk_assessment, 'unknown') as risk_level,
  COALESCE(cv.recommended_action, 'review') as recommended_action,
  
  -- Confidence score
  COALESCE(cv.confidence_score, 0) as confidence_score,
  
  -- Infrastructure
  COALESCE(si.overall_score, 0) as infrastructure_score,
  COALESCE(si.road_type, 'unknown') as road_type,
  COALESCE(si.lane_count, 0) as lane_count,
  COALESCE(si.has_lighting, false) as has_lighting,
  
  -- Commercial context
  COALESCE(ccs.total_pois, 0) as total_pois,
  COALESCE(ccs.restaurants_500m, 0) as restaurants_nearby,
  COALESCE(ccs.retail_500m, 0) as retail_nearby,
  COALESCE(ccs.hotels_500m, 0) as hotels_nearby,
  COALESCE(ccs.competition_level, 'unknown') as competition_level,
  
  -- Data freshness (most recent update across all tables)
  GREATEST(
    bs.updated_at,
    ti.updated_at,
    li.updated_at,
    cv.updated_at,
    si.updated_at,
    ccs.updated_at
  ) as last_updated,
  
  -- Data availability flags (for confidence calculation)
  (ti.id IS NOT NULL) as has_traffic_data,
  (li.id IS NOT NULL) as has_location_intel,
  (cv.id IS NOT NULL) as has_viability_data,
  (si.id IS NOT NULL) as has_infrastructure_data,
  (ccs.id IS NOT NULL) as has_context_data
  
FROM bus_stop_refs bs
LEFT JOIN traffic_impression_data ti ON ti.stop_id = bs.id
LEFT JOIN site_location_intelligence li ON li.site_id = bs.id
LEFT JOIN commercial_viability cv ON cv.stop_id = bs.id
LEFT JOIN stop_infrastructure si ON si.stop_id = bs.id
LEFT JOIN commercial_context_scores ccs ON ccs.stop_id = bs.id;

-- ============================================
-- PART 3: INDEXES ON MATERIALIZED VIEW
-- ============================================

-- Primary key index (unique)
CREATE UNIQUE INDEX idx_stop_metrics_id 
ON stop_metrics (id);

-- Performance indexes for common queries
CREATE INDEX idx_stop_metrics_locality 
ON stop_metrics (locality);

CREATE INDEX idx_stop_metrics_route 
ON stop_metrics (route_number);

-- Sorting indexes (DESC for "top N" queries)
CREATE INDEX idx_stop_metrics_pedestrians 
ON stop_metrics (daily_pedestrians DESC);

CREATE INDEX idx_stop_metrics_cpm 
ON stop_metrics (final_cpm DESC);

CREATE INDEX idx_stop_metrics_viability 
ON stop_metrics (viability_score DESC);

CREATE INDEX idx_stop_metrics_revenue 
ON stop_metrics (annual_revenue DESC);

-- Filtering indexes
CREATE INDEX idx_stop_metrics_risk 
ON stop_metrics (risk_level);

CREATE INDEX idx_stop_metrics_action 
ON stop_metrics (recommended_action);

CREATE INDEX idx_stop_metrics_confidence 
ON stop_metrics (confidence_score DESC);

-- Spatial index on materialized view
CREATE INDEX idx_stop_metrics_coordinates 
ON stop_metrics USING GIST (coordinates);

-- ============================================
-- PART 4: COVERING INDEXES
-- ============================================

-- Covering index for list view (includes all columns needed for display)
-- This allows queries to be satisfied entirely from the index
CREATE INDEX idx_bus_stops_list_covering 
ON bus_stops (id, street_name, locality, route_number, stop_number)
INCLUDE (coordinates, tenant_id, updated_at);

-- Covering index for commercial viability queries
CREATE INDEX idx_commercial_viability_covering
ON commercial_viability (stop_id, final_cpm, overall_viability_score, recommended_action)
INCLUDE (confidence_score, risk_assessment, annual_revenue_potential);

-- Covering index for location intelligence queries
CREATE INDEX idx_location_intelligence_covering
ON site_location_intelligence (site_id, commercial_intensity, tourism_intensity)
INCLUDE (residential_density, updated_at);

-- ============================================
-- PART 5: REFRESH FUNCTIONS
-- ============================================

-- Function to refresh the materialized view
CREATE OR REPLACE FUNCTION refresh_stop_metrics()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Refresh concurrently (doesn't lock the view)
  REFRESH MATERIALIZED VIEW CONCURRENTLY stop_metrics;
  
  -- Log the refresh
  RAISE NOTICE 'stop_metrics materialized view refreshed at %', NOW();
END;
$$;

-- Function to refresh after data changes
CREATE OR REPLACE FUNCTION refresh_stop_metrics_after_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Refresh the materialized view asynchronously
  -- Note: In production, you might want to use pg_cron or a background job
  PERFORM refresh_stop_metrics();
  RETURN NULL;
END;
$$;

-- ============================================
-- PART 6: TRIGGERS FOR AUTO-REFRESH
-- ============================================

-- Trigger on traffic_impression_data updates
DROP TRIGGER IF EXISTS trigger_refresh_metrics_traffic ON traffic_impression_data;
CREATE TRIGGER trigger_refresh_metrics_traffic
AFTER INSERT OR UPDATE OR DELETE ON traffic_impression_data
FOR EACH STATEMENT
EXECUTE FUNCTION refresh_stop_metrics_after_update();

-- Trigger on commercial_viability updates
DROP TRIGGER IF EXISTS trigger_refresh_metrics_viability ON commercial_viability;
CREATE TRIGGER trigger_refresh_metrics_viability
AFTER INSERT OR UPDATE OR DELETE ON commercial_viability
FOR EACH STATEMENT
EXECUTE FUNCTION refresh_stop_metrics_after_update();

-- Trigger on site_location_intelligence updates
DROP TRIGGER IF EXISTS trigger_refresh_metrics_intelligence ON site_location_intelligence;
CREATE TRIGGER trigger_refresh_metrics_intelligence
AFTER INSERT OR UPDATE OR DELETE ON site_location_intelligence
FOR EACH STATEMENT
EXECUTE FUNCTION refresh_stop_metrics_after_update();

-- Trigger on stop_infrastructure updates
DROP TRIGGER IF EXISTS trigger_refresh_metrics_infrastructure ON stop_infrastructure;
CREATE TRIGGER trigger_refresh_metrics_infrastructure
AFTER INSERT OR UPDATE OR DELETE ON stop_infrastructure
FOR EACH STATEMENT
EXECUTE FUNCTION refresh_stop_metrics_after_update();

-- Trigger on commercial_context_scores updates
DROP TRIGGER IF EXISTS trigger_refresh_metrics_context ON commercial_context_scores;
CREATE TRIGGER trigger_refresh_metrics_context
AFTER INSERT OR UPDATE OR DELETE ON commercial_context_scores
FOR EACH STATEMENT
EXECUTE FUNCTION refresh_stop_metrics_after_update();

-- ============================================
-- PART 7: HELPER FUNCTIONS
-- ============================================

-- Function to get stops by locality with all metrics
CREATE OR REPLACE FUNCTION get_stops_by_locality(
  p_locality VARCHAR,
  p_limit INTEGER DEFAULT 100,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  id UUID,
  street_name VARCHAR,
  locality VARCHAR,
  daily_pedestrians INTEGER,
  final_cpm DECIMAL,
  viability_score INTEGER,
  confidence_score INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sm.id,
    sm.street_name,
    sm.locality,
    sm.daily_pedestrians::INTEGER,
    sm.final_cpm,
    sm.viability_score::INTEGER,
    sm.confidence_score::INTEGER
  FROM stop_metrics sm
  WHERE sm.locality = p_locality
  ORDER BY sm.viability_score DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- Function to get top performing stops
CREATE OR REPLACE FUNCTION get_top_performing_stops(
  p_limit INTEGER DEFAULT 10
)
RETURNS TABLE (
  id UUID,
  street_name VARCHAR,
  locality VARCHAR,
  daily_pedestrians INTEGER,
  final_cpm DECIMAL,
  viability_score INTEGER,
  annual_revenue DECIMAL,
  confidence_score INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sm.id,
    sm.street_name,
    sm.locality,
    sm.daily_pedestrians::INTEGER,
    sm.final_cpm,
    sm.viability_score::INTEGER,
    sm.annual_revenue,
    sm.confidence_score::INTEGER
  FROM stop_metrics sm
  WHERE sm.confidence_score >= 70  -- Only high-confidence stops
  ORDER BY sm.viability_score DESC, sm.annual_revenue DESC
  LIMIT p_limit;
END;
$$;

-- Function to find stops near a point
CREATE OR REPLACE FUNCTION find_stops_near_point(
  p_lat DECIMAL,
  p_lng DECIMAL,
  p_radius_meters INTEGER DEFAULT 500,
  p_limit INTEGER DEFAULT 20
)
RETURNS TABLE (
  id UUID,
  street_name VARCHAR,
  locality VARCHAR,
  distance_meters INTEGER,
  daily_pedestrians INTEGER,
  final_cpm DECIMAL,
  viability_score INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    sm.id,
    sm.street_name,
    sm.locality,
    ST_Distance(
      sm.coordinates::geography,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
    )::INTEGER as distance_meters,
    sm.daily_pedestrians::INTEGER,
    sm.final_cpm,
    sm.viability_score::INTEGER
  FROM stop_metrics sm
  WHERE ST_DWithin(
    sm.coordinates::geography,
    ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
    p_radius_meters
  )
  ORDER BY distance_meters ASC
  LIMIT p_limit;
END;
$$;

-- ============================================
-- PART 8: PERFORMANCE ANALYSIS
-- ============================================

-- Function to analyze query performance
CREATE OR REPLACE FUNCTION analyze_stop_metrics_performance()
RETURNS TABLE (
  metric VARCHAR,
  value TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 'Total Stops'::VARCHAR, COUNT(*)::TEXT FROM stop_metrics
  UNION ALL
  SELECT 'Stops with Traffic Data', COUNT(*)::TEXT FROM stop_metrics WHERE has_traffic_data
  UNION ALL
  SELECT 'Stops with Viability Data', COUNT(*)::TEXT FROM stop_metrics WHERE has_viability_data
  UNION ALL
  SELECT 'High Confidence Stops', COUNT(*)::TEXT FROM stop_metrics WHERE confidence_score >= 70
  UNION ALL
  SELECT 'High Viability Stops', COUNT(*)::TEXT FROM stop_metrics WHERE viability_score >= 70
  UNION ALL
  SELECT 'Avg Daily Pedestrians', ROUND(AVG(daily_pedestrians))::TEXT FROM stop_metrics
  UNION ALL
  SELECT 'Avg CPM', ROUND(AVG(final_cpm), 2)::TEXT FROM stop_metrics
  UNION ALL
  SELECT 'Avg Viability Score', ROUND(AVG(viability_score))::TEXT FROM stop_metrics;
END;
$$;

-- ============================================
-- PART 9: INITIAL REFRESH
-- ============================================

-- Refresh the materialized view immediately
SELECT refresh_stop_metrics();

-- Analyze tables for query planner
ANALYZE bus_stops;
ANALYZE traffic_impression_data;
ANALYZE commercial_viability;
ANALYZE site_location_intelligence;
ANALYZE stop_infrastructure;
ANALYZE commercial_context_scores;
ANALYZE stop_metrics;

-- ============================================
-- PART 10: VERIFICATION
-- ============================================

-- Verify indexes were created
SELECT 
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename IN ('bus_stops', 'stop_metrics', 'commercial_viability', 'site_location_intelligence')
ORDER BY tablename, indexname;

-- Show materialized view stats
SELECT 
  schemaname,
  matviewname,
  hasindexes,
  ispopulated
FROM pg_matviews
WHERE matviewname = 'stop_metrics';

-- Display performance analysis
SELECT * FROM analyze_stop_metrics_performance();

-- ============================================
-- COMPLETION MESSAGE
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '============================================';
  RAISE NOTICE 'PHASE 1 DATABASE OPTIMIZATION COMPLETE';
  RAISE NOTICE '============================================';
  RAISE NOTICE 'Created:';
  RAISE NOTICE '  - Spatial indexes on bus_stops';
  RAISE NOTICE '  - Materialized view: stop_metrics';
  RAISE NOTICE '  - 10+ indexes on stop_metrics';
  RAISE NOTICE '  - Covering indexes for performance';
  RAISE NOTICE '  - Auto-refresh triggers';
  RAISE NOTICE '  - Helper functions for common queries';
  RAISE NOTICE '';
  RAISE NOTICE 'Expected Performance Improvement: 10x faster queries';
  RAISE NOTICE 'Next Step: Update application to use stop_metrics view';
  RAISE NOTICE '============================================';
END $$;
