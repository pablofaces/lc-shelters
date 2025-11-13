# 🚀 Batch OSM Enrichment Guide

**Purpose:** Enrich all 2,007 bus stops with OpenStreetMap data to improve impression calculation accuracy from 57% → 75%

---

## ⚡ **QUICK START**

### **1. Set Up Environment Variable**

You need the Supabase **Service Role Key** (not the anon key).

**Option A: Add to `.env` file:**
```bash
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

**Option B: Set in terminal (Windows PowerShell):**
```powershell
$env:SUPABASE_SERVICE_ROLE_KEY="your_service_role_key_here"
```

**Option B: Set in terminal (Mac/Linux):**
```bash
export SUPABASE_SERVICE_ROLE_KEY="your_service_role_key_here"
```

---

### **2. Run the Script**

```bash
npx tsx batch_enrich_all_stops.ts
```

---

## 📊 **WHAT IT DOES**

### **Step 1: Analyze**
- Fetches all 2,007 bus stops with coordinates
- Checks which ones already have OSM enrichment (currently 9)
- Identifies stops needing enrichment (~1,998 stops)

### **Step 2: Queue**
- Creates jobs in `osm_job_queue` table
- Processes in batches of 50 to avoid overwhelming the system
- Skips stops already queued or enriched

### **Step 3: Report**
- Shows summary of queued vs failed
- Displays current queue status
- Provides next steps

---

## 🎯 **EXPECTED OUTPUT**

```
🚀 BATCH OSM ENRICHMENT SCRIPT
════════════════════════════════════════════════════════════
This will queue all bus stops for OSM enrichment
════════════════════════════════════════════════════════════

📊 Fetching bus stops that need enrichment...

✅ Found 2007 stops with coordinates
✅ Found 9 already enriched stops

🎯 1998 stops need enrichment

📦 Processing 1998 stops in batches of 50

📦 Batch 1/40 (50 stops)
────────────────────────────────────────────────────────────
   ✅ Queued: Agata (Sliema)
   ✅ Queued: Barrakka (Valletta)
   ...
   
   Batch Summary: 50 queued, 0 failed
   ⏳ Waiting 2 seconds before next batch...

...

════════════════════════════════════════════════════════════
✅ ENRICHMENT QUEUING COMPLETE
════════════════════════════════════════════════════════════

📊 Summary:
   ✅ Successfully queued: 1998
   ❌ Failed to queue: 0
   📝 Total processed: 1998

📋 Current Queue Status:
   pending: 1998

💡 Next Steps:
   1. The OSM enrichment service will process these jobs automatically
   2. Monitor progress in the osm_job_queue table
   3. Check osm_enrichment_data table for completed enrichments
   4. Impression calculations will automatically use the new data

✨ Done!
```

---

## 🔍 **MONITORING PROGRESS**

### **Check Queue Status:**
```sql
SELECT status, COUNT(*) 
FROM osm_job_queue 
GROUP BY status;
```

**Expected statuses:**
- `pending` - Waiting to be processed
- `processing` - Currently being enriched
- `completed` - Successfully enriched
- `failed` - Enrichment failed (will retry)

### **Check Enrichment Progress:**
```sql
SELECT COUNT(*) as enriched_stops 
FROM osm_enrichment_data;
```

### **Check Failed Jobs:**
```sql
SELECT site_id, error_message, attempts 
FROM osm_job_queue 
WHERE status = 'failed' 
ORDER BY updated_at DESC 
LIMIT 10;
```

---

## ⚙️ **HOW THE ENRICHMENT WORKS**

### **1. Job Queue System**
- Script adds jobs to `osm_job_queue` table
- OSM enrichment service (already running) picks up jobs
- Processes them one by one or in parallel

### **2. OSM Data Collection**
For each stop, it fetches:
- **Road info:** type, name, lanes, speed limit
- **Infrastructure:** sidewalks, lighting, crossings
- **POIs:** restaurants, shops, hotels, banks (within 250m)
- **Buildings:** residential, commercial counts

### **3. Data Storage**
- Results stored in `osm_enrichment_data` table
- Linked to bus stop via `site_id`
- Impression calculator automatically uses this data

---

## 🎯 **IMPACT ON IMPRESSIONS**

### **Before Enrichment (Current):**
```
Stop without OSM data:
  Total: 5,812 impressions/day
  Confidence: 57%
  Sources: 2 (passenger_data, locality_data)
```

### **After Enrichment:**
```
Stop with OSM data:
  Total: 18,132 impressions/day
  Confidence: 75%
  Sources: 3 (passenger_data, locality_data, osm)
  
  Improvement:
    +212% impressions (more accurate)
    +18% confidence
    Better road-specific calculations
```

---

## ⚠️ **IMPORTANT NOTES**

### **Rate Limits:**
- OpenStreetMap Overpass API has rate limits
- Script processes in batches with delays
- Enrichment service respects rate limits automatically
- Full enrichment may take several hours/days

### **Service Role Key:**
- **Required** for batch operations
- Has admin access to all tables
- **Keep it secret!** Never commit to git
- Only use in secure environments

### **Automatic Processing:**
- You don't need to do anything after running the script
- The OSM enrichment service handles everything
- Jobs are processed automatically in the background

---

## 🐛 **TROUBLESHOOTING**

### **Error: "SUPABASE_SERVICE_ROLE_KEY is required"**
**Solution:** Set the environment variable (see Step 1 above)

### **Error: "Failed to fetch stops"**
**Solution:** Check your Supabase connection and service key

### **Jobs stuck in "pending"**
**Solution:** 
1. Check if OSM enrichment service is running
2. Check for rate limit errors in logs
3. Manually trigger service if needed

### **High failure rate**
**Solution:**
1. Check `error_message` in failed jobs
2. Common issues: invalid coordinates, rate limits
3. Failed jobs will auto-retry

---

## 📈 **ESTIMATED TIMELINE**

**With rate limits:**
- **Queuing:** ~5 minutes (for all 1,998 stops)
- **Processing:** 2-48 hours (depends on rate limits)
- **Per stop:** ~1-5 seconds

**Progress check:**
```sql
-- Run this periodically to see progress
SELECT 
  COUNT(*) FILTER (WHERE status = 'completed') as done,
  COUNT(*) FILTER (WHERE status = 'pending') as waiting,
  COUNT(*) FILTER (WHERE status = 'processing') as in_progress,
  COUNT(*) FILTER (WHERE status = 'failed') as failed,
  COUNT(*) as total
FROM osm_job_queue;
```

---

## ✅ **VERIFICATION**

After enrichment completes, verify the improvement:

```sql
-- Check enrichment coverage
SELECT 
  COUNT(DISTINCT bsr.id) as total_stops,
  COUNT(DISTINCT oed.site_id) as enriched_stops,
  ROUND(COUNT(DISTINCT oed.site_id)::numeric / COUNT(DISTINCT bsr.id) * 100, 1) as coverage_pct
FROM bus_stop_refs bsr
LEFT JOIN osm_enrichment_data oed ON bsr.id = oed.site_id
WHERE bsr.lat IS NOT NULL;
```

**Expected result:**
- Before: 0.4% coverage (9 stops)
- After: 100% coverage (2,007 stops)

---

## 🎉 **NEXT STEPS AFTER ENRICHMENT**

Once enrichment is complete:

1. ✅ **Impressions automatically improve** (no action needed)
2. ✅ **Confidence scores increase** to 75%
3. ✅ **Better road-specific calculations**
4. 📊 **Consider TomTom traffic analysis** for top 100 stops (95% confidence)
5. 📈 **Build analytics dashboard** to showcase improvements

---

## 💡 **PRO TIPS**

1. **Run during off-peak hours** to minimize impact
2. **Monitor the first 100 jobs** to catch issues early
3. **Check failed jobs** and fix systematic issues
4. **Re-run script periodically** for new stops
5. **Set up alerts** for high failure rates

---

## 🚀 **READY TO GO!**

Run the script and watch your impression accuracy improve from 57% to 75%! 🎯

```bash
npx tsx batch_enrich_all_stops.ts
```
