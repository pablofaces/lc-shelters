-- Migration: Fix OSM Data Duplication
-- Created: 2025-11-10
-- Purpose: Remove duplicate OSM enrichment records and prevent future duplicates

-- Step 1: Delete old duplicate records, keeping only the most recent per site
DELETE FROM osm_enrichment_data
WHERE id NOT IN (
  SELECT DISTINCT ON (site_id) id
  FROM osm_enrichment_data
  ORDER BY site_id, created_at DESC
);

-- Step 2: Add unique constraint to prevent future duplicates
ALTER TABLE osm_enrichment_data
ADD CONSTRAINT osm_enrichment_data_site_id_unique 
UNIQUE (site_id);

-- Step 3: Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_osm_enrichment_site_id_created 
ON osm_enrichment_data (site_id, created_at DESC);

-- Verification: Count remaining records
DO $$
DECLARE
  total_records INTEGER;
  duplicate_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO total_records FROM osm_enrichment_data;
  
  SELECT COUNT(*) INTO duplicate_count 
  FROM (
    SELECT site_id, COUNT(*) as cnt
    FROM osm_enrichment_data
    GROUP BY site_id
    HAVING COUNT(*) > 1
  ) duplicates;
  
  RAISE NOTICE 'Total OSM records after cleanup: %', total_records;
  RAISE NOTICE 'Sites with duplicates: %', duplicate_count;
  
  IF duplicate_count > 0 THEN
    RAISE WARNING 'Still have % sites with duplicate records!', duplicate_count;
  ELSE
    RAISE NOTICE 'Success! No duplicate records found.';
  END IF;
END $$;
