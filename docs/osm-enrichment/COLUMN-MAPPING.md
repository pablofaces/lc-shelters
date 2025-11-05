# Column Mapping: potential_sites → bus_stop_refs

**Issue:** Original documentation referenced `potential_sites` table columns that don't exist in `bus_stop_refs`.

**Solution:** Updated all views to use correct `bus_stop_refs` column names.

---

## 📊 Column Mapping

| Original (potential_sites) | Actual (bus_stop_refs) | Notes |
|---------------------------|------------------------|-------|
| `site_code` | `tm_ref` | TomTom reference ID |
| `site_name` | `street_name` | Street name of bus stop |
| `latitude` | `lat` | Latitude coordinate |
| `longitude` | `lng` | Longitude coordinate |
| `annual_bus_passengers` | ❌ **REMOVED** | Not available in bus_stop_refs |
| ➕ N/A | `locality` | City/town name (added) |
| ➕ N/A | `tenant_id` | Council ownership (added) |
| ➕ N/A | `priority` | Site priority (added) |
| ➕ N/A | `active` | Active status (added) |

---

## 🔧 Changes Made

### **1. site_intelligence_summary View**

**Before:**
```sql
ps.site_code,
ps.site_name,
ps.latitude,
ps.longitude,
ps.annual_bus_passengers,
```

**After:**
```sql
ps.tm_ref AS site_code,
ps.street_name AS site_name,
ps.lat AS latitude,
ps.lng AS longitude,
ps.locality,  -- Added
-- annual_bus_passengers removed (not available)
```

---

### **2. programmatic_inventory View**

**Before:**
```sql
ps.site_code AS asset_id,
ps.site_name AS name,
ps.latitude AS lat,
ps.longitude AS lng,
COALESCE(ps.annual_bus_passengers, 0) + COALESCE(std.average_daily_traffic, 0) * 365 AS daily_impressions,
ps.annual_bus_passengers AS passenger_footfall,
```

**After:**
```sql
ps.tm_ref AS asset_id,
ps.street_name AS name,
ps.lat,
ps.lng,
ps.locality,  -- Added
COALESCE(std.average_daily_traffic, 0) * 365 AS daily_impressions,  -- Simplified
-- passenger_footfall removed (not available)
```

---

## 📁 Files Updated

✅ **DEPLOY-DATABASE.sql** - Fixed both views  
✅ **08-deployment-guide.md** - Fixed both views  
✅ **02-database-schema.md** - Fixed both views

---

## ✅ Verification

After deployment, test with:

```sql
-- Should work now (no errors)
SELECT * FROM site_intelligence_summary LIMIT 5;

-- Should return 26 rows
SELECT COUNT(*) FROM site_intelligence_summary;

-- Check column names
SELECT 
  site_code,
  site_name,
  latitude,
  longitude,
  locality
FROM site_intelligence_summary 
LIMIT 1;
```

---

## 📝 Impact on Daily Impressions

**Original calculation:**
```sql
COALESCE(ps.annual_bus_passengers, 0) + COALESCE(std.average_daily_traffic, 0) * 365
```

**New calculation:**
```sql
COALESCE(std.average_daily_traffic, 0) * 365
```

**Reason:** `annual_bus_passengers` doesn't exist in `bus_stop_refs`. Daily impressions now based solely on vehicle traffic data from TomTom.

**Future:** If passenger data becomes available, it can be added to a separate table and joined.

---

## 🎯 bus_stop_refs Schema (Actual)

```sql
id                UUID PRIMARY KEY
tm_ref            TEXT              -- Bus stop reference (e.g., "SLM-001")
tenant_id         UUID              -- Council that owns this stop
street_name       TEXT              -- Street name
locality          TEXT              -- City/town (e.g., "Sliema")
lat               NUMERIC           -- Latitude
lng               NUMERIC           -- Longitude
priority          INTEGER           -- Priority ranking
active            BOOLEAN           -- Is active
notes             TEXT              -- Additional notes
created_at        TIMESTAMPTZ
updated_at        TIMESTAMPTZ
test              INTEGER           -- Test field
```

---

**Status:** ✅ All views fixed and ready for deployment  
**Date:** 2025-10-31  
**Verified:** Column names match actual database schema
