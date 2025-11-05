# Database Schema - OSM Asset Enrichment

**Document:** 02-database-schema.md  
**Status:** Design Complete  
**Last Updated:** 2025-10-31

---

## 📊 New Tables Overview

We're adding **5 new tables** to extend the existing Traffic Priority System with OpenStreetMap enrichment capabilities:

1. `osm_enrichment_data` - Raw OSM query results (audit trail)
2. `site_location_intelligence` - Parsed and scored contextual data
3. `site_audience_profiles` - Derived audience classifications
4. `osm_job_queue` - Async enrichment job tracking
5. `api_integrations` - API key and configuration management

### **✅ Site ID References - OPTION A IMPLEMENTED**

**Current Database State:**
- `bus_stop_refs` - **26 locations** (active data source)
- `potential_sites` - Empty table (reserved for future use)

**Foreign Key Strategy (IMPLEMENTED):**
- ✅ **All new tables reference `bus_stop_refs(id)` directly**
- ✅ Site enrichment uses the 26 actual bus stop locations
- ✅ No migration needed - ready for immediate implementation
- 📈 **Future:** Can scale to full network when ready (2000+ sites)

---

## 🗄️ Table Definitions

### 1. osm_enrichment_data (Raw OSM Data Storage)

**Purpose:** Store raw OpenStreetMap Overpass API responses for audit trail and re-processing.

```sql
CREATE TABLE osm_enrichment_data (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign keys
  site_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- Query metadata
  query_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  query_radius_meters INT NOT NULL, -- 50, 100, 250, 500
  
  -- Raw OSM response (JSONB for queryability)
  osm_response JSONB NOT NULL,
  
  -- Extracted POI counts (denormalized for performance)
  poi_counts_50m JSONB,   -- {"hotels": 0, "restaurants": 2, "retail": 1, ...}
  poi_counts_100m JSONB,
  poi_counts_250m JSONB,
  poi_counts_500m JSONB,
  
  -- Immediate context (50-100m)
  road_name TEXT,
  road_type TEXT,         -- "primary", "secondary", "residential", etc.
  speed_limit INT,        -- km/h
  lanes INT,
  has_sidewalk BOOLEAN,
  has_lighting BOOLEAN,
  nearest_intersection_distance FLOAT, -- meters
  
  -- Geography
  distance_to_coast FLOAT,  -- meters (null if not coastal)
  nearest_landmark TEXT,
  locality TEXT,
  district TEXT,
  
  -- Data quality
  completeness_score FLOAT, -- 0.00-1.00 (% of expected data points found)
  data_source TEXT DEFAULT 'overpass',
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_osm_enrichment_site_id ON osm_enrichment_data(site_id);
CREATE INDEX idx_osm_enrichment_timestamp ON osm_enrichment_data(query_timestamp DESC);
CREATE INDEX idx_osm_enrichment_radius ON osm_enrichment_data(query_radius_meters);

-- GIN indexes for JSONB querying
CREATE INDEX idx_osm_poi_counts_50m ON osm_enrichment_data USING GIN(poi_counts_50m);
CREATE INDEX idx_osm_poi_counts_250m ON osm_enrichment_data USING GIN(poi_counts_250m);
CREATE INDEX idx_osm_poi_counts_500m ON osm_enrichment_data USING GIN(poi_counts_500m);
```

---

### 2. site_location_intelligence (Processed Intelligence Data)

**Purpose:** Store processed, scored, and classified location intelligence per site.

```sql
CREATE TABLE site_location_intelligence (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign keys
  site_id UUID NOT NULL UNIQUE REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  enrichment_data_id UUID REFERENCES osm_enrichment_data(id), -- Latest raw data source
  
  -- Derived Scores (0.00-100.00)
  walkability_score FLOAT,          -- Sidewalks, crossings, POI density
  commercial_intensity FLOAT,       -- Retail + restaurants + offices density
  tourism_score FLOAT,              -- Hotels + attractions + coastal proximity
  transit_connectivity FLOAT,       -- Routes + nearby stops
  visibility_score FLOAT,           -- Road class + intersection + speed limit
  
  -- Zone Classification
  zone_type TEXT,                   -- "residential", "commercial", "business", "tourist", "entertainment", "mixed"
  zone_subtype TEXT,                -- "coastal_tourism", "business_district", etc.
  catchment_area TEXT,              -- "high_density_commercial", "suburban_residential"
  planning_zone TEXT,               -- Malta planning designation
  
  -- Audience Classification (Primary/Secondary/Tertiary)
  audience_primary TEXT,            -- "tourist", "commuter", "local", "student", "business"
  audience_primary_confidence FLOAT, -- 0.00-1.00
  audience_secondary TEXT,
  audience_secondary_confidence FLOAT,
  audience_tertiary TEXT,
  audience_tertiary_confidence FLOAT,
  
  -- Demographics (derived from location context)
  demographic_age_range TEXT,       -- "18-24", "25-45", "45-65", "mixed"
  demographic_income_level TEXT,    -- "low", "medium", "high", "mixed"
  demographic_languages JSONB,      -- ["en", "it", "de"] with confidence scores
  
  -- Premium Tier (1-5, where 5 = highest value)
  premium_tier INT CHECK (premium_tier BETWEEN 1 AND 5),
  
  -- Campaign Suitability Tags (JSONB array)
  targeting_tags JSONB,             -- ["tourism", "hospitality", "luxury", "nightlife", ...]
  campaign_categories JSONB,        -- ["hotels", "restaurants", "entertainment", ...]
  brand_affinities JSONB,           -- Suggested brand types
  
  -- Engagement Potential
  daily_impressions_estimate INT,   -- Passenger + vehicle traffic
  dwell_time_seconds INT,           -- Average wait time
  engagement_potential TEXT,        -- "high", "medium", "low"
  
  -- Seasonal & Temporal Patterns (JSONB)
  seasonal_variance JSONB,          -- {"summer": 1.4, "winter": 0.8, ...}
  time_of_day_modifiers JSONB,      -- {"morning": 1.0, "evening": 1.5, ...}
  peak_hours JSONB,                 -- [18, 19, 20, 21, 22]
  peak_days JSONB,                  -- ["friday", "saturday"]
  
  -- Pricing Inputs (for programmatic trading)
  base_rate_multiplier FLOAT,       -- Relative to baseline (1.0)
  suggested_cpm DECIMAL(10, 2),     -- Cost per thousand impressions (EUR)
  
  -- Data quality & timestamps
  intelligence_version INT DEFAULT 1,
  calculated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,           -- Cache expiry (default 30 days)
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_location_intelligence_site_id ON site_location_intelligence(site_id);
CREATE INDEX idx_location_intelligence_zone_type ON site_location_intelligence(zone_type);
CREATE INDEX idx_location_intelligence_audience_primary ON site_location_intelligence(audience_primary);
CREATE INDEX idx_location_intelligence_premium_tier ON site_location_intelligence(premium_tier DESC);
CREATE INDEX idx_location_intelligence_expires_at ON site_location_intelligence(expires_at);

-- GIN indexes for JSONB arrays
CREATE INDEX idx_location_intelligence_targeting_tags ON site_location_intelligence USING GIN(targeting_tags);
CREATE INDEX idx_location_intelligence_campaign_categories ON site_location_intelligence USING GIN(campaign_categories);
```

---

### 3. site_audience_profiles (Detailed Audience Segments)

**Purpose:** Store granular audience segment data for advanced targeting and reporting.

```sql
CREATE TABLE site_audience_profiles (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign keys
  site_id UUID NOT NULL REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  intelligence_id UUID REFERENCES site_location_intelligence(id),
  
  -- Audience Segment
  segment_name TEXT NOT NULL,       -- "international_tourists", "local_commuters", etc.
  segment_type TEXT NOT NULL,       -- "behavioral", "demographic", "geographic"
  segment_percentage FLOAT,         -- 0.00-100.00 (% of total audience)
  
  -- Segment Characteristics (JSONB)
  characteristics JSONB,            -- {"age": "25-45", "income": "high", "interests": [...]}
  
  -- Behavioral Patterns
  behavioral_tags JSONB,            -- ["leisure", "shopping", "dining", "nightlife"]
  time_patterns JSONB,              -- When this segment is present
  seasonal_patterns JSONB,          -- Seasonal fluctuations
  
  -- Engagement Metrics
  attention_level TEXT,             -- "high", "medium", "low"
  receptivity_score FLOAT,          -- 0.00-1.00 (likelihood to engage with ads)
  
  -- Data source & confidence
  data_source TEXT,                 -- "osm_poi_analysis", "passenger_patterns", "manual"
  confidence_score FLOAT,           -- 0.00-1.00
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audience_profiles_site_id ON site_audience_profiles(site_id);
CREATE INDEX idx_audience_profiles_segment_type ON site_audience_profiles(segment_type);
CREATE INDEX idx_audience_profiles_confidence ON site_audience_profiles(confidence_score DESC);

-- GIN indexes
CREATE INDEX idx_audience_profiles_characteristics ON site_audience_profiles USING GIN(characteristics);
CREATE INDEX idx_audience_profiles_behavioral_tags ON site_audience_profiles USING GIN(behavioral_tags);
```

---

### 4. osm_job_queue (Async Enrichment Job Tracking)

**Purpose:** Track OSM enrichment jobs for async processing and monitoring.

```sql
CREATE TABLE osm_job_queue (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Foreign keys
  site_id UUID REFERENCES bus_stop_refs(id) ON DELETE SET NULL,
  
  -- Job metadata
  job_type TEXT NOT NULL,           -- "single_site", "batch_import", "refresh"
  job_status TEXT NOT NULL DEFAULT 'pending',
    -- "pending", "processing", "completed", "failed", "cancelled"
  priority INT DEFAULT 0,           -- Higher = more urgent
  
  -- Request configuration
  request_config JSONB,             -- {"radii": [50, 100, 250, 500], "poi_types": [...]}
  
  -- Progress tracking
  total_queries INT,                -- Total Overpass queries needed
  completed_queries INT DEFAULT 0,
  failed_queries INT DEFAULT 0,
  progress_percentage FLOAT GENERATED ALWAYS AS 
    (CASE WHEN total_queries > 0 
     THEN (completed_queries::FLOAT / total_queries * 100) 
     ELSE 0 END) STORED,
  
  -- Results & errors
  result_data JSONB,                -- Summary of enrichment results
  error_message TEXT,
  error_details JSONB,
  retry_count INT DEFAULT 0,
  max_retries INT DEFAULT 3,
  
  -- Timestamps
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  next_retry_at TIMESTAMPTZ,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_status CHECK (job_status IN 
    ('pending', 'processing', 'completed', 'failed', 'cancelled'))
);

-- Indexes
CREATE INDEX idx_osm_jobs_site_id ON osm_job_queue(site_id);
CREATE INDEX idx_osm_jobs_status ON osm_job_queue(job_status);
CREATE INDEX idx_osm_jobs_priority ON osm_job_queue(priority DESC, created_at);
CREATE INDEX idx_osm_jobs_next_retry ON osm_job_queue(next_retry_at) 
  WHERE job_status = 'failed' AND retry_count < max_retries;
```

---

### 5. api_integrations (API Management - Faces Admin Only)

**Purpose:** Store API keys, configurations, and usage tracking for external integrations.

```sql
CREATE TABLE api_integrations (
  -- Primary key
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Integration identity
  integration_name TEXT NOT NULL UNIQUE, -- "openstreetmap", "tomtom", "programmatic_dsp"
  integration_type TEXT NOT NULL,        -- "data_source", "programmatic_partner"
  status TEXT NOT NULL DEFAULT 'active', -- "active", "inactive", "testing"
  
  -- API credentials (encrypted)
  api_key TEXT,
  api_secret TEXT,
  additional_credentials JSONB,          -- OAuth tokens, etc.
  
  -- Configuration
  base_url TEXT,
  rate_limit_per_minute INT,
  rate_limit_per_day INT,
  custom_config JSONB,                   -- Provider-specific settings
  
  -- Usage tracking
  total_requests INT DEFAULT 0,
  total_requests_today INT DEFAULT 0,
  last_request_at TIMESTAMPTZ,
  requests_reset_at DATE DEFAULT CURRENT_DATE,
  
  -- Cost tracking (EUR)
  estimated_monthly_cost DECIMAL(10, 2),
  actual_monthly_cost DECIMAL(10, 2),
  cost_per_request DECIMAL(10, 4),
  
  -- Alerts & monitoring
  alert_threshold_percentage INT DEFAULT 80, -- Alert at 80% of rate limit
  alert_email TEXT,
  last_alert_sent_at TIMESTAMPTZ,
  
  -- Health check
  health_status TEXT,                    -- "healthy", "degraded", "down"
  last_health_check_at TIMESTAMPTZ,
  health_check_interval_minutes INT DEFAULT 30,
  
  -- Metadata
  created_by UUID REFERENCES auth.users(id),
  notes TEXT,
  
  -- Timestamps
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Constraints
  CONSTRAINT valid_status CHECK (status IN ('active', 'inactive', 'testing')),
  CONSTRAINT valid_health CHECK (health_status IN ('healthy', 'degraded', 'down', NULL))
);

-- Indexes
CREATE INDEX idx_api_integrations_name ON api_integrations(integration_name);
CREATE INDEX idx_api_integrations_status ON api_integrations(status);
CREATE INDEX idx_api_integrations_type ON api_integrations(integration_type);
CREATE INDEX idx_api_integrations_health ON api_integrations(health_status);

-- Row Level Security (Faces only)
ALTER TABLE api_integrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Faces users can view API integrations" ON api_integrations
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_tenant_roles utr
      JOIN tenants t ON t.id = utr.tenant_id
      WHERE utr.user_id = auth.uid()
        AND t.type = 'Faces'
        AND utr.role IN ('Owner', 'Admin')
    )
  );

CREATE POLICY "Faces admins can manage API integrations" ON api_integrations
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM user_tenant_roles utr
      JOIN tenants t ON t.id = utr.tenant_id
      WHERE utr.user_id = auth.uid()
        AND t.type = 'Faces'
        AND utr.role = 'Owner'
    )
  );
```

---

## 🔄 Database Views (For Performance)

### 1. site_intelligence_summary (Combined view)

```sql
CREATE OR REPLACE VIEW site_intelligence_summary AS
SELECT
  ps.id AS site_id,
  ps.tm_ref AS site_code,
  ps.street_name AS site_name,
  ps.lat AS latitude,
  ps.lng AS longitude,
  ps.locality,
  
  -- Traffic data (latest)
  std.average_daily_traffic,
  std.functional_road_class,
  std.road_class_name,
  std.street_name AS traffic_street_name,
  
  -- OSM enrichment
  sli.walkability_score,
  sli.commercial_intensity,
  sli.tourism_score,
  sli.transit_connectivity,
  sli.visibility_score,
  sli.zone_type,
  sli.audience_primary,
  sli.premium_tier,
  sli.targeting_tags,
  sli.daily_impressions_estimate,
  sli.suggested_cpm,
  
  -- Priority scores
  scps.overall_score AS council_score,
  scps.priority_tier AS council_tier,
  sfps.overall_score AS faces_score,
  sfps.priority_tier AS faces_tier,
  
  -- Data freshness
  sli.calculated_at AS intelligence_updated_at,
  std.imported_at AS traffic_updated_at

FROM bus_stop_refs ps
LEFT JOIN site_traffic_data std ON std.site_id = ps.id 
  AND std.is_current = true
LEFT JOIN site_location_intelligence sli ON sli.site_id = ps.id
LEFT JOIN site_council_priority_scores scps ON scps.site_id = ps.id
LEFT JOIN site_faces_priority_scores sfps ON sfps.site_id = ps.id;

-- Note: Using bus_stop_refs as the base table (26 locations)

-- Index the view for common queries
CREATE INDEX idx_site_intel_summary_site_id ON site_intelligence_summary(site_id);
```

---

### 2. programmatic_inventory (API export view)

```sql
CREATE OR REPLACE VIEW programmatic_inventory AS
SELECT
  ps.tm_ref AS asset_id,
  ps.street_name AS name,
  ps.lat,
  ps.lng,
  ps.locality,
  true AS available,
  'bus_shelter' AS format,
  
  -- Availability (simplified for now)
  COALESCE(std.average_daily_traffic, 0) * 365 AS daily_impressions,
  std.average_daily_traffic AS vehicle_traffic,
  180 AS dwell_time_seconds, -- Average bus wait time
  
  -- Location intelligence
  sli.zone_type,
  sli.tourism_score,
  sli.commercial_intensity,
  sli.premium_tier,
  sli.visibility_score,
  sli.audience_primary AS primary_demographic,
  sli.audience_primary_confidence,
  sli.targeting_tags AS categories,
  sli.campaign_categories AS brand_categories,
  
  -- Performance indicators
  sli.peak_hours,
  sli.peak_days,
  sli.seasonal_variance,
  
  -- Pricing
  sli.suggested_cpm AS base_cpm,
  sli.base_rate_multiplier AS tier_multiplier,
  sli.time_of_day_modifiers
  
FROM bus_stop_refs ps
LEFT JOIN site_traffic_data std ON std.site_id = ps.id AND std.is_current = true
LEFT JOIN site_location_intelligence sli ON sli.site_id = ps.id
WHERE sli.id IS NOT NULL; -- Only include enriched sites

-- Note: Using bus_stop_refs as the base table (26 locations) for programmatic inventory

-- Row Level Security (Faces only for programmatic data)
ALTER VIEW programmatic_inventory SET (security_invoker = true);
```

---

## 🔧 Database Functions

### 1. Auto-expire stale intelligence data

```sql
CREATE OR REPLACE FUNCTION expire_stale_intelligence()
RETURNS void AS $$
BEGIN
  UPDATE site_location_intelligence
  SET expires_at = NOW()
  WHERE expires_at IS NULL
    AND calculated_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;

-- Schedule via pg_cron or external scheduler
-- SELECT cron.schedule('expire-intelligence', '0 2 * * *', 'SELECT expire_stale_intelligence()');
```

---

### 2. Reset daily API request counters

```sql
CREATE OR REPLACE FUNCTION reset_daily_api_requests()
RETURNS void AS $$
BEGIN
  UPDATE api_integrations
  SET 
    total_requests_today = 0,
    requests_reset_at = CURRENT_DATE
  WHERE requests_reset_at < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql;

-- Schedule daily at midnight
```

---

### 3. Calculate site intelligence score

```sql
CREATE OR REPLACE FUNCTION calculate_intelligence_score(
  p_site_id UUID
) RETURNS site_location_intelligence AS $$
DECLARE
  v_intelligence site_location_intelligence;
BEGIN
  -- Fetch latest enrichment data
  -- Apply scoring algorithms
  -- Update site_location_intelligence table
  -- Return updated record
  
  -- Implementation in application layer (TypeScript service)
  -- This is a placeholder for future database-level scoring
  
  SELECT * INTO v_intelligence
  FROM site_location_intelligence
  WHERE site_id = p_site_id;
  
  RETURN v_intelligence;
END;
$$ LANGUAGE plpgsql;
```

---

## 📝 Migration Strategy

### Phase 1: Schema Creation (Week 1)

```sql
-- Run in Supabase SQL editor or via migration files
-- 1. Create tables in order (dependencies first)
-- 2. Create indexes
-- 3. Create views
-- 4. Create functions
-- 5. Enable RLS policies
```

### Phase 2: Seed Data (Week 2)

```sql
-- Insert default API integration for OpenStreetMap
INSERT INTO api_integrations (
  integration_name,
  integration_type,
  status,
  base_url,
  rate_limit_per_minute,
  rate_limit_per_day,
  custom_config
) VALUES (
  'openstreetmap',
  'data_source',
  'active',
  'https://overpass-api.de/api/interpreter',
  60,
  10000,
  '{"timeout": 180, "max_retries": 3}'::jsonb
);
```

### Phase 3: Backfill Enrichment (Week 3-4)

```sql
-- Create jobs for all existing sites
INSERT INTO osm_job_queue (site_id, job_type, priority, total_queries)
SELECT 
  id AS site_id,
  'batch_import' AS job_type,
  0 AS priority,
  4 AS total_queries -- 4 radii queries per site
FROM bus_stop_refs
WHERE NOT EXISTS (
  SELECT 1 FROM osm_enrichment_data oed
  WHERE oed.site_id = bus_stop_refs.id
);
```

---

## ✅ Schema Checklist

- [x] Table definitions complete
- [x] Foreign key relationships defined
- [x] Indexes optimized for query patterns
- [x] GIN indexes for JSONB columns
- [x] Views for common aggregations
- [x] RLS policies for Faces-only data
- [x] Helper functions defined
- [x] Migration strategy documented
- [ ] Execute migrations in Supabase (next step)

---

**Next Document:** [03-osm-enrichment-service.md](./03-osm-enrichment-service.md) - OpenStreetMap API integration service design
