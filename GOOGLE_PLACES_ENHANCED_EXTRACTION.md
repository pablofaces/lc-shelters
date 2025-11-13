# 🔍 GOOGLE PLACES - Enhanced Extraction Plan

**Current Status:** Basic extraction only (place_id, rating, photo)  
**Vision:** Full POI and business data extraction  
**Priority:** HIGH - Needed for vision analysis  
**Time:** 2-3 hours to implement

---

## 📊 **WHAT WE'RE CURRENTLY EXTRACTING:**

### **Basic Data Only:**
```typescript
✅ place_id - Google's unique identifier
✅ rating - Star rating (1-5)
✅ reviews_count - Number of reviews
✅ photo_url - Primary photo
✅ photo_attribution - Photo credits
✅ coordinates - Lat/lng (more accurate than OSM)
✅ google_maps_link - Direct link
```

**Missing:** POI counts, business types, popular times, nearby businesses

---

## 🎯 **WHAT WE SHOULD BE EXTRACTING:**

### **From Vision Analysis Plan:**

### **1. Nearby POI Counts** (CRITICAL)
```typescript
// Within 100m radius of bus stop
nearby_pois: {
  restaurants: number,
  cafes: number,
  retail_shops: number,
  hotels: number,
  entertainment: number,
  offices: number,
  schools: number,
  hospitals: number,
  banks: number,
  total_businesses: number
}
```

**Why:** Core input for walkability and tourism scores

---

### **2. Business Density** (HIGH)
```typescript
business_density: {
  within_50m: number,
  within_100m: number,
  within_200m: number,
  density_score: number  // businesses per 100m²
}
```

**Why:** Indicates commercial activity level

---

### **3. Popular Times** (HIGH)
```typescript
popular_times: {
  monday: [0-100 for each hour],
  tuesday: [0-100 for each hour],
  // ... for each day
  peak_hours: string[],  // e.g., ["08:00", "17:00"]
  busiest_day: string
}
```

**Why:** Temporal patterns for hourly impression modeling

---

### **4. Place Types** (MEDIUM)
```typescript
place_types: string[]  // e.g., ["restaurant", "bar", "point_of_interest"]
primary_type: string   // Most relevant type
```

**Why:** Understanding area character

---

### **5. Business Status** (MEDIUM)
```typescript
business_status: {
  operational_status: "OPERATIONAL" | "CLOSED_TEMPORARILY" | "CLOSED_PERMANENTLY",
  opening_hours: {
    open_now: boolean,
    periods: Array<{day: number, open: string, close: string}>
  }
}
```

**Why:** Validate POI counts, remove closed businesses

---

### **6. Price Level** (LOW)
```typescript
price_level: 0 | 1 | 2 | 3 | 4  // 0 = Free, 4 = Very Expensive
```

**Why:** Economic indicator for area affluence

---

## 🔄 **DATA CONFLICT RESOLUTION:**

### **From DATA_RECONCILIATION_STRATEGY.md:**

### **Rule 1: Coordinates**
```
Priority: Google Places > Database > OSM

Reason: Google uses professional GPS surveying
Action: Always update to Google coordinates
```

**Implementation:**
```typescript
if (googlePlacesData.coordinates) {
  updateData.lat = googlePlacesData.coordinates.lat
  updateData.lng = googlePlacesData.coordinates.lng
  updateData.coordinate_source = 'google_places'
  updateData.coordinate_accuracy = 'high'
}
```

---

### **Rule 2: POI Counts**
```
Priority: MAX(OSM, Google) with validation

Reason: Each source may have different coverage
Action: Use higher count, flag large discrepancies
```

**Implementation:**
```typescript
const osmRestaurants = osmData.restaurants || 0
const googleRestaurants = googleData.restaurants || 0

// Use maximum
const finalCount = Math.max(osmRestaurants, googleRestaurants)

// Flag if difference > 50%
const discrepancy = Math.abs(osmRestaurants - googleRestaurants) / 
                   Math.max(osmRestaurants, googleRestaurants, 1)

if (discrepancy > 0.5) {
  dataQuality.poi_discrepancy = true
  dataQuality.confidence = 'medium'
  dataQuality.notes = `OSM: ${osmRestaurants}, Google: ${googleRestaurants}`
}

return {
  count: finalCount,
  source: osmRestaurants > googleRestaurants ? 'osm' : 'google',
  confidence: discrepancy > 0.5 ? 'medium' : 'high'
}
```

---

### **Rule 3: Business Information**
```
Priority: Google Places > OSM

Reason: Google has more accurate, up-to-date business data
Action: Always use Google for ratings, hours, status
```

**Implementation:**
```typescript
// Google only data (OSM doesn't have these)
rating: googleData.rating,
reviews_count: googleData.reviews_count,
opening_hours: googleData.opening_hours,
business_status: googleData.business_status,

// Google preferred (more accurate)
phone: googleData.phone || osmData.phone,
website: googleData.website || osmData.website
```

---

### **Rule 4: Infrastructure Data**
```
Priority: OSM > Google Places

Reason: OSM better for infrastructure
Action: Use OSM for roads, sidewalks, buildings
```

**Implementation:**
```typescript
// OSM only data (Google doesn't provide)
road_type: osmData.road_type,
speed_limit: osmData.speed_limit,
sidewalk: osmData.sidewalk,
building_count: osmData.building_count,
road_width: osmData.road_width
```

---

### **Rule 5: Photos**
```
Priority: Google Places > User Uploads > None

Reason: Google photos are professional quality
Action: Show Google photo as primary, user uploads as secondary
```

**Implementation:**
```typescript
// Already implemented in photos table
photos: [
  {
    source: 'google_places',
    is_primary: true,
    storage_path: googlePhotoUrl
  },
  {
    source: 'surveyor_upload',
    is_primary: false,
    storage_path: userPhotoUrl
  }
]
```

---

## 📊 **ENHANCED IMPRESSION CALCULATION:**

### **Current Formula (Basic):**
```typescript
impression = 
  locality_baseline +
  passenger_factor +
  osm_poi_count * 5
```

### **Enhanced Formula (With Google Data):**
```typescript
impression = 
  locality_baseline +
  passenger_factor +
  
  // POI counts (reconciled OSM + Google)
  (max(osm_pois, google_pois) * 5) +
  
  // Google rating bonus
  (google_rating > 4.0 ? 100 : 0) +
  
  // Business density
  (business_density * 2) +
  
  // Popular times multiplier
  temporal_multiplier(hour, day, popular_times)
```

---

## 🔧 **IMPLEMENTATION PLAN:**

### **Phase 1: Enhanced Data Extraction** ⏱️ 2 hours

**Update Edge Function:**
```typescript
// supabase/functions/google-places-enrich/index.ts

// Step 1: Get bus stop place (current)
const busStopPlace = await findBusStop(...)

// Step 2: Get nearby POIs (NEW)
const nearbyPOIs = await getNearbyPOIs(lat, lng, 100) // 100m radius

// Step 3: Analyze POI types (NEW)
const poiCounts = analyzePOITypes(nearbyPOIs)

// Step 4: Get popular times (NEW - if available)
const popularTimes = await getPopularTimes(place_id)

// Step 5: Save all data
await saveEnrichedData({
  ...currentData,
  nearby_pois: poiCounts,
  business_density: calculateDensity(nearbyPOIs),
  popular_times: popularTimes
})
```

---

### **Phase 2: Conflict Resolution** ⏱️ 1 hour

**Create Reconciliation Service:**
```typescript
// src/services/DataReconciliationService.ts

export class DataReconciliationService {
  
  reconcilePOICounts(osmData, googleData) {
    // Implement MAX with discrepancy flagging
  }
  
  reconcileCoordinates(dbCoords, osmCoords, googleCoords) {
    // Google > DB > OSM
  }
  
  calculateConfidence(osmData, googleData) {
    // Based on agreement between sources
  }
}
```

---

### **Phase 3: Update Impression Calculation** ⏱️ 1 hour

**Enhance Formula:**
```typescript
// src/calculations/stop-impressions-complete.ts

export function calculateCompleteStopImpressions(
  stop: BusStop,
  locality: LocalityTourismData | null,
  osmData: OSMEnrichment,
  googleData: GooglePlacesData,  // NEW
  month?: Month
): CompleteImpressionBreakdown {
  
  // Reconcile POI counts
  const reconciledPOIs = reconcilePOICounts(osmData, googleData)
  
  // Calculate with enhanced data
  const baseImpression = calculateBase(...)
  const poiBonus = reconciledPOIs.total * 5
  const ratingBonus = googleData.rating > 4.0 ? 100 : 0
  const densityBonus = googleData.business_density * 2
  
  return {
    total: baseImpression + poiBonus + ratingBonus + densityBonus,
    confidence: calculateConfidence(osmData, googleData),
    data_sources: ['passenger', 'osm', 'google_places', 'locality']
  }
}
```

---

## 📊 **NEW DATABASE SCHEMA:**

### **Add to bus_stop_refs:**
```sql
ALTER TABLE bus_stop_refs ADD COLUMN IF NOT EXISTS
  google_nearby_pois JSONB,
  google_business_density NUMERIC,
  google_popular_times JSONB,
  google_place_types TEXT[],
  google_price_level INTEGER,
  coordinate_source TEXT DEFAULT 'database',
  coordinate_accuracy TEXT DEFAULT 'medium';
```

### **Or Create Separate Table:**
```sql
CREATE TABLE google_places_enrichment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bus_stop_id UUID REFERENCES bus_stop_refs(id) ON DELETE CASCADE,
  
  -- POI Data
  nearby_pois JSONB,  -- {restaurants: 5, cafes: 3, ...}
  business_density NUMERIC,
  total_businesses INTEGER,
  
  -- Popular Times
  popular_times JSONB,
  peak_hours TEXT[],
  busiest_day TEXT,
  
  -- Place Info
  place_types TEXT[],
  primary_type TEXT,
  price_level INTEGER,
  
  -- Business Status
  operational_status TEXT,
  opening_hours JSONB,
  
  -- Metadata
  enriched_at TIMESTAMPTZ DEFAULT NOW(),
  data_version INTEGER DEFAULT 1,
  
  UNIQUE(bus_stop_id)
);
```

---

## 🎯 **EXPECTED IMPROVEMENTS:**

### **Impression Accuracy:**
```
Current (OSM only): 70-75%
With Google POIs: 75-80%
With Popular Times: 80-85%
With Full Integration: 85-90%
```

### **Confidence Scores:**
```
Current: 60-75%
With Reconciliation: 75-85%
With Validation: 85-95%
```

### **Data Coverage:**
```
Current OSM: 30-40% of stops
Current Google: 75-90% of stops
Combined: 90-95% of stops
```

---

## 💰 **COST ANALYSIS:**

### **Google Places API Costs:**

**Nearby Search:**
- Cost: $32 per 1,000 requests
- Needed: 1,977 stops × 1 request = $63

**Place Details:**
- Cost: $17 per 1,000 requests
- Needed: 0 (data in Nearby Search)

**Popular Times:**
- Not officially available (would need scraping)
- Alternative: Use temporal patterns from passenger data

**Total Cost:** ~$63 (one-time, within free tier)

---

## ✅ **IMMEDIATE ACTIONS:**

### **Priority 1: Extract POI Counts** ⏱️ 2 hours
- Update Edge Function
- Get nearby businesses
- Categorize by type
- Save to database

### **Priority 2: Implement Reconciliation** ⏱️ 1 hour
- Create reconciliation service
- Apply conflict resolution rules
- Flag discrepancies
- Calculate confidence

### **Priority 3: Update Calculations** ⏱️ 1 hour
- Use reconciled POI counts
- Add Google rating bonus
- Add business density factor
- Test improvements

**Total Time:** 4 hours  
**Total Cost:** $0 (within free tier)  
**Expected Improvement:** +10-15% accuracy

---

## 🎯 **RECOMMENDATION:**

**Do This Next:**
1. ✅ Let current enrichment complete (~1 hour)
2. 🔧 Implement enhanced extraction (2 hours)
3. 🔄 Add conflict resolution (1 hour)
4. 📊 Update impression calculation (1 hour)
5. 🧪 Test and validate (1 hour)

**Total:** 6 hours  
**Value:** HIGH - Moves toward vision analysis goals  
**Risk:** LOW - Incremental improvement

---

**🎯 This aligns perfectly with your vision analysis plan!**

**Current:** Basic Google Places data  
**Next:** Full POI extraction + conflict resolution  
**Goal:** 85-90% accuracy (vision target)  
**Status:** Ready to implement
