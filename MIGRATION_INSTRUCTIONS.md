# 🔧 Database Migration Instructions

## ⚠️ The Error You're Seeing

```
Could not find the table 'public.traffic_estimates_history' in the schema cache
```

**Cause:** The new tables haven't been created in your database yet.

---

## ✅ SOLUTION: Run Manual Migration

Since the Supabase CLI migration system is out of sync, we'll run the SQL directly in the Supabase dashboard.

### **Step 1: Open Supabase SQL Editor**

1. Go to: https://supabase.com/dashboard
2. Select your project: **dmejdxjbvzltxwrafdub**
3. Click **"SQL Editor"** in the left sidebar
4. Click **"New query"** button

### **Step 2: Copy the Migration SQL**

1. Open the file: `c:\pure-beginning-place\MANUAL_MIGRATION.sql`
2. Select ALL the content (Ctrl+A)
3. Copy it (Ctrl+C)

### **Step 3: Paste and Run**

1. Paste the SQL into the Supabase SQL Editor (Ctrl+V)
2. Click the **"Run"** button (or press Ctrl+Enter)
3. Wait for it to complete (~5-10 seconds)
4. You should see: **"Migration completed successfully!"**

---

## 📊 What This Creates

### **New Tables (4)**

1. **`tourism_seasonal_data`**
   - 12 rows of 2024 Malta NSO data
   - Monthly tourist arrivals and traffic multipliers

2. **`malta_locality_config`**
   - 11 rows for Malta localities
   - Traffic multipliers, peak hour %, pedestrian ratios

3. **`poi_traffic_config`**
   - 15 rows for POI types
   - Daily vehicle/pedestrian generation rates

4. **`traffic_estimates_history`**
   - Empty table for storing historical estimates
   - Will be populated when you save estimates

### **Extended Columns**

Adds 7 new columns to `traffic_impression_data`:
- `estimation_method`
- `tier1_speed_contribution`
- `tier2_tourism_contribution`
- `tier3_poi_contribution`
- `tier4_locality_contribution`
- `poi_breakdown`
- `validation_results`
- `data_quality_score`

### **Helper Functions (2)**

1. `get_current_tourism_factor()` - Returns current month's multiplier
2. `get_locality_config(locality_name)` - Returns locality configuration

---

## ✅ Verify Migration Worked

After running the migration, verify it worked:

### **Check Tables Exist**

Run this in SQL Editor:
```sql
SELECT COUNT(*) FROM tourism_seasonal_data;
-- Should return: 12

SELECT COUNT(*) FROM malta_locality_config;
-- Should return: 11

SELECT COUNT(*) FROM poi_traffic_config;
-- Should return: 15

SELECT COUNT(*) FROM traffic_estimates_history;
-- Should return: 0 (empty, will be populated later)
```

### **Check Data Seeded**

```sql
-- Check tourism data
SELECT month, tourist_arrivals, traffic_multiplier 
FROM tourism_seasonal_data 
WHERE year = 2024 
ORDER BY month;

-- Check localities
SELECT locality_name, traffic_multiplier, pedestrian_ratio 
FROM malta_locality_config 
ORDER BY traffic_multiplier DESC;

-- Check POI configs
SELECT poi_type, daily_vehicles, daily_pedestrians, category 
FROM poi_traffic_config 
ORDER BY daily_vehicles DESC;
```

---

## 🚀 After Migration

Once the migration is complete:

1. **Refresh your browser** (F5)
2. **Navigate to any Bus Stop Detail page**
3. **Click "Enrich Location"** button (top right)
4. **Wait for enrichment** to complete
5. **Scroll to "Traffic Analysis" card**
6. **Click "Estimate Traffic"** button
7. **View results!**

The error should be gone and everything should work!

---

## 🔍 Troubleshooting

### Issue: SQL Editor shows error

**Check:**
- Did you copy the ENTIRE file?
- Did you paste it all into the SQL Editor?
- Are you connected to the right project?

**Solution:**
- Copy the SQL again
- Make sure you're in the correct Supabase project
- Try running it in smaller chunks if needed

### Issue: "Permission denied"

**Cause:** Not logged in as admin

**Solution:**
- Make sure you're logged into Supabase dashboard
- You should be the project owner
- Try logging out and back in

### Issue: "Table already exists"

**This is fine!** The SQL uses `CREATE TABLE IF NOT EXISTS` and `ON CONFLICT DO NOTHING`, so it's safe to run multiple times.

Just check if data is there:
```sql
SELECT COUNT(*) FROM tourism_seasonal_data;
```

---

## 📝 Alternative: Use Supabase Studio

If SQL Editor doesn't work, you can also:

1. Go to **Table Editor** in Supabase dashboard
2. Click **"New table"**
3. Create each table manually using the schema from `MANUAL_MIGRATION.sql`

But running the SQL is much faster!

---

## ✅ Success Checklist

After migration, you should have:

- [x] 4 new tables created
- [x] 12 rows in `tourism_seasonal_data`
- [x] 11 rows in `malta_locality_config`
- [x] 15 rows in `poi_traffic_config`
- [x] 7 new columns in `traffic_impression_data`
- [x] 2 helper functions created
- [x] RLS policies enabled
- [x] No errors when refreshing app

**Then you're ready to use the traffic estimation feature!** 🎉

---

## 🆘 Still Having Issues?

If you're still seeing errors after running the migration:

1. **Check browser console** (F12 → Console tab)
2. **Check Supabase logs** (Dashboard → Logs)
3. **Verify tables exist** (Dashboard → Table Editor)
4. **Try hard refresh** (Ctrl+Shift+R)
5. **Clear browser cache**

The migration SQL is idempotent (safe to run multiple times), so you can try running it again if needed.
