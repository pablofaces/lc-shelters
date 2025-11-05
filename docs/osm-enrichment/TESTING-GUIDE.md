# 🧪 OSM Enrichment - Testing Guide

**Ready to test!** Let's enrich your first bus stop with real OSM data.

---

## 🚀 **Quick Test: Enrich One Site**

This will:
1. Fetch one bus stop from your database
2. Query OpenStreetMap Overpass API
3. Extract POI counts, road info, landmarks
4. Save results to database
5. Display detailed results

### **Run the test:**

```bash
npm run osm:test
```

### **Expected Output:**

```
🚀 OSM Enrichment Test

📍 Fetching bus stop from database...
✅ Found: Tower Road, Sliema
   Coordinates: 35.9042, 14.5189
   Reference: SLM-001

🔌 Testing Overpass API connection...
✅ Connected to Overpass API

🔍 Enriching location (500m radius)...
⏳ This may take 10-30 seconds...

✅ Enrichment complete in 15.3s

📊 ENRICHMENT RESULTS:

🏪 POI Counts (500m radius):
   amenity:restaurant: 12
   amenity:cafe: 8
   shop:convenience: 5
   amenity:bank: 4
   shop:clothes: 3
   ...

🛣️  Road Information:
   Name: Tower Road
   Type: primary
   Speed Limit: 50 km/h
   Lanes: 2
   Sidewalk: Yes
   Lighting: Yes

📍 Location Details:
   Locality: Sliema
   District: Northern Harbour
   Nearest Landmark: Tigne Point
   Distance to Coast: 250m
   Nearest Intersection: 45m

📈 Data Quality:
   Completeness Score: 85%
   Total POIs Found: 47

💾 Saving to database...
✅ Saved to osm_enrichment_data table

🎉 TEST COMPLETE!

Summary:
   Site: Tower Road, Sliema
   POIs Found: 47
   Completeness: 85%
   Duration: 15.3s
   Data saved: ✅

Next steps:
  1. Run "npm run osm:queue-all" to queue all 26 sites
  2. Run "npm run osm:process" to enrich them all
  3. Check results in osm_enrichment_data table
```

---

## 📊 **Verify Results in Database**

After running the test, check your Supabase database:

```sql
-- View the enrichment data
SELECT 
  site_id,
  query_timestamp,
  completeness_score,
  road_name,
  road_type,
  locality,
  jsonb_object_keys(poi_counts_500m) as poi_types
FROM osm_enrichment_data
ORDER BY query_timestamp DESC
LIMIT 1;

-- Count POIs by category
SELECT 
  key as poi_type,
  value::int as count
FROM osm_enrichment_data,
     jsonb_each_text(poi_counts_500m)
ORDER BY value::int DESC;
```

---

## 🔄 **Batch Processing: All 26 Sites**

Once the test works, enrich all sites:

### **Step 1: Queue all sites**
```bash
npm run osm:queue-all
```

Expected output:
```
🚀 Queueing all sites for enrichment...
✅ Queued 26 jobs
```

### **Step 2: Process the queue**
```bash
npm run osm:process
```

Expected output:
```
⚙️  Processing pending jobs...
Processing job abc-123 for site def-456
✅ Job abc-123 completed successfully
Processing job abc-124 for site def-457
✅ Job abc-124 completed successfully
...
✅ Processing complete
```

### **Step 3: Check statistics**
```bash
npm run osm:stats
```

Expected output:
```
📊 Job Statistics:
  Total: 26
  Pending: 0
  Processing: 0
  Completed: 26
  Failed: 0
  Cancelled: 0
```

---

## 🔁 **Continuous Processing**

For production, run continuous processing:

```bash
npm run osm:start
```

This will:
- Check for pending jobs every 5 seconds
- Process up to 5 jobs concurrently
- Automatically retry failed jobs
- Respect rate limits (60/min, 10k/day)
- Run until you press Ctrl+C

---

## 🧹 **Maintenance Commands**

### **Retry failed jobs:**
```bash
npm run osm:retry
```

### **Queue sites with stale data (>180 days):**
```bash
npm run osm:queue-stale
```

### **Cleanup old jobs (>30 days):**
```bash
npm run osm:cleanup
```

---

## 🐛 **Troubleshooting**

### **Error: "Failed to connect to Overpass API"**
- Check internet connection
- Overpass API might be temporarily down
- Try again in a few minutes

### **Error: "Rate limit exceeded"**
- Wait 1 minute before retrying
- The system automatically handles rate limiting
- Use `npm run osm:stats` to check rate limit status

### **Error: "Site not found"**
- Verify bus_stop_refs table has data
- Check: `SELECT COUNT(*) FROM bus_stop_refs;` should return 26

### **Slow performance**
- Normal: 10-30 seconds per site
- Overpass API can be slow during peak hours
- Use batch processing for multiple sites

---

## 📈 **Expected Performance**

**Single Site:**
- Query time: 10-30 seconds
- POIs found: 20-100 (depends on location)
- Completeness: 60-95%

**All 26 Sites:**
- Total time: 5-15 minutes (with rate limiting)
- Processing: 5 concurrent jobs
- Rate: ~2-5 sites per minute

---

## ✅ **Success Indicators**

After enrichment, you should see:

1. **Data in osm_enrichment_data table:**
   - 26 rows (one per site)
   - POI counts populated
   - Road information captured
   - Completeness scores 60-95%

2. **Job queue completed:**
   - All jobs status = 'completed'
   - No failed jobs
   - Progress = 100%

3. **Ready for Phase 2:**
   - Intelligence processing
   - Scoring algorithms
   - Classification

---

## 🎯 **What to Check**

After running `npm run osm:test`, verify:

- ✅ Script completes without errors
- ✅ POI counts are reasonable (10-100)
- ✅ Road information is captured
- ✅ Completeness score is 60%+
- ✅ Data saved to database
- ✅ Can query osm_enrichment_data table

If all checks pass, proceed to batch processing! 🚀

---

**Ready to test?** Run: `npm run osm:test`
