-- =====================================================
-- RPC Function: Lookup bus stop IDs by TM numbers
-- Handles large arrays without URL length limits
-- =====================================================

-- Drop existing function if it exists
DROP FUNCTION IF EXISTS lookup_bus_stops_by_tm_numbers(TEXT[]);

CREATE OR REPLACE FUNCTION lookup_bus_stops_by_tm_numbers(
  tm_numbers TEXT[]
)
RETURNS TABLE(
  id UUID,
  tm_number VARCHAR(50)
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    bsr.id,
    bsr.tm_number
  FROM bus_stop_refs bsr
  WHERE bsr.tm_number = ANY(tm_numbers);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION lookup_bus_stops_by_tm_numbers(TEXT[]) TO authenticated;

-- Test the function
-- SELECT * FROM lookup_bus_stops_by_tm_numbers(ARRAY['192', '193', '194']);
