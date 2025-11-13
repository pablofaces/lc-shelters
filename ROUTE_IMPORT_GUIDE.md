# Bus Route Import Guide

## Problem
Malta Public Transport doesn't provide a public GTFS feed or API for route data. We need to populate the `bus_routes` column in the `bus_stop_refs` table.

## Solutions

### Option 1: Manual CSV Import (Recommended - Quick Start)
Create a CSV file with route mappings and import it.

**Format:**
```csv
tm_ref,routes
VLT 02,"1,2,3,13,14"
MST 04,"41,42,43"
```

**Import SQL:**
```sql
-- After uploading CSV to Supabase Storage
COPY bus_stop_routes_temp(tm_ref, routes_csv)
FROM '/path/to/routes.csv'
DELIMITER ','
CSV HEADER;

-- Update bus_stop_refs with route data
UPDATE bus_stop_refs b
SET bus_routes = string_to_array(t.routes_csv, ',')::jsonb
FROM bus_stop_routes_temp t
WHERE b.tm_ref = t.tm_ref;
```

### Option 2: Web Scraping (Automated but Fragile)
Use the `import-bus-routes` Edge Function I created to scrape Malta Public Transport website.

**Pros:**
- Automated
- Gets latest data

**Cons:**
- Fragile (breaks if website changes)
- Slow (rate limiting required)
- May violate terms of service

**Deploy:**
```bash
supabase functions deploy import-bus-routes
```

**Run:**
```bash
curl -X POST https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/import-bus-routes \
  -H "Authorization: Bearer [ANON_KEY]"
```

### Option 3: Tallinja App Reverse Engineering
The Tallinja mobile app must fetch route data from somewhere. We could:
1. Intercept app API calls
2. Find the internal API endpoint
3. Use that for import

**Tools:**
- Charles Proxy / mitmproxy
- Android/iOS app inspection

### Option 4: Contact Malta Public Transport
Request official GTFS feed or API access for your project.

**Contact:**
- Website: https://www.publictransport.com.mt/contact-us/
- Email: info@publictransport.com.mt

## Recommended Approach

**Short-term (Today):**
1. Use Option 2 (Web Scraping) to get initial data
2. Deploy and run the `import-bus-routes` function
3. Verify data quality

**Long-term (This Week):**
1. Contact Malta Public Transport for official data
2. If they provide GTFS, create proper import pipeline
3. Set up monthly refresh

## Data Structure

The `bus_routes` column stores route numbers as a JSONB array:

```json
["1", "2", "3", "13", "14"]
```

This allows easy querying:
```sql
-- Find all stops served by route 13
SELECT * FROM bus_stop_refs
WHERE bus_routes @> '["13"]'::jsonb;

-- Find all routes serving a specific stop
SELECT tm_ref, bus_routes
FROM bus_stop_refs
WHERE tm_ref = 'VLT 02';
```

## Next Steps

1. **Deploy the scraper function**
2. **Run it on a small sample** (10 routes)
3. **Verify data quality**
4. **Scale to all routes**
5. **Set up refresh schedule**

Would you like me to proceed with Option 2 (Web Scraping)?
