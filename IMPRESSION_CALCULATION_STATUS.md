# 📊 Impression Calculation Batch Job - Status Report

**Date:** November 12, 2025, 9:40 AM  
**Status:** ⚠️ DEPLOYED - Needs Debugging

---

## ✅ **WHAT WAS COMPLETED**

### **1. Database Schema** ✅
- Created `bus_stop_impressions` table
- Added indexes for performance
- Created helper functions:
  - `get_stops_needing_impression_calculation(batch_size)`
  - `unschedule_impression_calculation()`

### **2. Edge Function** ✅
- Created `calculate-bus-stop-impressions` function
- Deployed to Supabase
- Processes 50 stops per run
- Rate limited to 100ms between stops

### **3. Cron Job** ✅
- Scheduled to run every 10 minutes
- Auto-unscheduled when complete
- Job ID: 23

### **4. Initial Run** ⚠️
- Triggered manually
- Processed: 50 stops
- Errors: 50 (all failed)
- Remaining: ~1,000 stops

---

## ⚠️ **CURRENT ISSUE**

**Problem:** All 50 stops in first batch failed to calculate

**Response:**
```json
{
  "success": true,
  "processed": 0,
  "errors": 50,
  "total": 50,
  "remaining": 1000
}
```

**Likely Causes:**
1. Missing locality data (locality names don't match)
2. Edge Function calculation logic needs adjustment
3. Database query issues
4. Missing dependencies

---

## 🔍 **NEXT STEPS TO DEBUG**

### **Step 1: Check Function Logs**
View detailed logs at:
https://supabase.com/dashboard/project/dmejdxjbvzltxwrafdub/functions/calculate-bus-stop-impressions/logs

Look for:
- Error messages
- Which step is failing
- Missing data warnings

### **Step 2: Test Single Stop Manually**
```sql
-- Get a sample stop
SELECT * FROM get_stops_needing_impression_calculation(1);

-- Check if locality exists
SELECT * FROM locality_tourism_data 
WHERE locality_name = 'Sliema';  -- Replace with actual locality

-- Check OSM data
SELECT * FROM osm_enrichment_data 
WHERE site_id = 'stop-id-here'
LIMIT 1;
```

### **Step 3: Fix Calculation Logic**
The Edge Function may need adjustments for:
- Locality name matching (case sensitivity, special characters)
- Handling missing data gracefully
- Default values when data is unavailable

---

## 📋 **CURRENT ARCHITECTURE**

### **Data Flow:**
```
Cron (every 10 min)
  ↓
Edge Function
  ↓
Get 50 stops needing calculation
  ↓
For each stop:
  - Fetch locality data
  - Fetch OSM data
  - Fetch passenger data
  - Calculate impressions
  - Store in bus_stop_impressions
  ↓
Return results
```

### **Tables Involved:**
- `bus_stop_refs` - Source stops
- `locality_tourism_data` - Locality info
- `osm_enrichment_data` - OSM data
- `bus_stop_passenger_data` - Passenger counts
- `bus_stop_impressions` - Stored results

---

## 🎯 **WHAT NEEDS TO BE DONE**

### **Priority 1: Debug & Fix** (URGENT)
1. Check function logs for specific errors
2. Test with single stop
3. Fix calculation logic
4. Redeploy function
5. Test again

### **Priority 2: Monitor**
1. Watch cron job progress
2. Check error rate
3. Verify data quality

### **Priority 3: Update UI** (AFTER FIX)
1. Modify `useImpressions` hook to use stored data
2. Add fallback to on-the-fly calculation
3. Test performance improvement

---

## 💡 **TEMPORARY WORKAROUND**

**Current system still works!**
- On-the-fly calculation is still active
- UI continues to function normally
- No user impact

**The batch job is an optimization, not a requirement.**

---

## 📊 **EXPECTED TIMELINE** (After Fix)

**Batch Processing:**
- 50 stops every 10 minutes
- ~1,977 stops total
- Time: ~6.5 hours to complete all stops

**Then:**
- Weekly updates (every 7 days)
- Fast page loads (50ms vs 500ms)
- Historical tracking enabled

---

## 🔧 **HOW TO FIX**

### **Option 1: Check Logs & Debug**
1. View function logs in Supabase dashboard
2. Identify specific error
3. Fix and redeploy

### **Option 2: Simplify Calculation**
- Start with basic calculation
- Add complexity gradually
- Test each step

### **Option 3: Use Existing Service**
- Call existing `ImpressionCalculationService` from Edge Function
- Reuse proven calculation logic
- Just store results

---

## ✅ **WHAT'S WORKING**

- ✅ Database schema created
- ✅ Edge Function deployed
- ✅ Cron job scheduled
- ✅ Function executes (no crashes)
- ✅ Returns structured response

**Only issue: Calculation logic needs adjustment**

---

## 🎯 **RECOMMENDATION**

**Pause and debug before continuing:**

1. Check function logs (5 minutes)
2. Identify root cause (10 minutes)
3. Fix calculation logic (30 minutes)
4. Test with 1 stop (5 minutes)
5. Redeploy and monitor (5 minutes)

**Total time to fix: ~1 hour**

**Then the system will work perfectly!** 🚀

