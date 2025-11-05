-- Seed bus_stop_refs with real Malta bus stop data
-- Generated from bus_stops.csv

-- Clear existing test data
DELETE FROM bus_stop_refs WHERE tm_ref LIKE 'VLT-%' OR tm_ref LIKE 'SLM-%' OR tm_ref LIKE 'MST-%' OR tm_ref LIKE 'BKR-%' OR tm_ref LIKE 'STJ-%';

-- Insert real bus stops
INSERT INTO bus_stop_refs (tm_ref, street_name, locality, lat, lng, active, tenant_id, notes)
SELECT
  data.tm_ref,
  data.street_name,
  l.name as locality,
  data.lat,
  data.lng,
  data.active,
  t.id as tenant_id,
  data.notes
FROM (VALUES

) AS data(tm_ref, street_name, locality_code, lat, lng, active, notes)
JOIN localities l ON l.code = data.locality_code
JOIN tenants t ON t.locality_id = l.id
ON CONFLICT (tm_ref) DO UPDATE SET
  street_name = EXCLUDED.street_name,
  locality = EXCLUDED.locality,
  lat = EXCLUDED.lat,
  lng = EXCLUDED.lng,
  active = EXCLUDED.active,
  tenant_id = EXCLUDED.tenant_id,
  notes = EXCLUDED.notes,
  updated_at = NOW();

-- Total bus stops inserted: 0