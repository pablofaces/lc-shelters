# 🏗️ Infrastructure & Commercial Viability Data Population Guide

## Problem
The **Infrastructure Scoring** and **Commercial Viability** cards are empty because:
1. `stop_infrastructure` table has no data
2. `commercial_viability` table has no data

## Solution Overview

### Data Flow Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                    EXISTING DATA SOURCES                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ✅ osm_enrichment_data (OSM)                                │
│     ├─ road_type, road_name                                  │
│     ├─ lanes, has_lighting                                   │
│     └─ speed_limit, has_sidewalk                             │
│                                                               │
│  ✅ bus_stop_passenger_data (Transport Malta)                │
│     └─ Monthly passenger counts                              │
│                                                               │
│  ❌ traffic_impression_data (MISSING)                        │
│     ├─ vehicular_traffic (needs manual input)                │
│     ├─ pedestrian_traffic (needs manual input)               │
│     └─ dwell_time_seconds (needs manual input)               │
│                                                               │
│  ❌ survey_data (PARTIAL)                                    │
│     └─ pavement_width_m (needs physical survey)              │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                    POPULATE MISSING DATA                     │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  Step 1: Auto-populate from OSM → stop_infrastructure        │
│  Step 2: Manual traffic estimates → traffic_impression_data  │
│  Step 3: Click "Estimate Traffic" → commercial_viability     │
│                                                               │
└─────────────────────────────────────────────────────────────┘
```

---

## Step 1: Auto-Populate Infrastructure from OSM

### SQL Script to Populate Basic Infrastructure

```sql
-- Populate stop_infrastructure with OSM data for all bus stops
INSERT INTO stop_infrastructure (
  stop_id,
  tenant_id,
  road_type,
  road_type_source,
  road_name,
  lane_count,
  lane_count_source,
  has_lighting,
  speed_limit_kmh,
  created_at,
  updated_at
)
SELECT 
  oe.site_id as stop_id,
  bs.tenant_id,
  oe.road_type,
  'osm' as road_type_source,
  oe.road_name,
  oe.lanes as lane_count,
  'osm' as lane_count_source,
  oe.has_lighting,
  oe.speed_limit as speed_limit_kmh,
  NOW() as created_at,
  NOW() as updated_at
FROM osm_enrichment_data oe
JOIN bus_stop_refs bs ON oe.site_id = bs.id
WHERE NOT EXISTS (
  SELECT 1 FROM stop_infrastructure si 
  WHERE si.stop_id = oe.site_id
)
AND oe.road_type IS NOT NULL;

-- Verify results
SELECT 
  COUNT(*) as total_populated,
  COUNT(DISTINCT tenant_id) as tenants_affected
FROM stop_infrastructure;
```

### Run via Supabase Dashboard

1. Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/sql/new
2. Paste the SQL above
3. Click "Run"
4. Refresh the bus stop detail page

**Expected Result:** Infrastructure Scoring card will show basic data (road type, lanes, lighting)

---

## Step 2: Populate Traffic Impression Data

### Option A: Manual Entry (Quick Start)

Create default estimates for all bus stops:

```sql
-- Insert default traffic estimates for all bus stops
INSERT INTO traffic_impression_data (
  stop_id,
  tenant_id,
  daily_passengers,
  vehicular_traffic,
  pedestrian_traffic,
  dwell_time_seconds,
  data_source,
  created_at,
  updated_at
)
SELECT 
  bs.id as stop_id,
  bs.tenant_id,
  COALESCE(
    (SELECT AVG(passenger_count) / 30 
     FROM bus_stop_passenger_data 
     WHERE bus_stop_id = bs.id),
    10
  ) as daily_passengers,
  CASE 
    WHEN bs.locality IN ('Valletta', 'Sliema') THEN 5000  -- High traffic areas
    WHEN bs.locality IN ('Attard') THEN 2000              -- Medium traffic areas
    ELSE 1000                                              -- Low traffic areas
  END as vehicular_traffic,
  CASE 
    WHEN bs.locality IN ('Valletta', 'Sliema') THEN 1000
    WHEN bs.locality IN ('Attard') THEN 500
    ELSE 200
  END as pedestrian_traffic,
  120 as dwell_time_seconds,  -- Default 2 minutes
  'estimated' as data_source,
  NOW() as created_at,
  NOW() as updated_at
FROM bus_stop_refs bs
WHERE NOT EXISTS (
  SELECT 1 FROM traffic_impression_data tid 
  WHERE tid.stop_id = bs.id
);

-- Verify results
SELECT 
  COUNT(*) as total_stops_with_traffic_data,
  AVG(vehicular_traffic) as avg_vehicular_traffic,
  AVG(pedestrian_traffic) as avg_pedestrian_traffic
FROM traffic_impression_data;
```

---

## Step 3: Calculate Commercial Viability

Once `traffic_impression_data` exists, click the **"Estimate Traffic"** button on the bus stop detail page.

**What happens:**
1. `CPMCalculationService.calculateImpressions()` runs
2. Calculates:
   - Bus passenger impressions (from Transport Malta data)
   - Vehicular impressions (from traffic_impression_data)
   - Pedestrian impressions (from traffic_impression_data)
3. Calculates CPM based on location factors
4. Inserts/updates `commercial_viability` table
5. Card displays populated data

---

## Quick Start: Populate Everything Now

### Run All Scripts in Sequence

```sql
-- 1. Populate Infrastructure from OSM
INSERT INTO stop_infrastructure (
  stop_id, tenant_id, road_type, road_type_source, 
  road_name, lane_count, lane_count_source, 
  has_lighting, speed_limit_kmh, created_at, updated_at
)
SELECT 
  oe.site_id, bs.tenant_id, oe.road_type, 'osm',
  oe.road_name, oe.lanes, 'osm',
  oe.has_lighting, oe.speed_limit, NOW(), NOW()
FROM osm_enrichment_data oe
JOIN bus_stop_refs bs ON oe.site_id = bs.id
WHERE NOT EXISTS (
  SELECT 1 FROM stop_infrastructure si WHERE si.stop_id = oe.site_id
)
AND oe.road_type IS NOT NULL;

-- 2. Populate Traffic Estimates
INSERT INTO traffic_impression_data (
  stop_id, tenant_id, daily_passengers, vehicular_traffic,
  pedestrian_traffic, dwell_time_seconds, data_source,
  created_at, updated_at
)
SELECT 
  bs.id,
  bs.tenant_id,
  COALESCE((SELECT AVG(passenger_count) / 30 FROM bus_stop_passenger_data WHERE bus_stop_id = bs.id), 10),
  CASE WHEN bs.locality IN ('Valletta', 'Sliema') THEN 5000 ELSE 2000 END,
  CASE WHEN bs.locality IN ('Valletta', 'Sliema') THEN 1000 ELSE 500 END,
  120,
  'estimated',
  NOW(),
  NOW()
FROM bus_stop_refs bs
WHERE NOT EXISTS (
  SELECT 1 FROM traffic_impression_data tid WHERE tid.stop_id = bs.id
);

-- 3. Verify
SELECT 
  (SELECT COUNT(*) FROM stop_infrastructure) as infrastructure_count,
  (SELECT COUNT(*) FROM traffic_impression_data) as traffic_data_count,
  (SELECT COUNT(*) FROM bus_stop_refs) as total_stops;
```

---

## Expected Results

### Before
- ❌ Infrastructure Scoring: "No infrastructure data available"
- ❌ Commercial Viability: "No commercial viability data available"

### After Step 1 (Infrastructure)
- ✅ Infrastructure Scoring: Shows road type, lanes, lighting
- ❌ Commercial Viability: Still empty (needs traffic data)

### After Step 2 (Traffic Data)
- ✅ Infrastructure Scoring: Shows road type, lanes, lighting
- ⚠️ Commercial Viability: Ready for calculation (button enabled)

### After Step 3 (Calculate)
- ✅ Infrastructure Scoring: Shows road type, lanes, lighting
- ✅ Commercial Viability: Shows full metrics (CPM, revenue, impressions)

---

## Data Sources Summary

### Infrastructure Scoring
| Field | Source | Status |
|-------|--------|--------|
| Road Type | `osm_enrichment_data.road_type` | ✅ Available |
| Road Name | `osm_enrichment_data.road_name` | ✅ Available |
| Lane Count | `osm_enrichment_data.lanes` | ✅ Available |
| Lighting | `osm_enrichment_data.has_lighting` | ✅ Available |
| Speed Limit | `osm_enrichment_data.speed_limit` | ✅ Available |
| Pavement Width | `survey_data.pavement_width_m` | ❌ Needs survey |
| Planning Zone | Manual input | ❌ Needs manual entry |

### Commercial Viability
| Field | Source | Status |
|-------|--------|--------|
| Daily Passengers | `bus_stop_passenger_data` | ✅ Available |
| Vehicular Traffic | `traffic_impression_data` | ❌ Needs estimates |
| Pedestrian Traffic | `traffic_impression_data` | ❌ Needs estimates |
| Dwell Time | `traffic_impression_data` | ❌ Needs estimates |
| CPM | Calculated | ⏳ After traffic data |
| Revenue | Calculated | ⏳ After traffic data |

---

## Troubleshooting

### Issue: Infrastructure card still empty after SQL

**Check:**
```sql
SELECT * FROM stop_infrastructure 
WHERE stop_id = '15e1e2e4-d279-4595-82f3-3ac71f5ceb6e';
```

**If no results:** OSM data might be missing for this stop. Click "Refresh Data" first.

### Issue: Commercial Viability calculation fails

**Check prerequisites:**
```sql
-- Must have traffic data
SELECT * FROM traffic_impression_data 
WHERE stop_id = '15e1e2e4-d279-4595-82f3-3ac71f5ceb6e';

-- Must have passenger data
SELECT * FROM bus_stop_passenger_data 
WHERE bus_stop_id = '15e1e2e4-d279-4595-82f3-3ac71f5ceb6e';
```

---

## Next Steps

1. **Run the Quick Start SQL** (above) to populate all stops
2. **Refresh the bus stop detail page** - Infrastructure card should show data
3. **Click "Estimate Traffic"** button - Commercial Viability card should populate
4. **Review data quality** - Update estimates as needed

---

**Status:** Ready to implement  
**Estimated Time:** 5 minutes to populate all stops with basic data  
**Data Quality:** Level 1 (Auto-populated) - sufficient for initial analysis
