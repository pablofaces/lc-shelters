# 📊 Database Data Status - What We Have vs What We Calculate

**Date:** November 11, 2025  
**Question:** Do we have the breakdown data (vehicular, pedestrian, passengers, catchment) stored in the database?

---

## 🎯 **QUICK ANSWER**

**NO, we do NOT have pre-calculated breakdown data for most stops.**

**Current Status:**
- **Total bus stops:** 1,977
- **Stops with stored breakdown:** 7 (0.4%) ❌
- **Stops with passenger data:** 23,544 records (multiple months)
- **Stops with OSM data:** 1,861 (94%) ✅

**The breakdown is calculated ON-THE-FLY when you view a bus stop!**

---

## 📊 **WHAT'S IN THE DATABASE**

### **✅ Raw Data Sources (Available):**

| Data Source | Table | Coverage | Status |
|-------------|-------|----------|--------|
| **OSM Road Data** | `osm_enrichment_data` | 1,861/1,977 (94%) | ✅ Good |
| **Passenger Counts** | `bus_stop_passenger_data` | 23,544 records | ✅ Excellent |
| **TomTom Traffic** | `tomtom_traffic_jobs` | Limited | ⚠️ Partial |
| **Locality Data** | `locality_tourism_data` | All localities | ✅ Complete |
| **Temporal Patterns** | `temporal_patterns` | 43 patterns | ✅ Complete |

### **❌ Calculated Data (NOT Stored):**

| Data Type | Table | Coverage | Status |
|-----------|-------|----------|--------|
| **Breakdown by Source** | `commercial_viability` | 7/1,977 (0.4%) | ❌ Minimal |
| **Hourly Predictions** | None | 0/1,977 (0%) | ❌ Not stored |
| **Temporal Adjustments** | None | 0/1,977 (0%) | ❌ Not stored |

---

## 🔄 **HOW IT WORKS NOW**

### **When You View a Bus Stop:**

**Step 1: Fetch Raw Data**
```typescript
// From ImpressionCalculationService.ts
const stop = await fetchBusStopWithEnrichments(stopId)
// Returns:
// - Basic info (lat, lng, locality)
// - OSM data (road type, lanes, POIs)
// - TomTom data (if available)
// - Passenger data (monthly counts)
```

**Step 2: Calculate Breakdown ON-THE-FLY**
```typescript
// From stop-impressions-complete.ts
const vehicular = estimateVehicularTraffic(stop, locality)
const pedestrian = estimatePedestrianTraffic(stop, locality, month)
const passengers = calculatePassengerImpressions(stop)
const catchment = calculateCatchmentImpressions(stop, locality, month)
```

**Step 3: Apply Temporal Adjustment**
```typescript
// From TemporalFlowService.ts
const temporalMultiplier = await calculate_temporal_adjustment(datetime)
const adjustedTotal = baseTotal × temporalMultiplier
```

**Step 4: Return to UI**
```typescript
return {
  total: adjustedTotal,
  vehicular_traffic: vehicular × temporalMultiplier,
  pedestrian_traffic: pedestrian × temporalMultiplier,
  bus_passengers: passengers × temporalMultiplier,
  catchment_residents: catchment.residents,
  catchment_tourists: catchment.tourists
}
```

**This happens EVERY TIME you view a stop!** ⚡

---

## 📈 **SAMPLE DATA FROM DATABASE**

### **Example: SLM 07 (Bouverie)**
```
Stored in commercial_viability table:
- Total: 4,624 impressions/day
- Vehicular: 4,000 (87%)
- Pedestrian: 600 (13%)
- Passengers: 24 (0.5%)
- Calculated: 2025-11-06

Note: Only 7 stops have this stored!
```

---

## ⚠️ **THE PROBLEM**

### **Current Situation:**
1. ✅ We have raw data (OSM, passengers, localities)
2. ✅ We have calculation logic
3. ❌ We DON'T store calculated breakdowns
4. ❌ We calculate on-the-fly every time
5. ❌ No historical tracking of changes

### **Implications:**
- **Performance:** Calculations happen on every page load
- **Consistency:** Results may vary if data changes
- **History:** Can't track how impressions changed over time
- **Analytics:** Can't easily query "all stops with >10K vehicular traffic"

---

## 💡 **SOLUTION OPTIONS**

### **Option 1: Keep Current Approach** (Status Quo)
**Pros:**
- ✅ Always uses latest data
- ✅ No storage overhead
- ✅ Flexible calculations

**Cons:**
- ❌ Slower page loads
- ❌ No historical data
- ❌ Hard to query/filter

**Best For:** Current small scale (1,977 stops)

---

### **Option 2: Pre-Calculate & Store** (Recommended)
**What:** Run batch job to calculate and store breakdown for all stops

**Implementation:**
```sql
-- Create or update table
CREATE TABLE IF NOT EXISTS bus_stop_impressions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stop_id UUID REFERENCES bus_stop_refs(id),
  calculation_date TIMESTAMPTZ DEFAULT NOW(),
  
  -- Base impressions (no temporal adjustment)
  total_daily_impressions INTEGER,
  vehicular_daily_impressions INTEGER,
  pedestrian_daily_impressions INTEGER,
  bus_passenger_daily_impressions INTEGER,
  catchment_residents_impressions INTEGER,
  catchment_tourists_impressions INTEGER,
  
  -- Confidence scores
  vehicular_confidence DECIMAL(3,2),
  pedestrian_confidence DECIMAL(3,2),
  passenger_confidence DECIMAL(3,2),
  overall_confidence DECIMAL(3,2),
  
  -- Data sources used
  data_sources JSONB,
  
  -- Metadata
  calculation_version TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for fast lookups
CREATE INDEX idx_stop_impressions_stop_date 
ON bus_stop_impressions(stop_id, calculation_date DESC);
```

**Batch Job:**
```typescript
// Run nightly or weekly
async function calculateAllStopImpressions() {
  const stops = await getAllBusStops()
  
  for (const stop of stops) {
    const impressions = await calculateBusStopImpressions(stop.id)
    
    await supabase.from('bus_stop_impressions').upsert({
      stop_id: stop.id,
      total_daily_impressions: impressions.total,
      vehicular_daily_impressions: impressions.vehicular_traffic,
      pedestrian_daily_impressions: impressions.pedestrian_traffic,
      bus_passenger_daily_impressions: impressions.bus_passengers,
      catchment_residents_impressions: impressions.catchment_residents,
      catchment_tourists_impressions: impressions.catchment_tourists,
      // ... confidence scores, etc.
    })
  }
}
```

**Pros:**
- ✅ Fast page loads (just query stored data)
- ✅ Historical tracking
- ✅ Easy to query/filter
- ✅ Consistent results

**Cons:**
- ❌ Storage overhead (~2KB per stop × 1,977 = 4MB)
- ❌ Need batch job
- ❌ Data may be slightly stale

**Cost:** Minimal (4MB storage, ~10 minutes compute time)

---

### **Option 3: Hybrid Approach** (Best of Both)
**What:** Store base calculations, apply temporal adjustments on-the-fly

**Implementation:**
```typescript
// Store base impressions (updated weekly)
const baseImpressions = await getStoredImpressions(stopId)

// Apply temporal adjustment (calculated on-the-fly)
const temporalMultiplier = await getCurrentMultiplier()
const adjustedImpressions = baseImpressions.map(source => 
  source.value × temporalMultiplier
)
```

**Pros:**
- ✅ Fast page loads
- ✅ Always current temporal adjustments
- ✅ Historical base data
- ✅ Flexible

**Cons:**
- ❌ More complex logic
- ❌ Still need batch job

---

## 🎯 **RECOMMENDATION**

**Implement Option 2: Pre-Calculate & Store**

**Why:**
1. ✅ Improves performance significantly
2. ✅ Enables historical analysis
3. ✅ Makes filtering/querying possible
4. ✅ Minimal cost (4MB storage)
5. ✅ Can still recalculate on-demand if needed

**Timeline:**
- **Day 1:** Create `bus_stop_impressions` table
- **Day 2:** Build batch calculation job
- **Day 3:** Run initial calculation (all stops)
- **Day 4:** Schedule weekly updates
- **Day 5:** Update UI to use stored data

**Effort:** 1-2 days  
**Cost:** FREE (minimal storage)  
**Impact:** HIGH (faster, more reliable)

---

## 📊 **CURRENT vs PROPOSED**

### **Current (On-the-Fly):**
```
User opens stop → Calculate everything → Show results
Time: 500-1000ms per stop
Storage: 0 bytes
History: None
```

### **Proposed (Pre-Calculated):**
```
User opens stop → Query stored data → Apply temporal → Show results
Time: 50-100ms per stop (10x faster!)
Storage: 4MB total
History: Full tracking
```

---

## ✅ **SUMMARY**

**Question:** Do we have breakdown data in the database?

**Answer:** 
- ❌ **NO** - Only 7 stops (0.4%) have stored breakdown
- ✅ **YES** - We have all the raw data needed to calculate it
- ⚡ **CURRENT** - Calculations happen on-the-fly
- 💡 **RECOMMENDED** - Pre-calculate and store for all stops

**Next Step:** Should we implement the pre-calculation batch job? 🚀

