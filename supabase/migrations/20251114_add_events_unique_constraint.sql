-- Add unique constraint on (source, source_id) to prevent duplicate events
-- This ensures database-level deduplication even if application logic fails

-- First, remove any existing duplicates (keep the oldest one)
DELETE FROM events e1
WHERE EXISTS (
  SELECT 1 FROM events e2
  WHERE e2.source = e1.source
    AND e2.source_id = e1.source_id
    AND e2.created_at < e1.created_at
);

-- Add the unique constraint
CREATE UNIQUE INDEX IF NOT EXISTS events_source_source_id_unique
  ON events (source, source_id);

-- Add comment
COMMENT ON INDEX events_source_source_id_unique IS 
  'Ensures no duplicate events from the same source with the same source_id';
