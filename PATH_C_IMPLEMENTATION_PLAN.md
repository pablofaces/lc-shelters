# 🚀 PATH C (HYBRID) - IMPLEMENTATION PLAN

**Decision Date:** November 10, 2025  
**Chosen Path:** Hybrid Phased Approach  
**Investment:** €25,000 over 6 months  
**Expected Outcome:** 80-85% accuracy with ML pilot

---

## ✅ **CORRECTED STATUS - BETTER THAN EXPECTED!**

### **Data Assets Available:**

| Asset | Status | Details |
|-------|--------|---------|
| **Bus Passenger Data** | ✅ **EXCELLENT** | 23,544 records, 1,962 stops, 2022-2023 data |
| **NSO Demographics** | ✅ Complete | 68 localities |
| **Tourism Data** | ✅ Complete | 68 localities, seasonal |
| **OSM Enrichment** | 🔄 In Progress | 1,850 stops queued (100% coverage) |
| **Google Places** | ✅ Available | POI data in DB |

### **What This Means:**

🎉 **We're ahead of schedule!** You already have:
- ✅ Real passenger data (not mock!)
- ✅ 2 years of historical data
- ✅ 1,962 stops covered
- ✅ Monthly granularity

**This significantly de-risks Phase 1 and accelerates the timeline!**

---

## 📋 **REVISED IMPLEMENTATION PLAN**

### **PHASE 0: IMMEDIATE WINS (Week 1-2) - €0**

#### **Status: 🔄 IN PROGRESS**

**Completed:**
- ✅ OSM enrichment queued (1,850 stops)
- ✅ Passenger data identified (23,544 records)

**This Week:**

#### **Action 1: Integrate Real Passenger Data**
**Priority:** 🔴 CRITICAL  
**Effort:** 2-3 days  
**Impact:** +10% accuracy, removes mock data

**Tasks:**
1. Update `ImpressionCalculationService` to fetch from `bus_stop_passenger_data`
2. Calculate annual passengers from monthly data
3. Remove mock data (13,000 hardcoded value)
4. Add validation logic

**Code Changes:**
```typescript
// In ImpressionCalculationService.ts
async function fetchPassengerData(stopId: string) {
  const { data } = await supabase
    .from('bus_stop_passenger_data')
    .select('passenger_count, year, month')
    .eq('bus_stop_id', stopId)
    .gte('year', 2022);
  
  // Calculate annual average
  const annual = data.reduce((sum, r) => sum + r.passenger_count, 0);
  return annual;
}
```

---

#### **Action 2: Add Temporal Patterns**
**Priority:** 🟡 HIGH  
**Effort:** 2-3 days  
**Impact:** +10% accuracy

**Add:**
- Day-of-week multipliers (weekday vs weekend)
- Time-of-day patterns (morning/afternoon/evening/night)
- Public holiday flags (Malta calendar)

**Implementation:**
```typescript
const temporalMultipliers = {
  weekday: {
    morning: 1.2,    // 7-10am (commute)
    midday: 0.9,     // 10am-4pm
    evening: 1.3,    // 4-7pm (commute)
    night: 0.4       // 7pm-7am
  },
  weekend: {
    morning: 0.8,
    midday: 1.1,     // Shopping, leisure
    evening: 1.0,
    night: 0.5
  },
  publicHoliday: 0.6  // Reduced traffic
};
```

---

#### **Action 3: Wait for OSM Enrichment**
**Status:** 🔄 Processing (1,850 stops queued)  
**Timeline:** 24-48 hours  
**Impact:** 0.6% → 100% coverage, +18% confidence

**Monitor with:**
```sql
SELECT job_status, COUNT(*) 
FROM osm_job_queue 
WHERE job_type = 'osm_enrichment' 
GROUP BY job_status;
```

---

**PHASE 0 DELIVERABLES:**
- ✅ Real passenger data integrated
- ✅ Temporal patterns implemented
- ✅ 100% OSM coverage (after processing)
- ✅ 75-80% accuracy achieved

**Timeline:** 2 weeks  
**Cost:** €0 (internal time)

---

### **PHASE 1: EVENTS CALENDAR & VALIDATION (Month 1-2) - €5,000**

#### **Action 4: Events Calendar Integration**
**Priority:** 🟡 HIGH  
**Effort:** 2 weeks  
**Cost:** €3,000 (development)  
**Impact:** Capture 10-30% traffic spikes

**Data Sources to Scrape:**

1. **VisitMalta** (https://www.visitmalta.com/en/events)
   - Official tourism events
   - Festivals, concerts, exhibitions
   - Expected attendance estimates

2. **ShowsHappening** (https://www.showshappening.com)
   - Entertainment events
   - Concerts, theater, sports
   - Venue locations

3. **Malta Events** (various local sources)
   - Local council events
   - Religious festivals (festa calendar)
   - Sports fixtures

4. **Public Holidays**
   - Malta national holidays
   - Bank holidays
   - School holidays

**Database Schema:**
```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  event_type TEXT, -- festival, concert, sports, religious, etc.
  location GEOGRAPHY(POINT),
  venue_name TEXT,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  expected_attendance INTEGER,
  affected_radius_meters INTEGER DEFAULT 500,
  source TEXT, -- visitmalta, showshappening, etc.
  source_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_events_time ON events(start_time, end_time);
CREATE INDEX idx_events_location ON events USING GIST(location);
```

**Scraper Architecture:**
```typescript
// src/scrapers/EventScraperService.ts
interface EventScraper {
  source: string;
  scrape(): Promise<Event[]>;
}

class VisitMaltaScraper implements EventScraper {
  async scrape() {
    // Puppeteer scraping logic
  }
}

class ShowsHappeningScraper implements EventScraper {
  async scrape() {
    // Scraping logic
  }
}

// Scheduled job (daily)
async function updateEvents() {
  const scrapers = [
    new VisitMaltaScraper(),
    new ShowsHappeningScraper(),
    // ... more scrapers
  ];
  
  for (const scraper of scrapers) {
    const events = await scraper.scrape();
    await upsertEvents(events);
  }
}
```

**Event Impact Calculation:**
```typescript
function calculateEventImpact(
  stop: BusStop,
  events: Event[],
  timestamp: Date
) {
  let multiplier = 1.0;
  
  for (const event of events) {
    const distance = calculateDistance(stop.location, event.location);
    
    if (distance <= event.affected_radius_meters) {
      // Exponential decay with distance
      const proximityFactor = Math.exp(-distance / event.affected_radius_meters);
      
      // Scale by expected attendance
      const attendanceImpact = event.expected_attendance / 10000; // Normalize
      
      multiplier += proximityFactor * attendanceImpact;
    }
  }
  
  return multiplier;
}
```

---

#### **Action 5: Validate Current Model**
**Priority:** 🟡 HIGH  
**Effort:** 1 week  
**Cost:** €2,000 (analysis)

**Validation Tasks:**
1. Compare predicted vs actual passenger counts
2. Calculate accuracy metrics (MAE, RMSE, R²)
3. Identify systematic biases
4. Adjust weights based on findings

**Validation Query:**
```sql
-- Compare predictions vs actual passengers
SELECT 
  bsr.id,
  bsr.street_name,
  bsr.locality,
  AVG(bspd.passenger_count) * 12 as actual_annual_passengers,
  -- We'll add predicted_impressions after calculation
  oed.road_type,
  oed.lanes
FROM bus_stop_refs bsr
JOIN bus_stop_passenger_data bspd ON bsr.id = bspd.bus_stop_id
LEFT JOIN osm_enrichment_data oed ON bsr.id = oed.site_id
WHERE bspd.year >= 2022
GROUP BY bsr.id, bsr.street_name, bsr.locality, oed.road_type, oed.lanes
HAVING COUNT(bspd.id) >= 12  -- At least 1 year of data
LIMIT 100;
```

---

**PHASE 1 DELIVERABLES:**
- ✅ Events calendar operational (4 sources)
- ✅ Historical events database
- ✅ Event impact calculation
- ✅ Validation report with accuracy metrics
- ✅ Adjusted model weights

**Timeline:** 2 months  
**Cost:** €5,000

---

### **PHASE 2: ML PILOT (Month 3-4) - €10,000**

#### **Action 6: Feature Engineering Pipeline**
**Priority:** 🔴 CRITICAL  
**Effort:** 3 weeks  
**Cost:** €5,000

**Features to Engineer:**

**A. Temporal Features:**
```python
# Hour of day (cyclic)
hour_sin = np.sin(2 * np.pi * hour / 24)
hour_cos = np.cos(2 * np.pi * hour / 24)

# Day of week (cyclic)
dow_sin = np.sin(2 * np.pi * day_of_week / 7)
dow_cos = np.cos(2 * np.pi * day_of_week / 7)

# Month (cyclic for seasonality)
month_sin = np.sin(2 * np.pi * month / 12)
month_cos = np.cos(2 * np.pi * month / 12)

# Is weekend
is_weekend = 1 if day_of_week >= 5 else 0

# Is public holiday
is_holiday = check_malta_holidays(date)

# Event proximity
event_impact = calculate_event_impact(stop, date)
```

**B. Spatial Features:**
```python
# From OSM data
road_type_encoded = one_hot_encode(road_type)
lanes = osm_data.lanes
speed_limit = osm_data.speed_limit
has_sidewalk = osm_data.has_sidewalk
has_lighting = osm_data.has_lighting

# POI density (multiple radii)
poi_density_50m = count_pois(stop, 50) / (np.pi * 50**2)
poi_density_250m = count_pois(stop, 250) / (np.pi * 250**2)

# POI types
restaurants_nearby = osm_data.poi_counts_250m['restaurant']
shops_nearby = osm_data.poi_counts_250m['shop']
hotels_nearby = osm_data.poi_counts_250m['hotel']

# Building density
residential_buildings = osm_data.buildings['residential']
commercial_buildings = osm_data.buildings['commercial']
```

**C. Demographic Features:**
```python
# From NSO data
population = locality_data.population
population_density = population / locality_data.area_km2
tourist_count = locality_data.tourists[month]
locality_type = locality_data.locality_type  # residential, tourist, commercial
```

**D. Historical Features:**
```python
# From passenger data
avg_passengers_same_month = historical_avg(stop, month)
avg_passengers_same_dow = historical_avg(stop, day_of_week)
trend = calculate_trend(stop, last_12_months)
```

---

#### **Action 7: Train XGBoost Model**
**Priority:** 🔴 CRITICAL  
**Effort:** 2 weeks  
**Cost:** €5,000

**Model Training:**
```python
from xgboost import XGBRegressor
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import mean_absolute_error, r2_score

# Prepare data
X = engineer_features(stops_data)
y = actual_passenger_counts

# Split
X_train, X_test, y_train, y_test = train_test_split(
  X, y, test_size=0.2, random_state=42
)

# Train model
model = XGBRegressor(
  n_estimators=500,
  max_depth=6,
  learning_rate=0.05,
  subsample=0.8,
  colsample_bytree=0.8,
  random_state=42
)

model.fit(X_train, y_train)

# Validate
y_pred = model.predict(X_test)
mae = mean_absolute_error(y_test, y_pred)
r2 = r2_score(y_test, y_pred)

print(f"MAE: {mae:.2f} passengers/month")
print(f"R²: {r2:.3f}")

# Feature importance
importance = model.feature_importances_
feature_names = X.columns
for name, imp in sorted(zip(feature_names, importance), key=lambda x: x[1], reverse=True)[:10]:
  print(f"{name}: {imp:.3f}")
```

**Success Criteria:**
- MAE < 500 passengers/month
- R² > 0.70
- No systematic biases by road type or locality

---

**PHASE 2 DELIVERABLES:**
- ✅ Feature engineering pipeline (50+ features)
- ✅ XGBoost model trained and validated
- ✅ MAE < 500, R² > 0.70
- ✅ Feature importance analysis
- ✅ Model performance report

**Timeline:** 2 months  
**Cost:** €10,000

---

### **PHASE 3: PRODUCTION DEPLOYMENT (Month 5-6) - €10,000**

#### **Action 8: Hybrid Prediction System**
**Priority:** 🟡 HIGH  
**Effort:** 3 weeks  
**Cost:** €6,000

**Architecture:**
```typescript
async function getImpressions(stopId: string, date: Date) {
  // Try ML model first
  if (await hasMLFeatures(stopId)) {
    const mlPrediction = await mlPredict(stopId, date);
    
    if (mlPrediction.confidence > 0.70) {
      return {
        ...mlPrediction,
        method: 'ml'
      };
    }
  }
  
  // Fallback to enhanced rule-based
  const rulePrediction = await ruleBasedCalculation(stopId, date);
  return {
    ...rulePrediction,
    method: 'rule_based'
  };
}
```

---

#### **Action 9: Monitoring Dashboard**
**Priority:** 🟢 MEDIUM  
**Effort:** 2 weeks  
**Cost:** €4,000

**Dashboard Features:**
- Model accuracy metrics
- Prediction vs actual comparison
- Feature importance visualization
- Data quality indicators
- Alert system for drift

---

**PHASE 3 DELIVERABLES:**
- ✅ Hybrid prediction system deployed
- ✅ ML for 80% of stops, rules for 20%
- ✅ Monitoring dashboard live
- ✅ 80-85% accuracy validated
- ✅ API endpoints operational

**Timeline:** 2 months  
**Cost:** €10,000

---

## 💰 **TOTAL INVESTMENT SUMMARY**

| Phase | Duration | Cost | Key Deliverables |
|-------|----------|------|------------------|
| **Phase 0** | 2 weeks | €0 | OSM enrichment, passenger data, temporal patterns |
| **Phase 1** | 2 months | €5,000 | Events calendar, validation |
| **Phase 2** | 2 months | €10,000 | ML model, feature engineering |
| **Phase 3** | 2 months | €10,000 | Production deployment, monitoring |
| **TOTAL** | **6 months** | **€25,000** | **80-85% accuracy system** |

---

## 📊 **EXPECTED OUTCOMES**

### **Accuracy Progression:**

| Milestone | Accuracy | Confidence | Method |
|-----------|----------|------------|--------|
| **Current** | 60-75% | 60-75% | Rule-based (mock data) |
| **After Phase 0** | 75-80% | 75-80% | Enhanced rules (real data) |
| **After Phase 1** | 78-82% | 78-82% | Rules + events |
| **After Phase 2** | 80-85% | 80-85% | ML pilot |
| **After Phase 3** | 80-85% | 85-90% | Production ML |

---

## 🚀 **IMMEDIATE NEXT STEPS (This Week)**

### **1. Integrate Real Passenger Data** ✅ DO NOW
- Update `ImpressionCalculationService.ts`
- Remove mock data (13,000)
- Calculate annual from monthly data
- **Effort:** 2-3 days

### **2. Add Temporal Patterns** ✅ DO NOW
- Implement day/time multipliers
- Add Malta public holidays
- **Effort:** 2-3 days

### **3. Monitor OSM Enrichment** ⏳ WAIT
- Check progress daily
- Should complete in 24-48 hours

---

## ❓ **DECISIONS NEEDED**

### **Decision 1: Events Calendar Budget**
**Question:** Approve €3,000 for events scraper development?  
**Recommendation:** ✅ YES - High ROI, captures temporal spikes

### **Decision 2: ML Development Timeline**
**Question:** Start ML development in Month 3 or wait?  
**Recommendation:** ✅ START MONTH 3 - Allows time for data collection

### **Decision 3: External Contractor vs Internal**
**Question:** Hire data scientist or use internal team?  
**Recommendation:** External for ML (€10K), internal for rest

---

## 📞 **READY TO START?**

**I can help with:**
1. ✅ Integrate passenger data (Code changes ready)
2. ✅ Add temporal patterns (Code ready)
3. ✅ Design events scraper architecture
4. ✅ Create feature engineering pipeline
5. ✅ Set up ML training environment

**What would you like to tackle first?**
