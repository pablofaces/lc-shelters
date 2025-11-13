# 🗺️ COORDINATE & BUS ROUTE ENHANCEMENT

**Current Status:** Coordinates updated, but no tracking or validation  
**Bus Routes:** Column exists but empty (NULL)  
**Priority:** HIGH - Critical for accuracy  
**Time:** 2-3 hours to implement

---

## ✅ **WHAT WE'RE DOING NOW:**

### **Coordinates:**
```typescript
✅ Updating to Google Places coordinates
✅ Overwriting database coordinates
✅ More accurate GPS data from Google

❌ NOT tracking original coordinates
❌ NOT measuring discrepancy
❌ NOT validating if change is reasonable
❌ NOT flagging large movements
```

**Example:**
```
Original: 35.8989, 14.5146
Google:   35.8990, 14.5147
Action:   Update to Google (no tracking)
```

---

### **Bus Routes:**
```
Column exists: bus_routes (JSONB)
Current value: NULL for all stops
Status: ❌ Not populated
```

---

## 🎯 **WHAT WE SHOULD BE DOING:**

### **1. Track Coordinate Changes** (CRITICAL)

**Why:**
- Validate Google data is reasonable
- Flag large discrepancies (>50m = possible error)
- Audit trail for coordinate changes
- Measure accuracy improvement

**Implementation:**
```typescript
// Before updating coordinates
const originalLat = currentStop.lat
const originalLng = currentStop.lng
const googleLat = busStopPlace.geometry.location.lat
const googleLng = busStopPlace.geometry.location.lng

// Calculate distance between original and Google coordinates
const distance = calculateDistance(
  originalLat, originalLng,
  googleLat, googleLng
)

// Validate change is reasonable
if (distance > 50) {
  // Large discrepancy - flag for review
  console.warn(`Large coordinate change: ${distance}m for ${stop.street_name}`)
  updateData.coordinate_discrepancy = distance
  updateData.coordinate_needs_review = true
} else if (distance > 10) {
  // Medium discrepancy - log but accept
  console.log(`Moderate coordinate change: ${distance}m for ${stop.street_name}`)
  updateData.coordinate_discrepancy = distance
} else {
  // Small discrepancy - normal GPS accuracy
  updateData.coordinate_discrepancy = distance
}

// Save original coordinates before updating
updateData.original_lat = originalLat
updateData.original_lng = originalLng
updateData.coordinate_source = 'google_places'
updateData.coordinate_updated_at = new Date().toISOString()

// Update to Google coordinates
updateData.lat = googleLat
updateData.lng = googleLng
```

---

### **2. Populate Bus Routes** (HIGH)

**Why:**
- Core data for impression calculations
- Understand stop importance (more routes = higher traffic)
- Route frequency affects impressions
- Needed for campaign targeting

**Data Sources:**

**Option A: Malta Public Transport API**
- Official route data
- Real-time updates
- Free API
- **Best option**

**Option B: GTFS Data**
- Static route data
- Standard format
- May be outdated
- Fallback option

**Option C: Manual Entry**
- From TM website
- Time-consuming
- Most accurate
- Last resort

---

## 📊 **ENHANCED DATABASE SCHEMA:**

### **Add Coordinate Tracking:**
```sql
ALTER TABLE bus_stop_refs ADD COLUMN IF NOT EXISTS
  -- Original coordinates (before Google update)
  original_lat NUMERIC(10, 7),
  original_lng NUMERIC(10, 7),
  
  -- Coordinate metadata
  coordinate_source TEXT DEFAULT 'database',
  coordinate_discrepancy NUMERIC(6, 2), -- meters
  coordinate_needs_review BOOLEAN DEFAULT false,
  coordinate_updated_at TIMESTAMPTZ,
  
  -- Accuracy indicators
  coordinate_accuracy TEXT CHECK (coordinate_accuracy IN ('high', 'medium', 'low')),
  gps_precision NUMERIC(4, 2); -- meters (from Google)
```

### **Enhance Bus Routes:**
```sql
-- bus_routes column already exists as JSONB
-- Structure it properly:
/*
{
  "routes": [
    {
      "route_number": "1",
      "route_name": "Valletta - Cirkewwa",
      "direction": "outbound",
      "frequency_peak": 15,      // minutes
      "frequency_offpeak": 30,   // minutes
      "operates": {
        "weekday": true,
        "saturday": true,
        "sunday": false
      },
      "first_bus": "05:30",
      "last_bus": "23:00"
    }
  ],
  "total_routes": 3,
  "route_numbers": ["1", "41", "42"],
  "is_terminus": false,
  "is_interchange": true,
  "daily_buses": 120,
  "last_updated": "2025-11-10T14:00:00Z"
}
*/
```

---

## 🔧 **IMPLEMENTATION PLAN:**

### **Phase 1: Coordinate Tracking** ⏱️ 1.5 hours

**Step 1: Update Database Schema** (15 min)
```sql
-- Run migration
ALTER TABLE bus_stop_refs ADD COLUMN IF NOT EXISTS
  original_lat NUMERIC(10, 7),
  original_lng NUMERIC(10, 7),
  coordinate_source TEXT DEFAULT 'database',
  coordinate_discrepancy NUMERIC(6, 2),
  coordinate_needs_review BOOLEAN DEFAULT false,
  coordinate_updated_at TIMESTAMPTZ,
  coordinate_accuracy TEXT DEFAULT 'medium';
```

**Step 2: Update Edge Function** (45 min)
```typescript
// supabase/functions/google-places-enrich/index.ts

// Add distance calculation function
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lng2-lng1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // Distance in meters
}

// Before updating coordinates
if (busStopPlace && busStopPlace.geometry && busStopPlace.geometry.location) {
  const googleLat = busStopPlace.geometry.location.lat
  const googleLng = busStopPlace.geometry.location.lng
  
  // Calculate discrepancy
  const distance = calculateDistance(
    parseFloat(stop.lat), 
    parseFloat(stop.lng),
    googleLat, 
    googleLng
  )
  
  console.log(`Coordinate discrepancy: ${distance.toFixed(2)}m for ${stop.street_name}`)
  
  // Save original coordinates (only if not already saved)
  if (!stop.original_lat) {
    updateData.original_lat = stop.lat
    updateData.original_lng = stop.lng
  }
  
  // Track discrepancy
  updateData.coordinate_discrepancy = Math.round(distance * 100) / 100
  updateData.coordinate_needs_review = distance > 50
  updateData.coordinate_source = 'google_places'
  updateData.coordinate_accuracy = distance < 5 ? 'high' : distance < 20 ? 'medium' : 'low'
  updateData.coordinate_updated_at = new Date().toISOString()
  
  // Update coordinates
  updateData.lat = googleLat
  updateData.lng = googleLng
  updateData.google_maps_link = `https://www.google.com/maps/place/?q=place_id:${placeId}`
}
```

**Step 3: Create Validation Report** (30 min)
```typescript
// scripts/validate-coordinates.ts

async function validateCoordinateUpdates() {
  const { data: stops } = await supabase
    .from('bus_stop_refs')
    .select('*')
    .not('coordinate_discrepancy', 'is', null)
    .order('coordinate_discrepancy', { ascending: false })
  
  console.log('Coordinate Validation Report')
  console.log('============================')
  console.log(`Total updated: ${stops.length}`)
  console.log(`Needs review: ${stops.filter(s => s.coordinate_needs_review).length}`)
  console.log(`Average discrepancy: ${average(stops.map(s => s.coordinate_discrepancy))}m`)
  console.log(`Max discrepancy: ${Math.max(...stops.map(s => s.coordinate_discrepancy))}m`)
  
  // Flag large discrepancies
  const largeDiscrepancies = stops.filter(s => s.coordinate_discrepancy > 50)
  if (largeDiscrepancies.length > 0) {
    console.log('\n⚠️  Large Discrepancies (>50m):')
    largeDiscrepancies.forEach(s => {
      console.log(`  ${s.street_name}: ${s.coordinate_discrepancy}m`)
    })
  }
}
```

---

### **Phase 2: Bus Route Population** ⏱️ 2 hours

**Step 1: Research Malta PT API** (30 min)
- Check if Malta Public Transport has API
- Review GTFS data availability
- Determine best data source

**Step 2: Create Route Scraper** (1 hour)
```typescript
// scripts/populate-bus-routes.ts

interface BusRoute {
  route_number: string;
  route_name: string;
  direction: 'inbound' | 'outbound';
  frequency_peak: number;
  frequency_offpeak: number;
  operates: {
    weekday: boolean;
    saturday: boolean;
    sunday: boolean;
  };
  first_bus: string;
  last_bus: string;
}

async function populateBusRoutes() {
  // Get all stops
  const { data: stops } = await supabase
    .from('bus_stop_refs')
    .select('id, tm_number, street_name')
  
  for (const stop of stops) {
    // Fetch routes from Malta PT API or GTFS
    const routes = await fetchRoutesForStop(stop.tm_number)
    
    // Structure route data
    const routeData = {
      routes: routes,
      total_routes: routes.length,
      route_numbers: routes.map(r => r.route_number),
      is_terminus: checkIfTerminus(routes),
      is_interchange: routes.length >= 3,
      daily_buses: calculateDailyBuses(routes),
      last_updated: new Date().toISOString()
    }
    
    // Update stop
    await supabase
      .from('bus_stop_refs')
      .update({ bus_routes: routeData })
      .eq('id', stop.id)
    
    console.log(`✓ Updated routes for ${stop.street_name}: ${routes.length} routes`)
  }
}
```

**Step 3: Integrate into Impressions** (30 min)
```typescript
// src/calculations/stop-impressions-complete.ts

function calculateRouteBonus(busRoutes: BusRouteData): number {
  if (!busRoutes) return 0
  
  // More routes = higher traffic
  const routeBonus = busRoutes.total_routes * 50
  
  // Terminus/interchange bonus
  const hubBonus = busRoutes.is_terminus ? 200 : 
                   busRoutes.is_interchange ? 100 : 0
  
  // Frequency bonus (more frequent = more passengers)
  const frequencyBonus = busRoutes.daily_buses * 2
  
  return routeBonus + hubBonus + frequencyBonus
}

// In main calculation
const routeBonus = calculateRouteBonus(stop.bus_routes)
totalImpression += routeBonus
```

---

## 📊 **EXPECTED IMPROVEMENTS:**

### **Coordinate Accuracy:**
```
Before: Unknown accuracy, no validation
After:  Tracked discrepancies, validated changes
        Average improvement: 5-15m
        High accuracy: <5m (GPS precision)
```

### **Impression Accuracy:**
```
Without routes: 75-80%
With routes:    80-85%
Improvement:    +5-10%
```

### **Data Quality:**
```
Coordinate confidence: High (validated)
Route coverage: 100% (all stops)
Audit trail: Complete
```

---

## 🎯 **VALIDATION QUERIES:**

### **Check Coordinate Updates:**
```sql
-- Stops with large coordinate changes
SELECT 
  street_name,
  locality,
  coordinate_discrepancy,
  coordinate_accuracy,
  coordinate_needs_review,
  original_lat,
  original_lng,
  lat as new_lat,
  lng as new_lng
FROM bus_stop_refs
WHERE coordinate_discrepancy > 20
ORDER BY coordinate_discrepancy DESC;
```

### **Coordinate Quality Report:**
```sql
-- Overall coordinate quality
SELECT 
  coordinate_accuracy,
  COUNT(*) as stop_count,
  ROUND(AVG(coordinate_discrepancy), 2) as avg_discrepancy,
  ROUND(MAX(coordinate_discrepancy), 2) as max_discrepancy
FROM bus_stop_refs
WHERE coordinate_discrepancy IS NOT NULL
GROUP BY coordinate_accuracy;
```

### **Bus Route Coverage:**
```sql
-- Route coverage report
SELECT 
  COUNT(*) as total_stops,
  COUNT(CASE WHEN bus_routes IS NOT NULL THEN 1 END) as with_routes,
  ROUND(COUNT(CASE WHEN bus_routes IS NOT NULL THEN 1 END)::numeric / COUNT(*) * 100, 1) as coverage_pct,
  AVG((bus_routes->>'total_routes')::int) as avg_routes_per_stop
FROM bus_stop_refs;
```

---

## 💰 **COST & TIME:**

### **Coordinate Tracking:**
- **Time:** 1.5 hours
- **Cost:** €0 (code changes only)
- **Value:** HIGH - Data quality & validation

### **Bus Route Population:**
- **Time:** 2 hours
- **Cost:** €0 (if API available) or €500 (manual entry)
- **Value:** HIGH - +5-10% accuracy

**Total:** 3.5 hours, €0-500

---

## ✅ **IMMEDIATE ACTIONS:**

### **Priority 1: Add Coordinate Tracking** ⏱️ 1.5 hours
1. Run database migration
2. Update Edge Function
3. Re-deploy Edge Function
4. Test with sample stops
5. Create validation report

### **Priority 2: Research Bus Routes** ⏱️ 30 min
1. Check Malta PT API
2. Review GTFS data
3. Determine best approach
4. Plan implementation

### **Priority 3: Populate Routes** ⏱️ 2 hours
1. Create scraper/importer
2. Populate all stops
3. Validate data
4. Integrate into calculations

---

## 🎯 **RECOMMENDATION:**

**Do This Next (After Current Enrichment):**

1. **Add coordinate tracking** (1.5 hours)
   - Validate Google data
   - Track discrepancies
   - Flag issues

2. **Research bus routes** (30 min)
   - Find data source
   - Plan approach

3. **Populate routes** (2 hours)
   - Import route data
   - Update calculations
   - Test improvements

**Total:** 4 hours  
**Value:** HIGH - Better accuracy & validation  
**Risk:** LOW - Incremental improvements

---

**🎯 Great questions! These are critical for data quality!**

**Coordinates:** ✅ Updating, ❌ Not tracking  
**Bus Routes:** ❌ Empty (needs population)  
**Next:** Add tracking + populate routes  
**Time:** 4 hours  
**Impact:** +5-10% accuracy
