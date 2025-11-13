# Execute Phase 1 Database Optimization
## Step-by-Step Instructions

**Date:** November 7, 2024  
**Estimated Time:** 10-15 minutes  
**Risk:** LOW (only adds indexes and views, doesn't modify data)

---

## 🎯 **OBJECTIVE**

Execute the database optimization SQL to:
- Add spatial indexes (5-10x faster location queries)
- Create materialized view (eliminate complex JOINs)
- Add covering indexes (faster list views)
- Set up auto-refresh triggers

---

## 📋 **PREREQUISITES**

1. ✅ Access to Supabase Dashboard
2. ✅ SQL Editor permissions
3. ✅ Database backup (optional, but recommended)

---

## 🚀 **EXECUTION STEPS**

### **Step 1: Open Supabase SQL Editor**

1. Go to https://supabase.com/dashboard
2. Select your project: `dmejdxjbvzltxwrafdub`
3. Click **SQL Editor** in left sidebar
4. Click **New query**

---

### **Step 2: Copy SQL File**

1. Open file: `database/phase1-optimization.sql`
2. Copy **ALL** contents (500 lines)
3. Paste into SQL Editor

---

### **Step 3: Execute SQL**

1. Click **Run** button (or press Ctrl+Enter)
2. Wait for execution (30-60 seconds)
3. Watch for success messages in output

---

### **Step 4: Verify Execution**

Run this verification query:

```sql
-- Check indexes were created
SELECT 
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE tablename IN ('bus_stops', 'stop_metrics')
ORDER BY tablename, indexname;
```

**Expected Output:**
- Should see 15+ indexes
- Including `idx_bus_stops_coordinates` (GIST)
- Including `idx_stop_metrics_id` (UNIQUE)

---

### **Step 5: Check Materialized View**

Run this query:

```sql
-- Check materialized view
SELECT 
  matviewname,
  hasindexes,
  ispopulated
FROM pg_matviews
WHERE matviewname = 'stop_metrics';
```

**Expected Output:**
```
matviewname  | hasindexes | ispopulated
-------------|------------|------------
stop_metrics | true       | true
```

---

### **Step 6: Test Performance**

Run this query to see the materialized view in action:

```sql
-- Get top 10 stops by viability
SELECT 
  id,
  street_name,
  locality,
  daily_pedestrians,
  final_cpm,
  viability_score,
  confidence_score
FROM stop_metrics
WHERE confidence_score >= 70
ORDER BY viability_score DESC
LIMIT 10;
```

**Expected:**
- Should return instantly (<100ms)
- Shows pre-calculated metrics
- No complex JOINs needed

---

### **Step 7: View Statistics**

Run this query:

```sql
-- View performance statistics
SELECT * FROM analyze_stop_metrics_performance();
```

**Expected Output:**
```
metric                  | value
------------------------|-------
Total Stops             | 2000
Stops with Traffic Data | 150
High Confidence Stops   | 100
Avg Daily Pedestrians   | 1500
Avg CPM                 | 9.50
```

---

## ✅ **SUCCESS CRITERIA**

You'll know it worked if:

1. ✅ No errors in SQL execution
2. ✅ 15+ indexes created
3. ✅ `stop_metrics` materialized view exists
4. ✅ `stop_metrics` is populated (ispopulated = true)
5. ✅ Queries return instantly
6. ✅ Statistics query shows data

---

## ⚠️ **TROUBLESHOOTING**

### **Error: "relation already exists"**

**Cause:** Indexes or view already exist  
**Solution:** This is OK! It means parts were already created. Continue.

---

### **Error: "permission denied"**

**Cause:** Insufficient database permissions  
**Solution:** 
1. Check you're logged in as project owner
2. Or run as admin user

---

### **Error: "column does not exist"**

**Cause:** Missing table or column  
**Solution:**
1. Check that all tables exist (bus_stops, traffic_impression_data, etc.)
2. Verify schema matches expected structure
3. May need to run migrations first

---

### **Materialized view is empty (ispopulated = false)**

**Cause:** No data in source tables  
**Solution:**
1. This is OK if you haven't enriched stops yet
2. View will populate when data is added
3. Can manually refresh: `SELECT refresh_stop_metrics();`

---

## 🔄 **MANUAL REFRESH**

If you need to manually refresh the materialized view:

```sql
-- Refresh materialized view
SELECT refresh_stop_metrics();
```

This will re-calculate all metrics from source tables.

---

## 📊 **PERFORMANCE TESTING**

### **Before Optimization (Baseline)**

Run this query to see old performance:

```sql
-- Complex JOIN query (old way)
EXPLAIN ANALYZE
SELECT 
  bs.id,
  bs.street_name,
  ti.pedestrian_footfall,
  cv.final_cpm,
  cv.overall_viability_score
FROM bus_stop_refs bs
LEFT JOIN traffic_impression_data ti ON ti.stop_id = bs.id
LEFT JOIN commercial_viability cv ON cv.stop_id = bs.id
WHERE bs.locality = 'Valletta'
ORDER BY cv.overall_viability_score DESC
LIMIT 10;
```

**Expected:** 50-200ms (slow)

---

### **After Optimization (New Way)**

Run this query to see new performance:

```sql
-- Materialized view query (new way)
EXPLAIN ANALYZE
SELECT 
  id,
  street_name,
  daily_pedestrians,
  final_cpm,
  viability_score
FROM stop_metrics
WHERE locality = 'Valletta'
ORDER BY viability_score DESC
LIMIT 10;
```

**Expected:** 5-20ms (10x faster!)

---

## 🎯 **NEXT STEPS AFTER EXECUTION**

Once database is optimized:

1. ✅ Update UI queries to use `stop_metrics`
2. ✅ Add confidence badges to UI
3. ✅ Add validation warnings
4. ✅ Test end-to-end

---

## 📝 **NOTES**

- **Safe to run multiple times** - Uses `IF NOT EXISTS` and `CREATE OR REPLACE`
- **No data loss** - Only adds indexes and views
- **Reversible** - Can drop indexes/views if needed
- **Auto-refresh** - Triggers keep view updated automatically

---

## 🆘 **NEED HELP?**

If you encounter issues:

1. Check Supabase logs in dashboard
2. Verify all source tables exist
3. Check permissions
4. Try running SQL in smaller chunks
5. Contact support if needed

---

**Status:** READY TO EXECUTE ✅  
**Risk Level:** LOW  
**Expected Duration:** 10-15 minutes  
**Expected Improvement:** 10x faster queries
