# 🌙 Nightly Enrichment Cron Job - Setup Guide

**Created:** November 10, 2025  
**Purpose:** Automatically enrich bus stops with Google Places and OSM data every night

---

## 📋 **OVERVIEW**

### **What It Does:**
- Runs every night at **2:00 AM UTC**
- Processes **50 bus stops per night**
- Enriches with both **Google Places** and **OSM** data
- Prioritizes stops that are:
  - Never enriched (null `google_last_updated`)
  - Not updated in 30+ days (stale data)

### **Coverage Timeline:**
- **1,977 total stops** ÷ **50 per night** = **~40 nights** (6 weeks)
- After initial run: Maintains fresh data (re-enriches every 30 days)

---

## 🚀 **DEPLOYMENT STEPS**

### **Step 1: Deploy the Edge Function**

```bash
cd c:\pure-beginning-place
supabase functions deploy nightly-enrichment
```

**Expected Output:**
```
Deploying function nightly-enrichment...
Function nightly-enrichment deployed successfully!
URL: https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment
```

---

### **Step 2: Set Up Cron Trigger**

#### **Option A: Supabase Dashboard** (Recommended)

1. Go to **Supabase Dashboard** → **Database** → **Cron Jobs**
2. Click **"Create a new cron job"**
3. Fill in:
   - **Name:** `nightly-enrichment`
   - **Schedule:** `0 2 * * *` (Every day at 2:00 AM UTC)
   - **Command:**
     ```sql
     SELECT
       net.http_post(
         url:='https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment',
         headers:=jsonb_build_object(
           'Content-Type','application/json',
           'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
         ),
         body:='{}'::jsonb
       ) as request_id;
     ```
4. Click **"Create"**

#### **Option B: SQL Migration**

Create migration: `supabase/migrations/20251110_setup_nightly_enrichment_cron.sql`

```sql
-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create cron job for nightly enrichment
SELECT cron.schedule(
  'nightly-enrichment',           -- Job name
  '0 2 * * *',                    -- Schedule: 2:00 AM UTC daily
  $$
  SELECT
    net.http_post(
      url:='https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment',
      headers:=jsonb_build_object(
        'Content-Type','application/json',
        'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
      ),
      body:='{}'::jsonb
    ) as request_id;
  $$
);
```

Then apply:
```bash
supabase db push
```

---

### **Step 3: Verify Setup**

#### **Test the Function Manually:**

```bash
curl -X POST \
  https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Processed 50 stops",
  "results": {
    "total": 50,
    "googleSuccess": 48,
    "googleFailed": 2,
    "osmSuccess": 50,
    "osmFailed": 0,
    "errors": [...]
  }
}
```

#### **Check Cron Job Status:**

```sql
-- View all cron jobs
SELECT * FROM cron.job;

-- View cron job history
SELECT * FROM cron.job_run_details 
WHERE jobname = 'nightly-enrichment'
ORDER BY start_time DESC 
LIMIT 10;
```

---

## 📊 **MONITORING**

### **Check Enrichment Progress:**

```sql
-- Overall coverage
SELECT 
  COUNT(*) as total_stops,
  COUNT(google_place_id) as with_google_place_id,
  COUNT(google_nearby_pois) as with_poi_data,
  ROUND(100.0 * COUNT(google_place_id) / COUNT(*), 1) as google_coverage_pct,
  MAX(google_last_updated) as last_update
FROM bus_stop_refs;
```

### **Check Recent Enrichments:**

```sql
-- Stops enriched in last 24 hours
SELECT 
  tm_ref,
  street_name,
  locality,
  google_last_updated,
  (google_nearby_pois->>'total')::int as poi_count
FROM bus_stop_refs
WHERE google_last_updated > NOW() - INTERVAL '24 hours'
ORDER BY google_last_updated DESC;
```

### **Check Cron Logs:**

```sql
-- View last 10 cron runs
SELECT 
  jobid,
  runid,
  job_pid,
  database,
  username,
  command,
  status,
  return_message,
  start_time,
  end_time,
  end_time - start_time as duration
FROM cron.job_run_details
WHERE jobname = 'nightly-enrichment'
ORDER BY start_time DESC
LIMIT 10;
```

---

## ⚙️ **CONFIGURATION**

### **Adjust Batch Size:**

Edit `supabase/functions/nightly-enrichment/index.ts`:

```typescript
const BATCH_SIZE = 50 // Change to 100 for faster coverage
```

Then redeploy:
```bash
supabase functions deploy nightly-enrichment
```

### **Change Schedule:**

**Common Schedules:**
- `0 2 * * *` - Daily at 2:00 AM UTC
- `0 2 * * 0` - Weekly on Sunday at 2:00 AM UTC
- `0 2 1 * *` - Monthly on 1st at 2:00 AM UTC
- `0 */6 * * *` - Every 6 hours

Update in cron job:
```sql
SELECT cron.alter_job(
  job_id := (SELECT jobid FROM cron.job WHERE jobname = 'nightly-enrichment'),
  schedule := '0 */6 * * *'  -- New schedule
);
```

### **Re-enrich All Stops:**

To force re-enrichment of all stops (ignores 30-day check):

```sql
-- Clear all google_last_updated timestamps
UPDATE bus_stop_refs 
SET google_last_updated = NULL;
```

Then the cron will process all stops over the next ~40 nights.

---

## 🔧 **TROUBLESHOOTING**

### **Cron Job Not Running:**

```sql
-- Check if cron extension is enabled
SELECT * FROM pg_extension WHERE extname = 'pg_cron';

-- If not, enable it
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Check job status
SELECT * FROM cron.job WHERE jobname = 'nightly-enrichment';
```

### **Function Errors:**

```bash
# View function logs
supabase functions logs nightly-enrichment --tail
```

### **Google API Rate Limiting:**

If you hit rate limits, reduce batch size or add delays:

```typescript
// In index.ts, increase delay between stops
await new Promise(resolve => setTimeout(resolve, 500)) // 500ms instead of 100ms
```

### **Manual Trigger:**

```sql
-- Trigger cron job manually (for testing)
SELECT cron.schedule(
  'test-enrichment-now',
  '* * * * *',  -- Run every minute
  $$
  SELECT net.http_post(
    url:='https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/nightly-enrichment',
    headers:=jsonb_build_object(
      'Content-Type','application/json',
      'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key')
    ),
    body:='{}'::jsonb
  );
  $$
);

-- Then unschedule after testing
SELECT cron.unschedule('test-enrichment-now');
```

---

## 📈 **EXPECTED RESULTS**

### **Timeline:**

| Day | Stops Enriched | Total Coverage | Notes |
|-----|----------------|----------------|-------|
| 1 | 50 | 2.5% | First batch |
| 7 | 350 | 17.7% | Week 1 |
| 14 | 700 | 35.4% | Week 2 |
| 21 | 1,050 | 53.1% | Week 3 |
| 28 | 1,400 | 70.8% | Week 4 |
| 35 | 1,750 | 88.5% | Week 5 |
| 40 | 1,977 | 100% | Complete! |

### **After 40 Days:**
- ✅ All stops enriched
- ✅ Automatic 30-day refresh cycle
- ✅ Always fresh data
- ✅ ~50 stops updated per night (maintenance mode)

---

## 💰 **COST ESTIMATE**

### **Google Places API:**
- **Nearby Search:** $32 per 1,000 requests
- **50 stops/night** = 50 requests/night
- **Monthly:** ~1,500 requests = **~$48/month**
- **After initial enrichment:** ~1,500 requests/month (30-day refresh) = **~$48/month**

### **Supabase:**
- Edge Functions: Free tier (500K invocations/month)
- Database: Included in plan
- **Total:** $0 (within free tier)

**Total Monthly Cost:** ~$48 (Google API only)

---

## ✅ **DEPLOYMENT CHECKLIST**

- [ ] Edge Function deployed (`supabase functions deploy nightly-enrichment`)
- [ ] Cron job created (Dashboard or SQL migration)
- [ ] Manual test successful (curl command)
- [ ] Cron job verified (`SELECT * FROM cron.job`)
- [ ] Monitoring queries saved
- [ ] First night completed (check logs next morning)
- [ ] Coverage tracking set up

---

## 🎯 **NEXT STEPS**

1. **Deploy the function** (Step 1)
2. **Set up cron** (Step 2)
3. **Test manually** (Step 3)
4. **Monitor progress** daily for first week
5. **Adjust batch size** if needed
6. **Set up alerts** for failures (optional)

---

**Status:** Ready to deploy! 🚀  
**Estimated Time to Full Coverage:** 40 days  
**Maintenance:** Automatic (30-day refresh cycle)
