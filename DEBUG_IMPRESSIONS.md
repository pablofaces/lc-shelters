# 🔍 Debug Guide - Impression Display Issues

**Date:** November 10, 2025, 10:00 AM  
**Issue:** Impressions not showing on bus stop cards  

---

## ✅ **DEBUGGING ENABLED**

I've added comprehensive logging throughout the impression calculation flow. 

### **Check Browser Console**

Open your browser's developer console (F12) and look for these log messages:

---

## 📊 **LOG MESSAGES TO LOOK FOR**

### **1. Component Level (BusStopCard)**
```
[BusStopCard] Loaded impressions for <street_name> : <number>
[BusStopCard] Error loading impressions: <error>
```

### **2. Service Level (ImpressionCalculationService)**
```
[ImpressionService] Calculating impressions for stop: <stop_id>
[ImpressionService] Fetched stop: <street_name> <locality>
[ImpressionService] Returning stop with OSM: true/false
[ImpressionService] Mapping locality: <bus_stop_name> → <nso_name>
[ImpressionService] Successfully fetched locality data for: <locality>
[ImpressionService] Calculating with stop and locality data...
[ImpressionService] Result: <number> impressions
```

### **3. Error Messages**
```
[ImpressionService] Error fetching stop: <error>
[ImpressionService] Failed to fetch stop data
[ImpressionService] Error fetching locality data: <error>
[ImpressionService] Tried to fetch: <locality_name>
[ImpressionService] Failed to fetch locality data
```

---

## 🔍 **COMMON ISSUES & SOLUTIONS**

### **Issue 1: RLS Policy Blocking `nso_locality_data`**

**Symptom:**
```
[ImpressionService] Error fetching locality data: { code: "42501", message: "permission denied" }
```

**Solution:**
```sql
-- Enable anon access to nso_locality_data
CREATE POLICY "Allow anon read access to nso_locality_data"
ON nso_locality_data
FOR SELECT
TO anon
USING (true);
```

---

### **Issue 2: Locality Name Not Found**

**Symptom:**
```
[ImpressionService] Mapping locality: Sliema → Tas-Sliema
[ImpressionService] Error fetching locality data: null
[ImpressionService] Tried to fetch: Tas-Sliema
```

**Possible Causes:**
- NSO data not uploaded yet
- Locality name mapping incorrect
- Tourism data missing for this locality

**Solution:**
Check if locality exists:
```sql
SELECT locality FROM nso_locality_data WHERE locality LIKE '%Sliema%';
```

---

### **Issue 3: Column `annual_passengers` Doesn't Exist**

**Status:** ✅ **FIXED** - Removed from query, using mock data (13,000)

---

### **Issue 4: No Impressions Calculated**

**Symptom:**
```
[ImpressionService] Result: 0 impressions
```

**Possible Causes:**
- Locality has no population data
- Locality has no tourism data
- Calculation error

**Solution:**
Check locality data:
```sql
SELECT * FROM nso_locality_data WHERE locality = 'Birkirkara';
```

---

## 🎯 **QUICK TEST**

### **1. Open Browser Console (F12)**

### **2. Load `/app/bus-stops` Page**

### **3. Look for Log Messages**

You should see something like:
```
[ImpressionService] Calculating impressions for stop: abc-123-def
[ImpressionService] Fetched stop: Tower Road Sliema
[ImpressionService] Returning stop with OSM: false
[ImpressionService] Mapping locality: Sliema → Tas-Sliema
[ImpressionService] Successfully fetched locality data for: Tas-Sliema
[ImpressionService] Calculating with stop and locality data...
[ImpressionService] Result: 5812 impressions
[BusStopCard] Loaded impressions for Tower Road : 5812
```

---

## 🔧 **MOST LIKELY ISSUE**

Based on our previous testing, the most likely issue is:

### **RLS Policy Blocking Access**

The `nso_locality_data` table probably has RLS enabled but no policy for anon users.

**Quick Fix:**
```sql
-- Check current policies
SELECT * FROM pg_policies WHERE tablename = 'nso_locality_data';

-- Add anon read policy
CREATE POLICY "Allow anon read access"
ON nso_locality_data
FOR SELECT
TO anon
USING (true);
```

---

## 📝 **WHAT TO SEND ME**

Copy and paste from your browser console:

1. **All `[ImpressionService]` messages**
2. **All `[BusStopCard]` messages**  
3. **Any error messages**

This will tell me exactly where the issue is!

---

## 🚀 **TEMPORARY WORKAROUND**

If you want to see it working immediately while we debug:

### **Option 1: Use Service Role Key (NOT for production)**
In `.env`:
```
VITE_SUPABASE_SERVICE_ROLE_KEY=<your_service_role_key>
```

### **Option 2: Disable RLS Temporarily**
```sql
ALTER TABLE nso_locality_data DISABLE ROW LEVEL SECURITY;
```

⚠️ **Remember to re-enable RLS after testing!**

---

## ✅ **NEXT STEPS**

1. Open browser console
2. Load bus stops page
3. Copy console output
4. Send me the logs
5. I'll identify the exact issue

The comprehensive logging will show us exactly what's happening! 🔍
