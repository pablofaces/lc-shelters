# 📊 Data Sources Explained - Where Traffic Data Comes From

**Date:** November 11, 2025  
**Question:** Where is the traffic data coming from? Is it pedestrian or vehicular?

---

## 🎯 **QUICK ANSWER**

The traffic data shown in the UI comes from **BOTH pedestrian AND vehicular traffic**, calculated from multiple data sources and then adjusted by temporal patterns.

**Formula:**
```
Total Impressions = (Vehicular + Pedestrian + Bus Passengers + Catchment) × Temporal Multiplier
```

---

## 📊 **DATA SOURCES BREAKDOWN**

### **1. Vehicular Traffic** 🚗

**What it is:** Cars, motorcycles, trucks passing the bus stop

**Data Sources (in priority order):**

#### **Priority 1: TomTom Traffic Data** (Highest Confidence: 95%)
- Real traffic counts from TomTom API
- Actual vehicle counts per day
- **Status:** Available for some stops
- **Table:** `tomtom_traffic_jobs`

#### **Priority 2: OSM Road Data** (Medium Confidence: 70%)
- Road type (primary, secondary, residential)
- Number of lanes
- Speed limit
- **Estimation logic:**
  - Primary road: 15,000 vehicles/day
  - Secondary road: 8,000 vehicles/day
  - Residential: 3,000 vehicles/day
  - Adjusted by lanes, locality type, POIs
- **Status:** Available for most stops (from OSM enrichment)
- **Table:** `osm_enrichment_data`

#### **Priority 3: Locality Type** (Low Confidence: 40%)
- Fallback estimation based on area type
- Urban tourist: 15,000 vehicles/day
- City center: 12,000 vehicles/day
- Beach resort: 8,000 vehicles/day
- Residential: 3,000 vehicles/day
- **Status:** Always available
- **Table:** `locality_tourism_data`

**Calculation:**
```typescript
// From stop-impressions-complete.ts lines 125-196
dailyVehicles = basedOnDataSource
impressions = dailyVehicles × 1.5 (occupancy) × 0.7 (visibility) × 0.3 (attention)
```

---

### **2. Pedestrian Traffic** 🚶

**What it is:** People walking past the bus stop

**Data Sources:**

#### **Base Traffic by Locality:**
- Urban tourist: 1,000 pedestrians/day
- City center: 800 pedestrians/day
- Beach resort: 600 pedestrians/day
- Residential: 100 pedestrians/day

#### **Adjustments:**
- **Commercial density** (from OSM buildings)
- **POI density** (shops, restaurants nearby)
- **Tourist ratio** (from tourism data)
- **Sidewalk presence** (+20% if has sidewalk)

**Calculation:**
```typescript
// From stop-impressions-complete.ts lines 201-251
dailyPedestrians = baseTraffic × commercialRatio × poiMultiplier × touristMultiplier
impressions = dailyPedestrians × 0.7 (visibility)
```

---

### **3. Bus Passengers** 🚌

**What it is:** People waiting at/using the bus stop

**Data Source:**
- **Real passenger data** from `bus_stop_passenger_data` table
- Monthly counts extrapolated to annual
- **Confidence:** 100% (most reliable)

**Calculation:**
```typescript
// From stop-impressions-complete.ts lines 256-281
dailyPassengers = annual_passengers / 365
impressions = dailyPassengers × 2 (views per passenger) × 0.8 (attention)
```

---

### **4. Catchment Area** 🏘️

**What it is:** Residents and tourists in surrounding area

**Data Sources:**
- **NSO population data** by locality
- **Tourism statistics** by locality
- Estimated catchment radius: 500m

**Calculation:**
```typescript
// From stop-impressions-complete.ts lines 286-320
catchmentRatio = 0.1 (10% of locality)
residents = locality.population × catchmentRatio × 0.05 (daily exposure)
tourists = locality.monthly_tourists × catchmentRatio × 0.1 (daily exposure)
```

---

## 🕐 **TEMPORAL PATTERNS (NEW!)**

**What they do:** Adjust base traffic by time of day, day of week, and month

**Source:** `temporal_patterns` table (Malta-specific patterns)

**Multipliers:**
- **Hour of day:** 0.18x (2 AM) to 1.85x (6 PM)
- **Day of week:** 0.70x (Sunday) to 1.15x (Friday)
- **Month of year:** 0.75x (January) to 1.55x (August)

**Example:**
```
Base vehicular traffic: 10,000 vehicles/day
Friday, August, 6 PM multiplier: 3.30x
Adjusted traffic: 33,000 vehicles/day
```

---

## 📈 **COMPLETE CALCULATION FLOW**

### **Step 1: Calculate Base Impressions**
```typescript
vehicular = estimateVehicularTraffic(stop, locality)
pedestrian = estimatePedestrianTraffic(stop, locality, month)
passengers = calculatePassengerImpressions(stop)
catchment = calculateCatchmentImpressions(stop, locality, month)

baseTotal = vehicular + pedestrian + passengers + catchment
```

### **Step 2: Apply Temporal Adjustment** (NEW!)
```typescript
temporalMultiplier = calculate_temporal_adjustment(datetime)
// Returns: { hour_mult: 1.85, day_mult: 1.15, month_mult: 1.55 }
// Total: 3.30x

adjustedTotal = baseTotal × temporalMultiplier
```

### **Step 3: Break Down by Source**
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

---

## 🎯 **WHAT THE UI SHOWS**

### **In "Impression Analysis" Card:**
```
Total Impressions: 15,234 per day

Breakdown:
- Vehicular Traffic: 6,500 (43%)
- Pedestrian Traffic: 4,200 (28%)
- Bus Passengers: 3,500 (23%)
- Catchment Area: 1,034 (7%)
```

### **In "Hourly Traffic Patterns" Card:** (NEW!)
```
Shows the TOTAL impressions adjusted by hour:

08:00 AM: 25,136 (1.65x multiplier)
06:00 PM: 28,183 (1.85x multiplier)
02:00 AM: 2,742 (0.18x multiplier)
```

**Note:** The hourly chart shows the **combined total** of all traffic sources (vehicular + pedestrian + passengers) adjusted by time.

---

## 🔍 **DATA QUALITY BY SOURCE**

| Source | Confidence | Coverage | Notes |
|--------|------------|----------|-------|
| **TomTom Traffic** | 95% | ~10% | Real counts, limited coverage |
| **OSM Road Data** | 70% | ~90% | Good estimates, widely available |
| **Passenger Data** | 100% | ~30% | Most reliable, limited stops |
| **Locality Estimates** | 40% | 100% | Fallback, always available |
| **Temporal Patterns** | 85% | 100% | Malta-specific, research-based |

---

## 📊 **EXAMPLE CALCULATION**

### **Scenario: Valletta Bus Stop, Friday August 8, 6 PM**

**Step 1: Base Traffic**
```
Vehicular: 12,000 vehicles/day (from OSM: primary road, 2 lanes)
  → Impressions: 12,000 × 1.5 × 0.7 × 0.3 = 3,780

Pedestrian: 1,000 pedestrians/day (urban tourist area)
  → Adjusted: 1,000 × 1.5 (commercial) × 1.3 (tourist) = 1,950
  → Impressions: 1,950 × 0.7 = 1,365

Passengers: 500/day (from real data)
  → Impressions: 500 × 2 × 0.8 = 800

Catchment: 200 residents + 100 tourists
  → Impressions: 300

Base Total: 3,780 + 1,365 + 800 + 300 = 6,245
```

**Step 2: Temporal Adjustment**
```
Hour: 18:00 (6 PM) → 1.85x
Day: Friday → 1.15x
Month: August → 1.55x
Total Multiplier: 1.85 × 1.15 × 1.55 = 3.30x

Adjusted Total: 6,245 × 3.30 = 20,609
```

**Step 3: Breakdown**
```
Vehicular: 3,780 × 3.30 = 12,474 (60%)
Pedestrian: 1,365 × 3.30 = 4,505 (22%)
Passengers: 800 × 3.30 = 2,640 (13%)
Catchment: 300 (no temporal adjustment) = 300 (1%)

Total: 20,609 impressions/day
```

---

## ✅ **SUMMARY**

**The data comes from:**
1. ✅ **Vehicular traffic** - TomTom API, OSM road data, or locality estimates
2. ✅ **Pedestrian traffic** - Locality type + OSM POI/building data
3. ✅ **Bus passengers** - Real passenger count data
4. ✅ **Catchment area** - NSO population + tourism statistics
5. ✅ **Temporal patterns** - Malta-specific time adjustments (NEW!)

**The UI shows:**
- **Total impressions** = Sum of all sources × temporal multiplier
- **Hourly predictions** = Base total adjusted by hour/day/month
- **Breakdown** = Individual source contributions

**It's BOTH pedestrian AND vehicular, plus passengers and catchment!** 🎯

