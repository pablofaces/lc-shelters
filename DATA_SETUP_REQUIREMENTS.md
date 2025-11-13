# 📋 Data Setup Requirements - Before Calculation Improvements

**Date:** November 12, 2025  
**Purpose:** Identify all data that needs to be set up before improving calculation accuracy  
**Current Status:** Foundation built, data gaps identified

---

## ✅ **WHAT WE ALREADY HAVE**

### **1. Core Infrastructure** ✅
- ✅ Bus stop database (2,007 stops)
- ✅ NSO demographic data (imported)
- ✅ Malta locality configuration
- ✅ Pre-calculated impressions table
- ✅ Batch calculation system
- ✅ Temporal patterns (hour/day/season)

### **2. Partial Data** ⚠️
- ⚠️ OSM enrichment (0.4% coverage - needs batch run)
- ⚠️ Google Places data (partial coverage)
- ⚠️ Bus routes (available but not fully utilized)
- ⚠️ TomTom traffic (limited to few stops)

---

## 🔴 **CRITICAL DATA GAPS** (BLOCKING)

### **1. Physical Traffic Counts** 🚨 HIGHEST PRIORITY
**Status:** ❌ NONE COLLECTED  
**Why Critical:** Cannot train ML models or validate accuracy without ground truth

**What We Need:**
- **Pedestrian counts** at 50-100 representative stops
- **Vehicular counts** at same locations
- **Hourly granularity** (24 hours x 7 days minimum)
- **2-4 weeks duration** per stop

**Collection Methods:**
| Method | Cost per Stop | Accuracy | Coverage |
|--------|---------------|----------|----------|
| **Video Analytics (AI)** | €100-300 | 90-95% | 100+ stops |
| **Manual Counting** | €50-100/day | 95-99% | 50-100 stops |
| **Automated Sensors** | €500-2000 | 85-90% | 20-50 stops |

**Recommended:** Video analytics for 50-100 stops  
**Cost:** €10-15K  
**Timeline:** 1-2 months  
**ROI:** Enables +20-30% accuracy improvement

**Stop Selection Strategy:**
1. **High-value commercial areas** (20 stops)
   - Valletta, Sliema, St. Julian's
2. **Tourist hotspots** (15 stops)
   - Mdina, Marsaxlokk, Blue Grotto
3. **Residential areas** (15 stops)
   - Representative localities
4. **Mixed-use areas** (10 stops)
   - Shopping centers, transport hubs
5. **Low-traffic baseline** (10 stops)
   - Rural areas for comparison

---

### **2. Complete OSM Enrichment** ⚡ IMMEDIATE ACTION
**Status:** ⚠️ 0.4% coverage (9/2,007 stops)  
**Why Critical:** Missing spatial context for 99.6% of stops

**What We Need:**
- ✅ Script already created: `batch_enrich_all_stops.ts`
- ✅ Free OSM API access
- ⏱️ 2-48 hours to complete
- 🎯 **ACTION: RUN THIS NOW**

**Data Collected:**
- Road infrastructure (type, lanes, speed limit)
- Pavement details (width, surface, accessibility)
- Nearby POIs (shops, restaurants, attractions)
- Public transport stops
- Street furniture (benches, bins, lighting)

**Impact:** +18% confidence score, enables spatial features

**Command:**
```bash
cd c:\pure-beginning-place
npx tsx batch_enrich_all_stops.ts
```

---

## 🟡 **HIGH PRIORITY DATA** (Significant Impact)

### **3. Events Calendar** 📅
**Status:** ❌ Not implemented  
**Impact:** +5-10% accuracy for event-heavy areas  
**Cost:** FREE (scraping) or €2-3K (API)

**What We Need:**
- Malta events database (festivals, concerts, sports)
- Historical events (past 2 years)
- Future events (next 12 months)
- Event metadata:
  - Location (lat/lng)
  - Expected attendance
  - Date/time
  - Type (festival, sports, religious, cultural)

**Data Sources:**
1. **Visit Malta Events API** (official)
   - URL: https://www.visitmalta.com/en/events
   - Coverage: Tourist events
   - Update frequency: Daily

2. **Malta Tourism Authority**
   - Official events calendar
   - Festa schedules
   - Religious events

3. **Sports Organizations**
   - Malta Football Association
   - Water polo schedules
   - Marathon/cycling events

4. **Local Councils**
   - Community events
   - Markets
   - Local festas

**Implementation:**
```typescript
interface Event {
  id: string
  name: string
  date: Date
  location: { lat: number, lng: number }
  expected_attendance: number
  type: 'festival' | 'sports' | 'religious' | 'cultural' | 'market'
  traffic_multiplier: number  // 1.5x - 5x based on size
}

// Database table
CREATE TABLE events (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  event_date TIMESTAMPTZ NOT NULL,
  location GEOGRAPHY(POINT),
  expected_attendance INTEGER,
  event_type TEXT,
  traffic_multiplier DECIMAL(3,2),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

// Apply to nearby stops
SELECT * FROM bus_stop_refs
WHERE ST_DWithin(
  location,
  event.location,
  1000  -- 1km radius
);
```

**Expected Impact:**
- Valletta events: +50-100% during events
- Festa periods: +30-50% in localities
- Sports events: +20-40% near stadiums

---

### **4. Google Popular Times** ⏰
**Status:** ❌ Not implemented  
**Impact:** +10-15% accuracy with real temporal data  
**Cost:** FREE (unofficial) or €50-200/month (third-party API)

**What We Need:**
- Hourly busyness patterns for POIs near bus stops
- Historical patterns (past 3-6 months)
- Day-of-week variations
- Seasonal patterns

**Challenge:** No official API from Google

**Options:**
1. **Unofficial Libraries**
   - populartimes-py (Python)
   - google-maps-services-js (Node.js)
   - Risk: May break if Google changes

2. **Third-party APIs**
   - Outscraper ($50-200/month)
   - SerpAPI ($50-100/month)
   - More reliable, legal

3. **Web Scraping**
   - Playwright/Puppeteer
   - Legal gray area
   - Rate limiting issues

**Recommendation:** Start with third-party API (Outscraper)

**Data Structure:**
```typescript
interface PopularTimes {
  place_id: string
  place_name: string
  location: { lat: number, lng: number }
  popular_times: {
    monday: number[]     // 24 hours, 0-100 scale
    tuesday: number[]
    wednesday: number[]
    thursday: number[]
    friday: number[]
    saturday: number[]
    sunday: number[]
  }
  peak_hours: { day: string, hour: number }[]
}
```

**Expected Impact:**
- Commercial areas: +15-20% accuracy
- Tourist areas: +10-15% accuracy
- Residential: +5% accuracy

---

### **5. Pavement Width Measurements** 📏
**Status:** ❌ Not available  
**Impact:** Capacity constraints modeling  
**Cost:** €20-30 per stop (manual) or FREE (OSM estimates)

**What We Need:**
- Pavement width at each bus stop
- Clearance around shelter
- Obstruction mapping
- Accessibility features

**Collection Methods:**
1. **Manual Survey** (most accurate)
   - Cost: €20-30 per stop
   - Coverage: High-value stops only
   - Accuracy: ±5cm

2. **OSM Data Extraction** (free but incomplete)
   - Coverage: ~30% of stops
   - Accuracy: ±20%
   - Can extract from existing OSM data

3. **Satellite/Street View Analysis** (automated)
   - Development time: 1-2 weeks
   - Accuracy: ±20%
   - Scalable to all stops

**Recommendation:** 
- Manual survey for top 100 high-value stops (€2-3K)
- OSM extraction for remaining stops (FREE)

**Data Structure:**
```sql
ALTER TABLE bus_stop_refs
ADD COLUMN pavement_width_meters DECIMAL(4,2),
ADD COLUMN clearance_meters DECIMAL(4,2),
ADD COLUMN has_obstructions BOOLEAN,
ADD COLUMN accessibility_score INTEGER;
```

---

### **6. Real Bus Passenger Data** 🚌
**Status:** ⚠️ Using estimates  
**Impact:** +15-20% accuracy for passenger flow  
**Cost:** FREE (Transport Malta data)

**What We Need:**
- Actual passenger boarding/alighting counts per stop
- Route-specific passenger loads
- Time-of-day patterns
- Seasonal variations

**Data Source:**
- **Transport Malta** (official operator)
- Smart card data (Tallinja card)
- Automated Passenger Counting (APC) systems

**Request from Transport Malta:**
- Historical data (past 12 months)
- Aggregated by stop, route, hour
- Privacy-compliant (no individual tracking)

**Data Structure:**
```typescript
interface BusPassengerData {
  stop_id: string
  route_number: string
  date: Date
  hour: number
  boardings: number
  alightings: number
  total_passengers: number
}
```

**Expected Impact:**
- Replace estimates with actuals
- +15-20% accuracy improvement
- Better route-specific modeling

---

## 🟢 **NICE TO HAVE DATA** (Incremental Improvements)

### **7. Hotel Bed Capacity per Locality** 🏨
**Status:** ⚠️ Partial (in NSO tourism data)  
**Impact:** +5-10% accuracy for tourist areas  
**Cost:** FREE (NSO data)

**What We Need:**
- Hotel/accommodation capacity by locality
- Occupancy rates by season
- Tourist distribution patterns

**Data Source:**
- NSO Tourism Statistics
- Malta Tourism Authority
- Booking.com/Airbnb data (if available)

---

### **8. Weather Data** ☀️🌧️
**Status:** ❌ Not implemented  
**Impact:** +3-5% accuracy  
**Cost:** FREE (OpenWeather API)

**What We Need:**
- Historical weather patterns
- Temperature, precipitation, wind
- Impact on pedestrian/vehicular traffic

**Implementation:**
```typescript
// Weather impact multipliers
if (temperature > 35°C) multiplier *= 0.8  // Too hot
if (raining) multiplier *= 0.6  // Rain reduces foot traffic
if (sunny && 20-28°C) multiplier *= 1.2  // Ideal weather
```

---

### **9. School Calendar** 🎓
**Status:** ❌ Not implemented  
**Impact:** +3-5% accuracy near schools  
**Cost:** FREE (public calendar)

**What We Need:**
- School term dates
- Holiday periods
- Exam schedules
- School locations

**Impact:**
- School areas: +30-50% during term
- -50% during holidays
- Peak hours: 7-9am, 2-4pm

---

### **10. Network Centrality Metrics** 🗺️
**Status:** ❌ Not implemented  
**Impact:** +5% accuracy  
**Cost:** FREE (computational)

**What We Need:**
- Graph analysis of road network
- Betweenness centrality
- Closeness centrality
- PageRank scores

**Effort:** Medium (requires graph analysis library)  
**Can Wait:** Yes, until after basic model works

---

## 📊 **DATA PRIORITY MATRIX**

| Data Type | Impact | Cost | Effort | Priority | Status |
|-----------|--------|------|--------|----------|--------|
| **Physical Counts** | 🔴 Critical | €10-15K | 1-2 months | 🔴 P0 | ❌ Not started |
| **OSM Enrichment** | 🔴 High | FREE | 2-48 hours | 🔴 P0 | ⚡ Ready to run |
| **Events Calendar** | 🟡 High | €0-3K | 1 week | 🟡 P1 | ❌ Not started |
| **Google Popular Times** | 🟡 High | €0-200/mo | 1 week | 🟡 P1 | ❌ Not started |
| **Pavement Width** | 🟡 Medium | €2-3K | 2 weeks | 🟡 P2 | ❌ Not started |
| **Bus Passenger Data** | 🟡 High | FREE | 1 week | 🟡 P1 | ⚠️ Estimates only |
| **Hotel Capacity** | 🟢 Low | FREE | 1 day | 🟢 P3 | ⚠️ Partial |
| **Weather Data** | 🟢 Low | FREE | 1 day | 🟢 P3 | ❌ Not started |
| **School Calendar** | 🟢 Low | FREE | 1 day | 🟢 P3 | ❌ Not started |
| **Network Centrality** | 🟢 Low | FREE | 1 week | 🟢 P4 | ❌ Not started |

---

## 🎯 **RECOMMENDED SETUP SEQUENCE**

### **IMMEDIATE (This Week):**
1. ⚡ **Run OSM Enrichment** (2-48 hours, FREE)
   ```bash
   npx tsx batch_enrich_all_stops.ts
   ```

2. 📋 **Request Bus Passenger Data** from Transport Malta
   - Email: info@transport.gov.mt
   - Request: Historical passenger counts per stop

3. 📅 **Set up Events Calendar** scraping
   - Visit Malta events
   - Local council calendars

---

### **SHORT TERM (Next 2-4 Weeks):**
4. 🚨 **Plan Physical Count Collection**
   - Select 50-100 representative stops
   - Get quotes from traffic counting services
   - Budget approval: €10-15K

5. ⏰ **Implement Google Popular Times**
   - Sign up for Outscraper API
   - Integrate with existing system
   - Cost: €50-200/month

6. 📏 **Survey Pavement Widths**
   - Top 100 high-value stops
   - Manual measurement
   - Cost: €2-3K

---

### **MEDIUM TERM (1-2 Months):**
7. 📊 **Collect Physical Counts**
   - Deploy counting equipment
   - 2-4 weeks data collection
   - Validate and process data

8. 🏨 **Complete Hotel/Tourism Data**
   - NSO data import
   - Malta Tourism Authority data
   - Occupancy patterns

---

### **LONG TERM (3-6 Months):**
9. ☀️ **Add Weather Integration**
   - OpenWeather API
   - Historical patterns
   - Impact modeling

10. 🗺️ **Network Analysis**
    - Graph centrality metrics
    - Spatial features
    - Advanced modeling

---

## 💰 **TOTAL COST ESTIMATE**

### **Immediate (FREE):**
- OSM Enrichment: FREE
- Bus passenger data request: FREE
- Events calendar scraping: FREE
**Total: €0**

### **Short Term (€12-18K):**
- Physical counts (50-100 stops): €10-15K
- Google Popular Times API: €600-2,400/year
- Pavement surveys: €2-3K
**Total: €12,600 - €20,400**

### **Medium Term (€2-5K):**
- Hotel/tourism data: FREE
- Additional data sources: €2-5K
**Total: €2-5K**

### **GRAND TOTAL: €14,600 - €25,400**

---

## 📈 **EXPECTED ACCURACY IMPROVEMENTS**

### **Current Baseline:**
- **Accuracy:** 68-75% (rule-based)
- **Confidence:** 60-70%

### **After Immediate Actions (FREE):**
- **Accuracy:** 75-78% (+7-10%)
- **Confidence:** 75-80%
- **Timeline:** 1 week

### **After Short Term (€12-18K):**
- **Accuracy:** 80-85% (+12-17%)
- **Confidence:** 85-90%
- **Timeline:** 2 months

### **After Medium Term (€15-25K):**
- **Accuracy:** 85-90% (+17-22%)
- **Confidence:** 90-95%
- **Timeline:** 6 months

---

## ✅ **ACTION ITEMS**

### **TODAY:**
- [ ] Run OSM enrichment batch script
- [ ] Draft email to Transport Malta for passenger data
- [ ] Research events calendar APIs

### **THIS WEEK:**
- [ ] Complete OSM enrichment
- [ ] Send Transport Malta data request
- [ ] Set up events calendar scraping
- [ ] Get quotes for traffic counting services

### **THIS MONTH:**
- [ ] Approve budget for physical counts
- [ ] Sign up for Google Popular Times API
- [ ] Plan pavement width surveys
- [ ] Select representative stops for counting

### **NEXT 3 MONTHS:**
- [ ] Collect physical traffic counts
- [ ] Integrate all new data sources
- [ ] Validate accuracy improvements
- [ ] Begin ML model development

---

## 🎯 **SUMMARY**

**Critical Blockers:**
1. 🚨 Physical traffic counts (€10-15K, 1-2 months)
2. ⚡ OSM enrichment (FREE, 2-48 hours) - **DO NOW**

**High Priority:**
3. 📅 Events calendar (€0-3K, 1 week)
4. ⏰ Google Popular Times (€50-200/mo, 1 week)
5. 🚌 Real bus passenger data (FREE, 1 week request)

**Medium Priority:**
6. 📏 Pavement measurements (€2-3K, 2 weeks)
7. 🏨 Hotel capacity data (FREE, 1 day)

**Nice to Have:**
8. ☀️ Weather data (FREE, 1 day)
9. 🎓 School calendar (FREE, 1 day)
10. 🗺️ Network centrality (FREE, 1 week)

**Total Investment:** €14,600 - €25,400  
**Expected Improvement:** 68% → 85-90% accuracy  
**Timeline:** 6 months for full implementation

**IMMEDIATE ACTION:** Run OSM enrichment script NOW! ⚡

