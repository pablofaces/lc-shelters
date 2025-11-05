# 🚀 OSM Enrichment - Database Deployment Instructions

**Project:** dmejdxjbvzltxwrafdub  
**Date:** 2025-10-31  
**Estimated Time:** 15-20 minutes

---

## 📋 Prerequisites

- [ ] Access to Supabase Dashboard
- [ ] Project ID: `dmejdxjbvzltxwrafdub`
- [ ] Faces user account (for testing RLS policies)
- [ ] SQL files ready:
  - `DEPLOY-DATABASE.sql` ✅
  - `VALIDATE-DEPLOYMENT.sql` ✅

---

## 🎯 Step-by-Step Deployment

### **Step 1: Open Supabase SQL Editor** (2 min)

1. Go to https://supabase.com/dashboard
2. Select project: **dmejdxjbvzltxwrafdub**
3. Click **SQL Editor** in left sidebar
4. Click **New Query**

---

### **Step 2: Deploy Database Schema** (5 min)

1. Open file: `docs/osm-enrichment/DEPLOY-DATABASE.sql`
2. **Copy entire contents** (Ctrl+A, Ctrl+C)
3. **Paste into Supabase SQL Editor**
4. Click **Run** (or press Ctrl+Enter)

**What's happening:**
- Creating 5 tables (osm_enrichment_data, site_location_intelligence, site_audience_profiles, osm_job_queue, api_integrations)
- Creating 20+ indexes for performance
- Creating 2 views (site_intelligence_summary, programmatic_inventory)
- Enabling RLS policies (4 policies)
- Seeding 2 API integrations (OpenStreetMap, TomTom)

**Expected Result:**
```
Success. No rows returned
```

**If you see errors:**
- Check if tables already exist (run DROP TABLE commands first)
- Verify `bus_stop_refs` table exists
- Check for typos in table names

---

### **Step 3: Validate Deployment** (5 min)

1. Click **New Query** in SQL Editor
2. Open file: `docs/osm-enrichment/VALIDATE-DEPLOYMENT.sql`
3. **Copy and paste validation queries ONE BY ONE**
4. Run each query and verify results

**Expected Results:**

**Query 1: Check Tables**
```
5 rows returned
osm_enrichment_data (21 columns)
site_location_intelligence (36 columns)
site_audience_profiles (14 columns)
osm_job_queue (18 columns)
api_integrations (26 columns)
```

**Query 2: Check Views**
```
2 rows returned
site_intelligence_summary
programmatic_inventory
```

**Query 3: Check Indexes**
```
20+ rows returned (various indexes)
```

**Query 4: Check RLS Policies**
```
4 rows returned
- Faces users can view API integrations
- Faces admins can manage API integrations
- Everyone can view basic intelligence
- Faces can manage intelligence data
```

**Query 5: Verify Bus Stops**
```
26 rows (total_bus_stops)
```

**Query 6: Check Seed Data**
```
2 rows
- openstreetmap (active)
- tomtom (active)
```

**Query 7: Test Views**
```
26 rows (sites_in_summary)
0 rows (sites_with_intelligence) - Expected, no enrichment yet
```

**Query 8: Check Foreign Keys**
```
All FKs reference bus_stop_refs(id) ✅
```

**Query 9: Verify Empty Tables**
```
All 0 rows (fresh deployment) ✅
```

---

### **Step 4: Test Database Access** (3 min)

Run a quick test query to ensure everything works:

```sql
-- Test 1: Query view
SELECT * FROM site_intelligence_summary LIMIT 5;

-- Test 2: Check integrations
SELECT integration_name, status FROM api_integrations;

-- Test 3: Verify bus stops
SELECT site_code, street_name, locality FROM bus_stop_refs LIMIT 5;
```

**Expected:**
- ✅ View returns 5 bus stops (with NULL intelligence fields)
- ✅ 2 integrations (openstreetmap, tomtom)
- ✅ 5 bus stops with location data

---

## ✅ Deployment Checklist

After completing all steps, verify:

- [x] **5 tables created** (osm_enrichment_data, site_location_intelligence, site_audience_profiles, osm_job_queue, api_integrations)
- [x] **20+ indexes created** (performance optimization)
- [x] **2 views created** (site_intelligence_summary, programmatic_inventory)
- [x] **4 RLS policies active** (security)
- [x] **2 integrations seeded** (OpenStreetMap, TomTom)
- [x] **26 bus stops available** (from bus_stop_refs)
- [x] **Foreign keys correct** (all reference bus_stop_refs)
- [x] **Views queryable** (returns data)
- [x] **No errors** in SQL Editor

---

## 🎉 Success Criteria

**You're ready for Phase 1 if:**

✅ All validation queries return expected results  
✅ No SQL errors in deployment  
✅ Views return 26 bus stops  
✅ API integrations seeded  
✅ RLS policies active

---

## 🔧 Troubleshooting

### **Error: "relation bus_stop_refs does not exist"**
**Solution:** The `bus_stop_refs` table must exist first. This is your existing table with 26 bus stops.

### **Error: "table already exists"**
**Solution:** Tables were already created. Either:
1. Skip deployment (already done)
2. Drop tables first:
```sql
DROP TABLE IF EXISTS site_audience_profiles CASCADE;
DROP TABLE IF EXISTS site_location_intelligence CASCADE;
DROP TABLE IF EXISTS osm_enrichment_data CASCADE;
DROP TABLE IF EXISTS osm_job_queue CASCADE;
DROP TABLE IF EXISTS api_integrations CASCADE;
DROP VIEW IF EXISTS site_intelligence_summary CASCADE;
DROP VIEW IF EXISTS programmatic_inventory CASCADE;
```

### **Error: "permission denied for table"**
**Solution:** Ensure you're logged in as a Faces user with Owner/Admin role.

### **Views return 0 rows**
**Solution:** Check if `bus_stop_refs` has data:
```sql
SELECT COUNT(*) FROM bus_stop_refs;
```
Should return 26.

---

## 📊 What's Next?

After successful deployment, proceed to:

**Phase 1, Day 3-4: TypeScript Setup**
1. Regenerate Supabase types
2. Create entity interfaces
3. Create repositories

**Command to run:**
```bash
npx supabase gen types typescript --project-id dmejdxjbvzltxwrafdub --schema public > src/types/supabase.ts
```

---

## 📞 Need Help?

If deployment fails:
1. Check Supabase logs in Dashboard
2. Verify project ID is correct
3. Ensure `bus_stop_refs` table exists
4. Review error messages carefully

---

**Deployment Status:** ⏳ Pending  
**Last Updated:** 2025-10-31  
**Next Step:** Run DEPLOY-DATABASE.sql in Supabase SQL Editor
