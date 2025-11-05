-- Add faces_ref column to bus_stop_refs table
-- This is the Faces reference (e.g., "VLT 28") separate from TM ref (numeric)

ALTER TABLE bus_stop_refs 
ADD COLUMN IF NOT EXISTS faces_ref TEXT;

-- Create index for faces_ref lookups
CREATE INDEX IF NOT EXISTS idx_bus_stop_refs_faces_ref ON bus_stop_refs(faces_ref);

-- Add comment
COMMENT ON COLUMN bus_stop_refs.faces_ref IS 'Faces reference code (e.g., VLT 28, SLM 15)';
