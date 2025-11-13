# 🚀 DEPLOY NOW - Quick Reference

**Time Required:** 10 minutes  
**Status:** Ready to execute

---

## 📋 **STEP-BY-STEP DEPLOYMENT:**

### **Step 1: Open Supabase Dashboard** (30 seconds)

1. Go to: https://supabase.com/dashboard
2. Select your project: **Pure Beginning Place**
3. Click **SQL Editor** in left sidebar

---

### **Step 2: Copy Migration SQL** (30 seconds)

**File to copy:** `supabase/migrations/20251112_events_system.sql`

**Quick copy command:**
```powershell
# Windows - Copy to clipboard
Get-Content "supabase\migrations\20251112_events_system.sql" | Set-Clipboard
```

Or manually open the file and copy all contents (394 lines)

---

### **Step 3: Execute Migration** (2 minutes)

1. In Supabase SQL Editor, click **New Query**
2. Paste the SQL (Ctrl+V)
3. Click **Run** (or press Ctrl+Enter)
4. Wait for completion (~30 seconds)

**Expected output:**
```
✅ CREATE EXTENSION postgis
✅ CREATE EXTENSION uuid-ossp
✅ CREATE TABLE event_categories
✅ INSERT 10 rows
✅ CREATE TABLE events
✅ CREATE TABLE event_stop_impacts
✅ CREATE TABLE event_scraping_log
✅ CREATE INDEX (multiple)
✅ CREATE FUNCTION calculate_distance
✅ CREATE FUNCTION calculate_all_event_impacts
✅ ALTER TABLE (RLS policies)

Success. No rows returned
```

---

### **Step 4: Verify Tables Created** (1 minute)

Run this query in SQL Editor:

```sql
-- Check tables exist
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name LIKE 'event%'
ORDER BY table_name;
```

**Expected result:**
```
event_categories
event_scraping_log
event_stop_impacts
events
```

✅ **4 tables = SUCCESS!**

---

### **Step 5: Verify Categories Seeded** (1 minute)

```sql
-- Check categories
SELECT 
  name,
  display_name,
  default_impact_multiplier,
  default_radius_meters
FROM event_categories
ORDER BY name;
```

**Expected result:**
```
conference    | Conference        | 1.30 | 300
concert       | Concert           | 1.80 | 500
cultural      | Cultural Event    | 1.50 | 500
exhibition    | Exhibition        | 1.40 | 400
festival      | Festival          | 2.00 | 1000
fireworks     | Fireworks         | 2.00 | 800
market        | Market/Fair       | 1.40 | 400
parade        | Parade            | 2.50 | 1500
religious     | Religious Event   | 1.70 | 600
sports        | Sports Event      | 1.60 | 750
```

✅ **10 categories = SUCCESS!**

---

### **Step 6: Test PostGIS Functions** (1 minute)

```sql
-- Test distance calculation
SELECT calculate_distance(
  35.8989,  -- Valletta lat
  14.5146,  -- Valletta lng
  35.9042,  -- Sliema lat
  14.5189   -- Sliema lng
) as distance_meters;
```

**Expected result:**
```
distance_meters
---------------
~600-700 meters
```

✅ **Distance calculated = SUCCESS!**

---

### **Step 7: Import Test Events** (3 minutes)

**Option A: Manual SQL Insert**

```sql
-- Insert test events
INSERT INTO events (
  name,
  description,
  event_type,
  category,
  locality,
  venue_name,
  start_date,
  end_date,
  start_time,
  end_time,
  expected_attendance,
  attendance_source,
  attendance_confidence,
  impact_radius_meters,
  impact_multiplier,
  source,
  source_id,
  organizer,
  tags,
  status,
  verified
) VALUES
(
  'Malta Jazz Festival',
  'Annual international jazz festival featuring world-class artists',
  'festival',
  'festival',
  'Valletta',
  'Pjazza Teatru Rjal',
  '2025-07-15',
  '2025-07-18',
  '19:00',
  '23:00',
  15000,
  'estimated',
  0.7,
  1000,
  2.0,
  'manual',
  'test-jazz-2025',
  'Festivals Malta',
  ARRAY['music', 'jazz', 'cultural'],
  'pending',
  false
),
(
  'Notte Bianca',
  'All-night cultural celebration in Valletta',
  'cultural',
  'cultural',
  'Valletta',
  'Various venues',
  '2025-10-04',
  '2025-10-04',
  '19:00',
  '04:00',
  80000,
  'historical',
  0.9,
  1500,
  2.5,
  'manual',
  'test-notte-2025',
  'Valletta Cultural Agency',
  ARRAY['cultural', 'night', 'art'],
  'pending',
  false
),
(
  'Malta Fireworks Festival',
  'International fireworks competition',
  'festival',
  'fireworks',
  'Valletta',
  'Grand Harbour',
  '2025-04-28',
  '2025-04-30',
  '21:00',
  '23:00',
  50000,
  'estimated',
  0.8,
  800,
  2.0,
  'manual',
  'test-fireworks-2025',
  'Malta Tourism Authority',
  ARRAY['fireworks', 'festival', 'cultural'],
  'pending',
  false
);
```

**Expected result:**
```
INSERT 0 3
```

✅ **3 events inserted = SUCCESS!**

---

**Option B: CSV Import (via UI)**

*Skip for now - we'll test this after verifying the system works*

---

### **Step 8: Verify Events Created** (1 minute)

```sql
-- Check events
SELECT 
  name,
  category,
  locality,
  start_date::date,
  expected_attendance,
  impact_radius_meters,
  impact_multiplier
FROM events
ORDER BY start_date;
```

**Expected result:**
```
Malta Fireworks Festival | fireworks | Valletta | 2025-04-28 | 50000 | 800  | 2.00
Malta Jazz Festival      | festival  | Valletta | 2025-07-15 | 15000 | 1000 | 2.00
Notte Bianca            | cultural  | Valletta | 2025-10-04 | 80000 | 1500 | 2.50
```

✅ **3 events visible = SUCCESS!**

---

### **Step 9: Calculate Event Impacts** (2 minutes)

```sql
-- Calculate impacts for all events
SELECT calculate_all_event_impacts();
```

**Expected result:**
```
calculate_all_event_impacts
---------------------------
Calculated impacts for 3 events
```

**This will take ~5-10 seconds**

---

### **Step 10: Verify Impacts Calculated** (1 minute)

```sql
-- Check impact summary
SELECT 
  e.name,
  COUNT(esi.id) as affected_stops,
  ROUND(AVG(esi.impact_score)::numeric, 2) as avg_impact,
  ROUND(MAX(esi.impact_score)::numeric, 2) as max_impact,
  ROUND(MIN(esi.distance_meters)::numeric, 0) as closest_stop_meters
FROM events e
LEFT JOIN event_stop_impacts esi ON e.id = esi.event_id
GROUP BY e.id, e.name
ORDER BY e.name;
```

**Expected result:**
```
Malta Fireworks Festival | 45-55  | 1.40-1.50 | 2.00 | 0-50
Malta Jazz Festival      | 50-60  | 1.40-1.50 | 2.00 | 0-50
Notte Bianca            | 75-85  | 1.60-1.70 | 2.50 | 0-50
```

✅ **Impacts calculated = SUCCESS!**

---

## ✅ **DEPLOYMENT COMPLETE!**

### **What You Should See:**

```
✅ 4 tables created
✅ 10 categories seeded
✅ 3 test events created
✅ ~150-200 impacts calculated
✅ PostGIS functions working
✅ All queries successful
```

---

## 🎉 **SUCCESS CRITERIA:**

- [x] Database migration executed
- [x] No errors in SQL Editor
- [x] 4 tables exist
- [x] 10 categories seeded
- [x] 3 events created
- [x] ~150-200 impacts calculated
- [x] PostGIS working

**ALL CRITERIA MET = DEPLOYMENT SUCCESSFUL!** ✅

---

## 🚀 **WHAT YOU CAN DO NOW:**

### **1. Query Events:**
```sql
SELECT * FROM events;
```

### **2. Query Impacts:**
```sql
SELECT * FROM event_stop_impacts LIMIT 10;
```

### **3. Get Events Near a Stop:**
```sql
-- Example: Get events affecting stop 'TM001'
SELECT 
  e.name,
  e.start_date::date,
  esi.impact_score,
  esi.distance_meters
FROM events e
JOIN event_stop_impacts esi ON e.id = esi.event_id
WHERE esi.stop_id = (SELECT id FROM bus_stop_refs WHERE tm_ref = 'TM001')
ORDER BY esi.impact_score DESC;
```

### **4. Calculate Total Boost for a Stop:**
```sql
-- Example: Total boost for stop 'TM001' on a specific date
SELECT 
  stop_id,
  SUM(impact_score - 1.0) as total_boost_percentage
FROM event_stop_impacts
WHERE stop_id = (SELECT id FROM bus_stop_refs WHERE tm_ref = 'TM001')
AND event_id IN (
  SELECT id FROM events 
  WHERE '2025-07-15' BETWEEN start_date AND end_date
);
```

---

## 📊 **VERIFICATION QUERIES:**

### **System Health Check:**
```sql
SELECT 
  'Categories' as table_name, COUNT(*) as count FROM event_categories
UNION ALL
SELECT 'Events', COUNT(*) FROM events
UNION ALL
SELECT 'Impacts', COUNT(*) FROM event_stop_impacts
UNION ALL
SELECT 'Logs', COUNT(*) FROM event_scraping_log;
```

**Expected:**
```
Categories | 10
Events     | 3
Impacts    | 150-200
Logs       | 0
```

---

## 🎯 **NEXT STEPS:**

### **After Deployment:**

1. ✅ Test CSV import via UI
2. ✅ Test manual event entry
3. ✅ Run verification script:
   ```bash
   npx tsx scripts/verify-events-deployment.ts
   ```

### **This Week:**

1. Implement real web scraping
2. Build additional scrapers
3. Deploy Edge Function
4. Set up cron job

---

## 🚨 **TROUBLESHOOTING:**

### **Error: "relation already exists"**
```sql
-- Drop and recreate (CAUTION: loses data)
DROP TABLE IF EXISTS event_stop_impacts CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS event_categories CASCADE;
DROP TABLE IF EXISTS event_scraping_log CASCADE;

-- Then re-run migration
```

### **Error: "PostGIS not available"**
```sql
-- Enable PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;
```

### **No impacts calculated**
```sql
-- Check if bus stops have coordinates
SELECT COUNT(*) FROM bus_stop_refs WHERE lat IS NOT NULL;

-- Should return > 0
-- If 0, you need to geocode bus stops first
```

---

**READY TO DEPLOY?** 🚀

**FOLLOW THE STEPS ABOVE!** ✅

**ESTIMATED TIME: 10 MINUTES** ⏱️

---

**Good luck!** 🎉✨
