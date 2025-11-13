# 🐛 DATA QUALITY BUGS - FOUND & FIXING

**Stop Tested:** Agata, Sliema  
**Your Observations:** ✅ ALL CORRECT!  
**Status:** Bugs identified, fixes needed

---

## 🐛 **BUG #1: OSM Enrichment Shows 0%**

### **Your Observation:**
> "You said OSM extraction is complete but OSM enrichment is 0%"

### **Root Cause:**
The `useDataQuality` hook is checking if `osmData` exists, but the query returns the data correctly. The issue is in the logic:

```typescript
// Current (WRONG):
osm: osmData ? 100 : 0

// Problem: osmData exists but hook returns 0%
```

### **Actual Data:**
```sql
osm_enrichment_id: "1c2d1838-421c-465f-b9cb-3f016f5d1753"
osm_created_at: "2025-11-04 18:01:37.429786+00"
Status: ✅ OSM data EXISTS (multiple records even!)
```

### **Fix Needed:**
The hook logic is correct, but there might be an issue with how we're checking the data. Need to verify the query is returning data properly.

---

## 🐛 **BUG #2: Passenger Data Shows 0%**

### **Your Observation:**
> "Passenger Data is 0% - we do have official TM passenger data for all stops in tables and it seems also visible in the bus stop card"

### **Root Cause:**
**CRITICAL BUG!** The hook is checking `busStop.annual_passengers` but:

1. **Data is in a SEPARATE table:** `bus_stop_passenger_data`
2. **Column `annual_passengers` is NULL** in `bus_stop_refs`
3. **Actual passenger data EXISTS:**
   ```
   2022-10: 1,010 passengers
   2022-11: 936 passengers
   2022-12: 724 passengers
   2023-01: 812 passengers
   2023-02: 809 passengers
   ```

### **Fix Needed:**
```typescript
// Current (WRONG):
const hasPassengerData = busStop.annual_passengers ? true : false

// Should be:
const { data: passengerData } = await supabase
  .from('bus_stop_passenger_data')
  .select('*')
  .eq('bus_stop_id', stopId)
  .limit(1)

const hasPassengerData = passengerData && passengerData.length > 0
```

---

## 🐛 **BUG #3: Coordinates Quality Shows 50%**

### **Your Observation:**
> "Coordinates Quality is 50% why?"

### **Root Cause:**
The logic is:
```typescript
coordinates: coordinate_source === 'google_places' ? 100 : 50
```

**Actual Data:**
```sql
coordinate_source: "database"
google_place_id: "ChIJLWWMgzlFDhMRaBNCyXGItZY"
google_last_updated: "2025-11-10 08:56:12.529+00"
```

**The Problem:**
- Google Places data EXISTS (enriched on Nov 10)
- But `coordinate_source` is still "database"
- This means the coordinate tracking didn't update the source

**Why:**
Looking at the data:
```sql
original_lat: null
original_lng: null
coordinate_discrepancy: null
```

This stop was enriched BEFORE we added coordinate tracking! The backfill script marked it as high accuracy but didn't update the source.

### **Fix Needed:**
Update the backfill script to also set `coordinate_source = 'google_places'` for stops that have `google_place_id`.

---

## ✅ **BUG #4: Google Places Shows 100%** 

### **Your Observation:**
> "Google places data is 100% - please confirm this stat"

### **Verification:**
```sql
google_place_id: "ChIJLWWMgzlFDhMRaBNCyXGItZY" ✅
google_last_updated: "2025-11-10 08:56:12.529+00" ✅
Status: CORRECT - Google Places data exists
```

**This one is CORRECT!** ✅

---

## 📊 **SUMMARY OF BUGS:**

| Issue | Your Observation | Status | Severity |
|-------|-----------------|--------|----------|
| OSM shows 0% | ✅ Correct | 🐛 Bug | Medium |
| Passenger shows 0% | ✅ Correct | 🐛 **CRITICAL** | HIGH |
| Coordinates 50% | ✅ Correct | 🐛 Bug | Medium |
| Google 100% | ✅ Correct | ✅ Working | N/A |

**Your observations: 4/4 correct!** 🎯

---

## 🔧 **FIXES NEEDED:**

### **Fix #1: Update useDataQuality Hook**

**File:** `src/hooks/useDataQuality.ts`

**Change passenger data check:**
```typescript
// Add passenger data query
const { data: passengerData } = await supabase
  .from('bus_stop_passenger_data')
  .select('passenger_count')
  .eq('bus_stop_id', stopId)
  .limit(1);

// Update data sources
{
  name: 'Passenger Data',
  status: (passengerData && passengerData.length > 0) ? 'available' : 'missing',
  coverage: (passengerData && passengerData.length > 0) ? 100 : 0,
  lastUpdated: busStop.updated_at
}

// Update vision progress
passengers: (passengerData && passengerData.length > 0) ? 100 : 0
```

---

### **Fix #2: Update Coordinate Source for Enriched Stops**

**Create migration:**
```sql
-- Update coordinate_source for stops that have Google Places data
UPDATE bus_stop_refs
SET coordinate_source = 'google_places'
WHERE google_place_id IS NOT NULL
  AND (coordinate_source IS NULL OR coordinate_source = 'database');
```

---

### **Fix #3: Verify OSM Data Query**

**Check if the query is actually returning data:**
```typescript
// In useDataQuality hook
console.log('OSM Data:', osmData); // Debug log
console.log('Has OSM:', !!osmData); // Should be true
```

---

## 🎯 **EXPECTED RESULTS AFTER FIXES:**

### **Agata Stop Should Show:**
```
Vision Analysis Implementation: 92%

Component Breakdown:
✓ OSM Data: 100% (has osm_enrichment_data)
✓ Google Places: 100% (has google_place_id)
✓ Locality Data: 100% (has locality)
✓ Passenger Data: 100% (has bus_stop_passenger_data)
✓ Coordinates: 100% (google_places source)
✓ POI Data: 100% (has both OSM and Google)

Data Sources:
✓ Passenger Data      100%  (from bus_stop_passenger_data)
✓ OSM Enrichment      100%  Nov 4
✓ Google Places       100%  Nov 10
✓ Locality Data       100%  -
```

---

## 🚀 **ACTION PLAN:**

### **Priority 1: Fix Passenger Data** (CRITICAL)
- Update `useDataQuality` hook
- Query `bus_stop_passenger_data` table
- Test with Agata stop

### **Priority 2: Fix Coordinate Source**
- Run SQL migration
- Update all enriched stops
- Verify coordinate quality shows 100%

### **Priority 3: Debug OSM Display**
- Add console logs
- Verify query returns data
- Check rendering logic

**Time:** 30 minutes to fix all

---

## ✅ **TESTING CHECKLIST:**

After fixes, verify Agata stop shows:
- [ ] OSM Data: 100%
- [ ] Passenger Data: 100%
- [ ] Coordinates: 100%
- [ ] Google Places: 100%
- [ ] Overall: 90-100%

---

**🎯 Excellent bug catching! All your observations were correct!**

**Next:** Implement fixes (30 minutes)
