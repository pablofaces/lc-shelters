-- =====================================================
-- OSM PostGIS Setup
-- Creates tables for local OSM data storage
-- =====================================================

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- =====================================================
-- OSM ROADS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS osm_roads (
  id BIGINT PRIMARY KEY,
  osm_id BIGINT,
  name TEXT,
  highway TEXT,  -- motorway, primary, secondary, residential, etc.
  lanes INTEGER,
  maxspeed TEXT,
  surface TEXT,
  lit TEXT,  -- yes/no for street lighting
  sidewalk TEXT,  -- yes/no/both/left/right
  oneway TEXT,
  width NUMERIC,
  geometry GEOGRAPHY(LINESTRING, 4326),
  tags JSONB,  -- All other OSM tags
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Comment on table
COMMENT ON TABLE osm_roads IS 'OpenStreetMap road network data for Malta';
COMMENT ON COLUMN osm_roads.highway IS 'Road classification: motorway, primary, secondary, residential, etc.';
COMMENT ON COLUMN osm_roads.lanes IS 'Number of lanes';
COMMENT ON COLUMN osm_roads.maxspeed IS 'Speed limit (e.g., "50", "80 km/h")';
COMMENT ON COLUMN osm_roads.lit IS 'Street lighting present (yes/no)';
COMMENT ON COLUMN osm_roads.sidewalk IS 'Sidewalk presence (yes/no/both/left/right)';

-- =====================================================
-- OSM POIS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS osm_pois (
  id BIGINT PRIMARY KEY,
  osm_id BIGINT,
  name TEXT,
  amenity TEXT,  -- restaurant, cafe, bank, etc.
  shop TEXT,  -- supermarket, bakery, etc.
  tourism TEXT,  -- hotel, museum, etc.
  leisure TEXT,  -- park, playground, etc.
  building TEXT,
  geometry GEOGRAPHY(POINT, 4326),
  tags JSONB,  -- All other OSM tags
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Comment on table
COMMENT ON TABLE osm_pois IS 'OpenStreetMap points of interest for Malta';
COMMENT ON COLUMN osm_pois.amenity IS 'Amenity type: restaurant, cafe, bank, etc.';
COMMENT ON COLUMN osm_pois.shop IS 'Shop type: supermarket, bakery, etc.';
COMMENT ON COLUMN osm_pois.tourism IS 'Tourism type: hotel, museum, etc.';
COMMENT ON COLUMN osm_pois.leisure IS 'Leisure type: park, playground, etc.';

-- =====================================================
-- SPATIAL INDEXES
-- =====================================================

-- Spatial index on roads geometry (for distance queries)
CREATE INDEX IF NOT EXISTS idx_osm_roads_geom 
  ON osm_roads USING GIST(geometry);

-- Index on road type (for filtering)
CREATE INDEX IF NOT EXISTS idx_osm_roads_highway 
  ON osm_roads(highway);

-- Spatial index on POIs geometry (for distance queries)
CREATE INDEX IF NOT EXISTS idx_osm_pois_geom 
  ON osm_pois USING GIST(geometry);

-- Indexes on POI categories (for filtering)
CREATE INDEX IF NOT EXISTS idx_osm_pois_amenity 
  ON osm_pois(amenity) WHERE amenity IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_osm_pois_shop 
  ON osm_pois(shop) WHERE shop IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_osm_pois_tourism 
  ON osm_pois(tourism) WHERE tourism IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_osm_pois_leisure 
  ON osm_pois(leisure) WHERE leisure IS NOT NULL;

-- =====================================================
-- RLS POLICIES
-- =====================================================

-- Enable RLS
ALTER TABLE osm_roads ENABLE ROW LEVEL SECURITY;
ALTER TABLE osm_pois ENABLE ROW LEVEL SECURITY;

-- Allow public read access (data is public OSM data)
CREATE POLICY "Allow public read access to OSM roads"
  ON osm_roads FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow public read access to OSM POIs"
  ON osm_pois FOR SELECT
  TO anon, authenticated
  USING (true);

-- Only service role can insert/update/delete
CREATE POLICY "Only service role can modify OSM roads"
  ON osm_roads FOR ALL
  TO service_role
  USING (true);

CREATE POLICY "Only service role can modify OSM POIs"
  ON osm_pois FOR ALL
  TO service_role
  USING (true);

-- =====================================================
-- ENRICHMENT FUNCTION
-- =====================================================

CREATE OR REPLACE FUNCTION enrich_stop_with_osm(
  stop_lat FLOAT,
  stop_lng FLOAT,
  radius_meters INT DEFAULT 500
)
RETURNS JSONB AS $$
DECLARE
  stop_point GEOGRAPHY;
  nearest_road RECORD;
  poi_counts JSONB;
  result JSONB;
BEGIN
  -- Create point from coordinates
  stop_point := ST_SetSRID(ST_MakePoint(stop_lng, stop_lat), 4326)::geography;
  
  -- Get nearest road (within 50m)
  SELECT 
    name,
    highway as road_type,
    lanes,
    maxspeed as speed_limit,
    CASE WHEN sidewalk IN ('yes', 'both', 'left', 'right') THEN true ELSE false END as has_sidewalk,
    CASE WHEN lit = 'yes' THEN true ELSE false END as has_lighting,
    ST_Distance(geometry, stop_point) as distance
  INTO nearest_road
  FROM osm_roads
  WHERE ST_DWithin(geometry, stop_point, 50)
  ORDER BY ST_Distance(geometry, stop_point)
  LIMIT 1;
  
  -- Count POIs at different radii
  WITH poi_data AS (
    SELECT 
      COALESCE(amenity, shop, tourism, leisure, 'other') as category,
      CASE 
        WHEN ST_DWithin(geometry, stop_point, 50) THEN '50m'
        WHEN ST_DWithin(geometry, stop_point, 100) THEN '100m'
        WHEN ST_DWithin(geometry, stop_point, 250) THEN '250m'
        WHEN ST_DWithin(geometry, stop_point, 500) THEN '500m'
      END as radius
    FROM osm_pois
    WHERE ST_DWithin(geometry, stop_point, radius_meters)
  )
  SELECT jsonb_object_agg(
    radius,
    (SELECT jsonb_object_agg(category, count) 
     FROM (
       SELECT category, COUNT(*)::int as count 
       FROM poi_data p2 
       WHERE p2.radius = p1.radius 
       GROUP BY category
     ) sub)
  )
  INTO poi_counts
  FROM (SELECT DISTINCT radius FROM poi_data) p1;
  
  -- Build result
  result := jsonb_build_object(
    'road_info', CASE WHEN nearest_road IS NOT NULL THEN
      jsonb_build_object(
        'name', nearest_road.name,
        'type', nearest_road.road_type,
        'lanes', nearest_road.lanes,
        'speed_limit', nearest_road.speed_limit,
        'has_sidewalk', nearest_road.has_sidewalk,
        'has_lighting', nearest_road.has_lighting,
        'distance', ROUND(nearest_road.distance::numeric, 2)
      )
    ELSE NULL END,
    'poi_counts', COALESCE(poi_counts, '{}'::jsonb),
    'enriched_at', NOW()
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Comment on function
COMMENT ON FUNCTION enrich_stop_with_osm IS 'Enriches a bus stop with OSM data (road info and POI counts)';

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION enrich_stop_with_osm TO authenticated, anon;

-- =====================================================
-- HELPER FUNCTIONS
-- =====================================================

-- Function to get OSM statistics
CREATE OR REPLACE FUNCTION get_osm_statistics()
RETURNS JSONB AS $$
DECLARE
  result JSONB;
BEGIN
  SELECT jsonb_build_object(
    'roads', (
      SELECT jsonb_build_object(
        'total', COUNT(*),
        'by_type', (
          SELECT jsonb_object_agg(highway, count)
          FROM (
            SELECT highway, COUNT(*) as count
            FROM osm_roads
            WHERE highway IS NOT NULL
            GROUP BY highway
            ORDER BY count DESC
            LIMIT 10
          ) sub
        )
      )
      FROM osm_roads
    ),
    'pois', (
      SELECT jsonb_build_object(
        'total', COUNT(*),
        'by_amenity', (
          SELECT jsonb_object_agg(amenity, count)
          FROM (
            SELECT amenity, COUNT(*) as count
            FROM osm_pois
            WHERE amenity IS NOT NULL
            GROUP BY amenity
            ORDER BY count DESC
            LIMIT 10
          ) sub
        ),
        'by_shop', (
          SELECT jsonb_object_agg(shop, count)
          FROM (
            SELECT shop, COUNT(*) as count
            FROM osm_pois
            WHERE shop IS NOT NULL
            GROUP BY shop
            ORDER BY count DESC
            LIMIT 10
          ) sub
        )
      )
      FROM osm_pois
    ),
    'last_updated', (
      SELECT MAX(created_at) FROM (
        SELECT created_at FROM osm_roads
        UNION ALL
        SELECT created_at FROM osm_pois
      ) combined
    )
  ) INTO result;
  
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION get_osm_statistics IS 'Returns statistics about OSM data in the database';
GRANT EXECUTE ON FUNCTION get_osm_statistics TO authenticated, anon;

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check if PostGIS is enabled
SELECT postgis_version();

-- Check if tables exist
SELECT 
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE tablename IN ('osm_roads', 'osm_pois');

-- Check indexes
SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename IN ('osm_roads', 'osm_pois')
ORDER BY tablename, indexname;

-- =====================================================
-- SETUP COMPLETE
-- =====================================================

SELECT 'OSM PostGIS setup complete!' as status;
SELECT 'Next: Import Malta OSM data using import-osm-data.ts' as next_step;
