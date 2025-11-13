-- Add Photo-Based Measurement Columns to bus_stop_refs
-- These are extracted from photos using GPT-4 Vision

ALTER TABLE bus_stop_refs
ADD COLUMN IF NOT EXISTS photo_pavement_width_m DECIMAL(4,2),
ADD COLUMN IF NOT EXISTS photo_road_width_m DECIMAL(4,2),
ADD COLUMN IF NOT EXISTS photo_shelter_present BOOLEAN,
ADD COLUMN IF NOT EXISTS photo_shelter_width_m DECIMAL(4,2),
ADD COLUMN IF NOT EXISTS photo_shelter_depth_m DECIMAL(4,2),
ADD COLUMN IF NOT EXISTS photo_kerb_height_cm INTEGER,
ADD COLUMN IF NOT EXISTS photo_has_obstacles BOOLEAN,
ADD COLUMN IF NOT EXISTS photo_obstacles_description TEXT,
ADD COLUMN IF NOT EXISTS photo_surface_type TEXT,
ADD COLUMN IF NOT EXISTS photo_analysis_confidence INTEGER,
ADD COLUMN IF NOT EXISTS photo_analysis_date TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS photo_analysis_notes TEXT;

-- Add comments
COMMENT ON COLUMN bus_stop_refs.photo_pavement_width_m IS 'Pavement width in meters extracted from photo analysis';
COMMENT ON COLUMN bus_stop_refs.photo_road_width_m IS 'Road width in meters extracted from photo analysis';
COMMENT ON COLUMN bus_stop_refs.photo_shelter_present IS 'Whether a bus shelter is present (from photo)';
COMMENT ON COLUMN bus_stop_refs.photo_shelter_width_m IS 'Shelter width in meters (if present)';
COMMENT ON COLUMN bus_stop_refs.photo_shelter_depth_m IS 'Shelter depth in meters (if present)';
COMMENT ON COLUMN bus_stop_refs.photo_kerb_height_cm IS 'Kerb height in centimeters';
COMMENT ON COLUMN bus_stop_refs.photo_has_obstacles IS 'Whether there are obstacles on the pavement';
COMMENT ON COLUMN bus_stop_refs.photo_obstacles_description IS 'Description of obstacles if present';
COMMENT ON COLUMN bus_stop_refs.photo_surface_type IS 'Surface type: paved, tiles, concrete, asphalt';
COMMENT ON COLUMN bus_stop_refs.photo_analysis_confidence IS 'Overall confidence score 0-100';
COMMENT ON COLUMN bus_stop_refs.photo_analysis_date IS 'When the photo analysis was performed';
COMMENT ON COLUMN bus_stop_refs.photo_analysis_notes IS 'AI analysis notes and reasoning';

-- Create index for querying by confidence
CREATE INDEX IF NOT EXISTS idx_bus_stop_refs_photo_confidence 
ON bus_stop_refs(photo_analysis_confidence) 
WHERE photo_analysis_confidence IS NOT NULL;

-- Create index for querying stops with photo measurements
CREATE INDEX IF NOT EXISTS idx_bus_stop_refs_has_photo_measurements 
ON bus_stop_refs(photo_pavement_width_m) 
WHERE photo_pavement_width_m IS NOT NULL;
