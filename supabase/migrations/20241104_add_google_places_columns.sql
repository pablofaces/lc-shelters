-- =====================================================
-- ADD GOOGLE PLACES COLUMNS TO BUS_STOP_REFS
-- =====================================================
-- Adds columns to store Google Places API enrichment data
-- including photos, ratings, and place IDs
-- =====================================================

-- Add Google Places columns
ALTER TABLE bus_stop_refs 
ADD COLUMN IF NOT EXISTS google_place_id TEXT,
ADD COLUMN IF NOT EXISTS google_photo_url TEXT,
ADD COLUMN IF NOT EXISTS google_photo_attribution TEXT,
ADD COLUMN IF NOT EXISTS google_rating DECIMAL(2,1),
ADD COLUMN IF NOT EXISTS google_reviews_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS google_maps_link TEXT,
ADD COLUMN IF NOT EXISTS google_last_updated TIMESTAMPTZ;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_bus_stop_refs_google_place_id ON bus_stop_refs(google_place_id);
CREATE INDEX IF NOT EXISTS idx_bus_stop_refs_google_last_updated ON bus_stop_refs(google_last_updated);

-- Add comments
COMMENT ON COLUMN bus_stop_refs.google_place_id IS 'Google Places API place ID';
COMMENT ON COLUMN bus_stop_refs.google_photo_url IS 'URL to latest Google Places photo';
COMMENT ON COLUMN bus_stop_refs.google_photo_attribution IS 'Photo attribution HTML from Google';
COMMENT ON COLUMN bus_stop_refs.google_rating IS 'Google Places rating (1-5)';
COMMENT ON COLUMN bus_stop_refs.google_reviews_count IS 'Number of Google reviews';
COMMENT ON COLUMN bus_stop_refs.google_maps_link IS 'Direct link to Google Maps';
COMMENT ON COLUMN bus_stop_refs.google_last_updated IS 'When Google Places data was last fetched';
