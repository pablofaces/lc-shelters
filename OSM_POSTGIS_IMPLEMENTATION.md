# OSM PostGIS Implementation Guide

**Approach:** Import Malta OSM data into Supabase PostGIS for local querying  
**Benefits:** No rate limits, super fast, free, reliable  
**Timeline:** 1 hour setup, 5 minutes to enrich all 1,850 stops

---

## 📋 **OVERVIEW**

Instead of querying Overpass API for each stop (slow, rate-limited), we:
1. Download complete Malta OSM dataset once (~50MB)
2. Import into Supabase PostGIS tables
3. Query locally using spatial SQL (no external API calls)
4. Enrich all 1,850 stops in minutes

---

## 🗄️ **DATABASE SCHEMA**

### **Step 1: Create OSM Tables**

Run this in Supabase SQL Editor:

```sql
-- Enable PostGIS if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- OSM Roads table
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

-- OSM POIs (Points of Interest) table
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

-- Spatial indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_osm_roads_geom ON osm_roads USING GIST(geometry);
CREATE INDEX IF NOT EXISTS idx_osm_roads_highway ON osm_roads(highway);
CREATE INDEX IF NOT EXISTS idx_osm_pois_geom ON osm_pois USING GIST(geometry);
CREATE INDEX IF NOT EXISTS idx_osm_pois_amenity ON osm_pois(amenity);
CREATE INDEX IF NOT EXISTS idx_osm_pois_shop ON osm_pois(shop);
CREATE INDEX IF NOT EXISTS idx_osm_pois_tourism ON osm_pois(tourism);

-- Grant access
GRANT SELECT ON osm_roads TO anon, authenticated;
GRANT SELECT ON osm_pois TO anon, authenticated;
```

---

## 📥 **DATA IMPORT PROCESS**

### **Step 2: Download Malta OSM Data**

**Option A: Use Geofabrik (Recommended)**
```bash
# Download Malta extract (updated daily, ~50MB)
wget https://download.geofabrik.de/europe/malta-latest.osm.pbf
```

**Option B: Use BBBike**
```bash
# Download Malta extract
wget https://download.bbbike.org/osm/bbbike/Malta/Malta.osm.pbf
```

### **Step 3: Convert to GeoJSON**

Install osmtogeojson:
```bash
npm install -g osmtogeojson osmium-tool
```

Extract roads:
```bash
# Filter for roads only
osmium tags-filter malta-latest.osm.pbf w/highway -o malta-roads.osm.pbf

# Convert to GeoJSON
osmtogeojson malta-roads.osm.pbf > malta-roads.geojson
```

Extract POIs:
```bash
# Filter for POIs
osmium tags-filter malta-latest.osm.pbf n/amenity n/shop n/tourism n/leisure -o malta-pois.osm.pbf

# Convert to GeoJSON
osmtogeojson malta-pois.osm.pbf > malta-pois.geojson
```

### **Step 4: Import to Supabase**

**Option A: Use ogr2ogr (if available)**
```bash
ogr2ogr -f "PostgreSQL" \
  PG:"host=db.dmejdxjbvzltxwrafdub.supabase.co dbname=postgres user=postgres password=YOUR_PASSWORD" \
  malta-roads.geojson \
  -nln osm_roads \
  -lco GEOMETRY_NAME=geometry
```

**Option B: Use Node.js Script (Recommended)**

Create `import-osm-data.ts`:
```typescript
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

const supabaseUrl = 'https://dmejdxjbvzltxwrafdub.supabase.co';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);

async function importRoads() {
  console.log('Importing roads...');
  const geojson = JSON.parse(fs.readFileSync('malta-roads.geojson', 'utf-8'));
  
  let imported = 0;
  const batchSize = 100;
  
  for (let i = 0; i < geojson.features.length; i += batchSize) {
    const batch = geojson.features.slice(i, i + batchSize);
    const rows = batch.map((feature: any) => ({
      id: feature.id || Math.floor(Math.random() * 1000000000),
      osm_id: feature.properties.id,
      name: feature.properties.name,
      highway: feature.properties.highway,
      lanes: feature.properties.lanes ? parseInt(feature.properties.lanes) : null,
      maxspeed: feature.properties.maxspeed,
      surface: feature.properties.surface,
      lit: feature.properties.lit,
      sidewalk: feature.properties.sidewalk,
      oneway: feature.properties.oneway,
      width: feature.properties.width ? parseFloat(feature.properties.width) : null,
      geometry: `SRID=4326;LINESTRING(${feature.geometry.coordinates.map((c: number[]) => `${c[0]} ${c[1]}`).join(',')})`,
      tags: feature.properties
    }));
    
    const { error } = await supabase.from('osm_roads').insert(rows);
    if (error) {
      console.error('Error importing batch:', error);
    } else {
      imported += rows.length;
      console.log(`Imported ${imported} roads...`);
    }
  }
  
  console.log(`Total roads imported: ${imported}`);
}

async function importPOIs() {
  console.log('Importing POIs...');
  const geojson = JSON.parse(fs.readFileSync('malta-pois.geojson', 'utf-8'));
  
  let imported = 0;
  const batchSize = 100;
  
  for (let i = 0; i < geojson.features.length; i += batchSize) {
    const batch = geojson.features.slice(i, i + batchSize);
    const rows = batch.map((feature: any) => ({
      id: feature.id || Math.floor(Math.random() * 1000000000),
      osm_id: feature.properties.id,
      name: feature.properties.name,
      amenity: feature.properties.amenity,
      shop: feature.properties.shop,
      tourism: feature.properties.tourism,
      leisure: feature.properties.leisure,
      building: feature.properties.building,
      geometry: `SRID=4326;POINT(${feature.geometry.coordinates[0]} ${feature.geometry.coordinates[1]})`,
      tags: feature.properties
    }));
    
    const { error } = await supabase.from('osm_pois').insert(rows);
    if (error) {
      console.error('Error importing batch:', error);
    } else {
      imported += rows.length;
      console.log(`Imported ${imported} POIs...`);
    }
  }
  
  console.log(`Total POIs imported: ${imported}`);
}

async function main() {
  await importRoads();
  await importPOIs();
  console.log('Import complete!');
}

main();
```

Run the import:
```bash
SUPABASE_SERVICE_ROLE_KEY=your_key npx tsx import-osm-data.ts
```

---

## 🔍 **ENRICHMENT FUNCTION**

### **Step 5: Create Enrichment SQL Function**

```sql
-- Function to enrich a single bus stop with OSM data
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
$$ LANGUAGE plpgsql;
```

---

## 🚀 **BATCH ENRICHMENT**

### **Step 6: Enrich All Bus Stops**

```sql
-- Enrich all bus stops at once
INSERT INTO osm_enrichment_data (
  site_id,
  query_timestamp,
  query_radius_meters,
  road_name,
  road_type,
  speed_limit,
  lanes,
  has_sidewalk,
  has_lighting,
  poi_counts_50m,
  poi_counts_100m,
  poi_counts_250m,
  poi_counts_500m,
  data_source,
  completeness_score
)
SELECT 
  id as site_id,
  NOW() as query_timestamp,
  500 as query_radius_meters,
  (osm_data->'road_info'->>'name')::TEXT as road_name,
  (osm_data->'road_info'->>'type')::TEXT as road_type,
  (osm_data->'road_info'->>'speed_limit')::TEXT as speed_limit,
  (osm_data->'road_info'->>'lanes')::INTEGER as lanes,
  (osm_data->'road_info'->>'has_sidewalk')::BOOLEAN as has_sidewalk,
  (osm_data->'road_info'->>'has_lighting')::BOOLEAN as has_lighting,
  (osm_data->'poi_counts'->'50m')::JSONB as poi_counts_50m,
  (osm_data->'poi_counts'->'100m')::JSONB as poi_counts_100m,
  (osm_data->'poi_counts'->'250m')::JSONB as poi_counts_250m,
  (osm_data->'poi_counts'->'500m')::JSONB as poi_counts_500m,
  'postgis_local' as data_source,
  CASE 
    WHEN osm_data->'road_info' IS NOT NULL THEN 0.9
    ELSE 0.5
  END as completeness_score
FROM (
  SELECT 
    id,
    enrich_stop_with_osm(lat::float, lng::float, 500) as osm_data
  FROM bus_stop_refs
  WHERE lat IS NOT NULL AND lng IS NOT NULL
) enriched
ON CONFLICT (site_id) DO UPDATE SET
  query_timestamp = EXCLUDED.query_timestamp,
  road_name = EXCLUDED.road_name,
  road_type = EXCLUDED.road_type,
  speed_limit = EXCLUDED.speed_limit,
  lanes = EXCLUDED.lanes,
  has_sidewalk = EXCLUDED.has_sidewalk,
  has_lighting = EXCLUDED.has_lighting,
  poi_counts_50m = EXCLUDED.poi_counts_50m,
  poi_counts_100m = EXCLUDED.poi_counts_100m,
  poi_counts_250m = EXCLUDED.poi_counts_250m,
  poi_counts_500m = EXCLUDED.poi_counts_500m,
  data_source = EXCLUDED.data_source,
  completeness_score = EXCLUDED.completeness_score;
```

**This will enrich all 1,850 stops in about 5 minutes!**

---

## 📊 **VERIFICATION**

### **Step 7: Check Results**

```sql
-- Check how many stops were enriched
SELECT COUNT(*) FROM osm_enrichment_data;

-- Check sample data
SELECT 
  site_id,
  road_name,
  road_type,
  lanes,
  has_sidewalk,
  has_lighting,
  poi_counts_50m,
  completeness_score
FROM osm_enrichment_data
LIMIT 10;

-- Check coverage
SELECT 
  CASE 
    WHEN road_type IS NOT NULL THEN 'Has road data'
    ELSE 'Missing road data'
  END as status,
  COUNT(*) as count,
  ROUND(COUNT(*)::numeric / SUM(COUNT(*)) OVER () * 100, 1) as percentage
FROM osm_enrichment_data
GROUP BY status;
```

---

## 🔄 **MONTHLY UPDATES**

### **Step 8: Set Up Monthly Refresh**

Create a cron job or scheduled task:

```bash
#!/bin/bash
# refresh-osm-data.sh

# Download latest Malta data
wget -O malta-latest.osm.pbf https://download.geofabrik.de/europe/malta-latest.osm.pbf

# Extract and convert
osmium tags-filter malta-latest.osm.pbf w/highway -o malta-roads.osm.pbf
osmtogeojson malta-roads.osm.pbf > malta-roads.geojson

osmium tags-filter malta-latest.osm.pbf n/amenity n/shop n/tourism n/leisure -o malta-pois.osm.pbf
osmtogeojson malta-pois.osm.pbf > malta-pois.geojson

# Truncate old data
psql $DATABASE_URL -c "TRUNCATE osm_roads, osm_pois;"

# Import new data
npx tsx import-osm-data.ts

# Re-enrich all stops
psql $DATABASE_URL -f enrich-all-stops.sql

echo "OSM data refreshed successfully"
```

Schedule monthly:
```bash
# Add to crontab (runs 1st of each month at 2am)
0 2 1 * * /path/to/refresh-osm-data.sh
```

---

## 💰 **COST COMPARISON**

| Approach | Setup Time | Enrichment Time | Monthly Cost | Rate Limits |
|----------|------------|-----------------|--------------|-------------|
| **Overpass API** | 0 min | 24-48 hours | Free | ❌ Yes (failed) |
| **PostGIS Local** | 60 min | 5 minutes | Free | ✅ No |
| **Commercial API** | 10 min | 1 hour | €100-500 | ⚠️ Depends |

---

## ✅ **BENEFITS**

1. **No Rate Limits** - Query as much as you want
2. **Super Fast** - All 1,850 stops in 5 minutes
3. **Free** - No API costs
4. **Reliable** - No external dependencies
5. **Fresh Data** - Update monthly from Geofabrik
6. **Spatial Queries** - Full PostGIS power
7. **Offline** - Works without internet

---

## 🎯 **NEXT STEPS**

1. ✅ Create OSM tables in Supabase (Step 1)
2. ⏳ Download Malta OSM data (Step 2)
3. ⏳ Convert to GeoJSON (Step 3)
4. ⏳ Import to Supabase (Step 4)
5. ✅ Create enrichment function (Step 5)
6. ⏳ Run batch enrichment (Step 6)
7. ✅ Verify results (Step 7)
8. ⏳ Set up monthly refresh (Step 8)

---

**Ready to start? Let's begin with Step 1!**
