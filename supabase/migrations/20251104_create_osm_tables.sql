-- Create OSM Enrichment Data Table
CREATE TABLE IF NOT EXISTS osm_enrichment_data (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  site_id UUID NOT NULL,
  query_timestamp TIMESTAMPTZ NOT NULL,
  query_radius_meters INTEGER NOT NULL,
  osm_response JSONB,
  poi_counts_50m JSONB,
  poi_counts_100m JSONB,
  poi_counts_250m JSONB,
  poi_counts_500m JSONB,
  road_name TEXT,
  road_type TEXT,
  speed_limit INTEGER,
  lanes INTEGER,
  has_sidewalk BOOLEAN,
  has_lighting BOOLEAN,
  buildings JSONB,
  amenities JSONB,
  natural_features JSONB,
  completeness_score DECIMAL(3,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Site Location Intelligence Table
CREATE TABLE IF NOT EXISTS site_location_intelligence (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  site_id UUID NOT NULL UNIQUE,
  enrichment_data_id UUID REFERENCES osm_enrichment_data(id) ON DELETE SET NULL,

  -- Intelligence Scores
  walkability_score DECIMAL(5,2),
  commercial_intensity DECIMAL(5,2),
  tourism_score DECIMAL(5,2),
  visibility_score DECIMAL(5,2),
  transit_connectivity DECIMAL(5,2),

  -- Classification
  zone_type TEXT,
  zone_subtype TEXT,
  catchment_area TEXT,
  planning_zone TEXT,

  -- Audience
  audience_primary TEXT,
  audience_primary_confidence DECIMAL(3,2),
  audience_secondary TEXT,
  audience_secondary_confidence DECIMAL(3,2),
  audience_tertiary TEXT,
  audience_tertiary_confidence DECIMAL(3,2),

  -- Demographics
  demographic_age_range TEXT,
  demographic_income_level TEXT,
  demographic_languages JSONB,

  -- Premium Tier
  premium_tier INTEGER CHECK (premium_tier >= 1 AND premium_tier <= 5),

  -- Targeting
  targeting_tags TEXT[],
  campaign_categories TEXT[],
  brand_affinities TEXT[],

  -- Engagement
  daily_impressions_estimate INTEGER,
  dwell_time_seconds INTEGER,
  engagement_potential TEXT,

  -- Temporal
  seasonal_variance JSONB,
  time_of_day_modifiers JSONB,
  peak_hours INTEGER[],
  peak_days TEXT[],

  -- Pricing
  base_rate_multiplier DECIMAL(4,2),
  suggested_cpm DECIMAL(6,2),

  -- Metadata
  intelligence_version INTEGER DEFAULT 1,
  calculated_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_osm_enrichment_data_site_id ON osm_enrichment_data(site_id);
CREATE INDEX IF NOT EXISTS idx_site_location_intelligence_site_id ON site_location_intelligence(site_id);
CREATE INDEX IF NOT EXISTS idx_site_location_intelligence_enrichment_data_id ON site_location_intelligence(enrichment_data_id);

-- Enable RLS
ALTER TABLE osm_enrichment_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_location_intelligence ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (allow authenticated users to read/write)
CREATE POLICY "Allow authenticated users to manage osm_enrichment_data"
ON osm_enrichment_data
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Allow authenticated users to manage site_location_intelligence"
ON site_location_intelligence
FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_osm_enrichment_data_updated_at
  BEFORE UPDATE ON osm_enrichment_data
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_site_location_intelligence_updated_at
  BEFORE UPDATE ON site_location_intelligence
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
