# 📊 Monitoring Guide - Data Extraction Progress

**Date:** November 11, 2025  
**Quick Check:** Run these queries in Supabase SQL Editor

---

## 🚀 **QUICK STATUS CHECK**

### **All Processes Overview:**
```sql
-- Check all extraction processes at once
SELECT 
  'Routes' as process,
  COUNT(*) as total,
  COUNT(routes_last_updated) as completed,
  ROUND(100.0 * COUNT(routes_last_updated) / COUNT(*), 1) as pct
FROM bus_stop_refs
WHERE lat IS NOT NULL

UNION ALL

SELECT 
  'Images' as process,
  COUNT(*) as total,
  COUNT(width) as completed,
  ROUND(100.0 * COUNT(width) / COUNT(*), 1) as pct
FROM photos

UNION ALL

SELECT 
  'Infrastructure' as process,
  COUNT(*) as total,
  COUNT(infrastructure_updated_at) as completed,
  ROUND(100.0 * COUNT(infrastructure_updated_at) / COUNT(*), 1) as pct
FROM bus_stop_refs
WHERE lat IS NOT NULL;
```

**Current Status (as of 4:03 PM):**
- **Routes:** Check dashboard
- **Images:** Check dashboard  
- **Infrastructure:** 43/1,975 (2.2%) ✅ Running!

---

## 🏗️ **OSM INFRASTRUCTURE EXTRACTION**

### **1. Overall Progress:**
```sql
SELECT 
  COUNT(*) as total_stops,
  COUNT(infrastructure_updated_at) as stops_with_data,
  COUNT(*) - COUNT(infrastructure_updated_at) as remaining,
  ROUND(100.0 * COUNT(infrastructure_updated_at) / COUNT(*), 1) as percent_complete,
  CASE 
    WHEN COUNT(infrastructure_updated_at) = 0 THEN 'Not started'
    WHEN COUNT(infrastructure_updated_at) < COUNT(*) THEN 'In progress'
    ELSE 'Complete'
  END as status
FROM bus_stop_refs
WHERE lat IS NOT NULL AND lng IS NOT NULL;
```

**Expected Output:**
```
total_stops | stops_with_data | remaining | percent_complete | status
1975        | 43              | 1932      | 2.2              | In progress
```

---

### **2. Recent Extractions (Last 10):**
```sql
SELECT 
  tm_ref,
  street_name,
  pavement_surface,
  road_surface,
  bench_count,
  lighting_count,
  wheelchair_accessible,
  infrastructure_confidence,
  TO_CHAR(infrastructure_updated_at, 'HH24:MI:SS') as time_extracted
FROM bus_stop_refs
WHERE infrastructure_updated_at IS NOT NULL
ORDER BY infrastructure_updated_at DESC
LIMIT 10;
```

**What to Look For:**
- ✅ `infrastructure_confidence` should be 30-95
- ✅ Some stops will have surface data, some won't (depends on OSM)
- ✅ Timestamps should be recent (within last 5 minutes)

---

### **3. Data Quality Summary:**
```sql
SELECT 
  COUNT(*) as total_extracted,
  COUNT(pavement_surface) as has_pavement_surface,
  COUNT(road_surface) as has_road_surface,
  COUNT(kerb_type) as has_kerb_type,
  COUNT(wheelchair_accessible) as has_wheelchair_info,
  SUM(bench_count) as total_benches,
  SUM(lighting_count) as total_lights,
  SUM(bin_count) as total_bins,
  ROUND(AVG(infrastructure_confidence), 1) as avg_confidence
FROM bus_stop_refs
WHERE infrastructure_updated_at IS NOT NULL;
```

**Expected Output:**
```
total_extracted | has_pavement_surface | has_road_surface | avg_confidence
43              | 2                    | 38               | 75.3
```

---

### **4. Extraction Rate:**
```sql
-- Check how many stops processed in last 10 minutes
SELECT 
  COUNT(*) as stops_last_10min,
  ROUND(COUNT(*) / 10.0, 1) as stops_per_minute
FROM bus_stop_refs
WHERE infrastructure_updated_at > NOW() - INTERVAL '10 minutes';
```

**Expected:** ~10 stops per minute (50 every 5 minutes)

---

### **5. Cron Job Status:**
```sql
SELECT 
  jobname,
  schedule,
  active,
  CASE 
    WHEN active THEN '✅ Running'
    ELSE '❌ Stopped'
  END as status
FROM cron.job 
WHERE jobname = 'extract-osm-infrastructure';
```

**Expected Output:**
```
jobname                    | schedule      | active | status
extract-osm-infrastructure | */5 * * * *   | true   | ✅ Running
```

---

### **6. Time Estimate:**
```sql
-- Calculate estimated completion time
WITH progress AS (
  SELECT 
    COUNT(*) as total,
    COUNT(infrastructure_updated_at) as completed,
    COUNT(*) - COUNT(infrastructure_updated_at) as remaining
  FROM bus_stop_refs
  WHERE lat IS NOT NULL
)
SELECT 
  completed,
  remaining,
  ROUND(100.0 * completed / total, 1) as percent_complete,
  ROUND(remaining / 10.0, 0) as minutes_remaining,
  NOW() + (remaining / 10.0 || ' minutes')::INTERVAL as estimated_completion
FROM progress;
```

**Example Output:**
```
completed | remaining | percent_complete | minutes_remaining | estimated_completion
43        | 1932      | 2.2              | 193               | 2025-11-11 19:16:00
```

---

## 📸 **IMAGE DIMENSION EXTRACTION**

### **Progress Check:**
```sql
SELECT 
  COUNT(*) as total_photos,
  COUNT(width) as photos_with_dimensions,
  COUNT(*) - COUNT(width) as remaining,
  ROUND(100.0 * COUNT(width) / COUNT(*), 1) as percent_complete
FROM photos;
```

### **Recent Extractions:**
```sql
SELECT 
  id,
  width,
  height,
  ROUND(width::numeric / height, 2) as aspect_ratio,
  TO_CHAR(updated_at, 'HH24:MI:SS') as time_extracted
FROM photos
WHERE width IS NOT NULL
ORDER BY updated_at DESC
LIMIT 10;
```

---

## 🚌 **BUS ROUTE EXTRACTION**

### **Progress Check:**
```sql
SELECT 
  COUNT(*) as total_stops,
  COUNT(routes_last_updated) as stops_with_routes,
  COUNT(*) - COUNT(routes_last_updated) as remaining,
  ROUND(100.0 * COUNT(routes_last_updated) / COUNT(*), 1) as percent_complete
FROM bus_stop_refs
WHERE lat IS NOT NULL AND lng IS NOT NULL;
```

### **Recent Extractions:**
```sql
SELECT 
  tm_ref,
  street_name,
  bus_routes,
  TO_CHAR(routes_last_updated, 'HH24:MI:SS') as time_extracted
FROM bus_stop_refs
WHERE routes_last_updated IS NOT NULL
ORDER BY routes_last_updated DESC
LIMIT 10;
```

---

## 🎯 **TROUBLESHOOTING**

### **Problem: No Progress for 10+ Minutes**

**Check 1: Is cron active?**
```sql
SELECT jobname, active 
FROM cron.job 
WHERE jobname IN ('extract-osm-infrastructure', 'extract-image-dimensions', 'extract-routes-google');
```

**Check 2: Check function logs**
- Go to: https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions
- Click on function name
- View logs tab

**Check 3: Manual trigger**
```bash
curl -X POST https://dmejdxjbvzltxwrafdub.supabase.co/functions/v1/extract-osm-infrastructure \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZWpkeGpidnpsdHh3cmFmZHViIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjExNDAzMzMsImV4cCI6MjA3NjcxNjMzM30.Voa0u2ywgtEuCTasBmE6qpmNIWPCLrTtRQQE8LK_3gU" \
  -H "Content-Type: application/json" \
  -d '{}'
```

---

### **Problem: Low Data Quality**

**Check OSM data coverage:**
```sql
-- See which features are missing most often
SELECT 
  COUNT(*) as total,
  COUNT(pavement_surface) as has_pavement,
  COUNT(road_surface) as has_road,
  COUNT(kerb_type) as has_kerb,
  COUNT(wheelchair_accessible) as has_wheelchair,
  ROUND(100.0 * COUNT(pavement_surface) / COUNT(*), 1) as pavement_pct,
  ROUND(100.0 * COUNT(road_surface) / COUNT(*), 1) as road_pct
FROM bus_stop_refs
WHERE infrastructure_updated_at IS NOT NULL;
```

**This is normal!** OSM data varies by location. Some stops will have rich data, others minimal.

---

### **Problem: Process Completed Too Fast**

**Check if auto-stop triggered:**
```sql
-- Check if all stops have data
SELECT 
  COUNT(*) as total,
  COUNT(infrastructure_updated_at) as completed
FROM bus_stop_refs
WHERE lat IS NOT NULL;

-- If completed = total, check cron status
SELECT active FROM cron.job WHERE jobname = 'extract-osm-infrastructure';
```

If `active = false`, the process completed successfully!

---

## 📱 **DASHBOARD LINKS**

### **Supabase Dashboard:**
- **Functions:** https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions
- **SQL Editor:** https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/sql
- **Cron Jobs:** https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/database/cron-jobs

### **Function Logs:**
- **OSM Infrastructure:** https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions/extract-osm-infrastructure/logs
- **Image Dimensions:** https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions/extract-image-dimensions/logs
- **Route Extraction:** https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions/extract-routes-google/logs

---

## ⏰ **REFRESH SCHEDULE**

**Check progress every:**
- **5 minutes** - Quick status check
- **30 minutes** - Detailed quality check
- **1 hour** - Time estimate update

**Or just run the "All Processes Overview" query once per hour!**

---

## ✅ **COMPLETION CHECKLIST**

When a process completes:
- [ ] Progress shows 100%
- [ ] Cron job shows `active = false`
- [ ] Function logs show "All stops processed"
- [ ] UI displays data correctly
- [ ] No errors in logs

---

## 🎉 **CURRENT STATUS**

**As of 4:03 PM, Nov 11, 2025:**

✅ **OSM Infrastructure:** 2.2% complete (43/1,975)
- Running smoothly
- Good data quality (avg confidence: 75%)
- ETA: ~3 hours

✅ **All Cron Jobs:** Active
✅ **UI Components:** Ready
✅ **No Errors:** Clean logs

**Just wait and check progress periodically!** 🚀

