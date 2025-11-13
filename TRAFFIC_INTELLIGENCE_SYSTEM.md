# 🚗 Traffic Intelligence System - Design Document

**Date:** November 12, 2025, 2:10 PM  
**Concept:** Real-time traffic density estimation using Google Maps + Street data

---

## 🎯 **Core Concept:**

Use existing street infrastructure data + Google Maps routing to:
1. Measure actual travel speeds
2. Compare with speed limits
3. Calculate traffic congestion
4. Estimate vehicle density
5. Predict bus delays
6. Validate time estimates

---

## 📊 **Data We Have:**

### **From Database (OSM):**
```sql
SELECT 
  street_name,
  road_lanes,
  road_oneway,
  road_maxspeed,
  lat,
  lng
FROM bus_stop_refs
WHERE road_lanes IS NOT NULL;
```

### **From Google Places:**
```json
{
  "popular_times": {
    "Monday": [0, 0, 0, 0, 0, 20, 45, 85, 75, 60, ...],
    "Tuesday": [0, 0, 0, 0, 0, 25, 50, 90, 80, 65, ...]
  }
}
```

---

## 🔬 **The Algorithm:**

### **Step 1: Select Sample Points**
```typescript
interface SamplePoint {
  streetName: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  distance: number; // meters (e.g., 500m)
  speedLimit: number; // km/h
  lanes: number;
  direction: 'one-way' | 'two-way';
}

// For each street with bus stops:
function generateSamplePoints(street: Street): SamplePoint[] {
  const points: SamplePoint[] = [];
  
  // Get all stops on this street
  const stops = getStopsOnStreet(street.name);
  
  // Create 500m segments
  for (let i = 0; i < stops.length - 1; i++) {
    const distance = calculateDistance(stops[i], stops[i + 1]);
    
    if (distance >= 400 && distance <= 600) {
      // Good sample point (around 500m)
      points.push({
        streetName: street.name,
        startLat: stops[i].lat,
        startLng: stops[i].lng,
        endLat: stops[i + 1].lat,
        endLng: stops[i + 1].lng,
        distance: distance,
        speedLimit: street.maxSpeed,
        lanes: street.lanes,
        direction: street.oneway ? 'one-way' : 'two-way'
      });
    }
  }
  
  return points;
}
```

### **Step 2: Query Google Maps**
```typescript
async function measureActualSpeed(point: SamplePoint): Promise<TrafficData> {
  // Use Google Directions API
  const response = await fetch(
    `https://routes.googleapis.com/directions/v2:computeRoutes`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_API_KEY,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters'
      },
      body: JSON.stringify({
        origin: {
          location: {
            latLng: {
              latitude: point.startLat,
              longitude: point.startLng
            }
          }
        },
        destination: {
          location: {
            latLng: {
              latitude: point.endLat,
              longitude: point.endLng
            }
          }
        },
        travelMode: 'DRIVE',
        routingPreference: 'TRAFFIC_AWARE', // ← KEY: Use real-time traffic
        departureTime: new Date().toISOString()
      })
    }
  );

  const data = await response.json();
  const route = data.routes[0];
  
  // Calculate actual speed
  const durationSeconds = parseInt(route.duration.replace('s', ''));
  const distanceMeters = route.distanceMeters;
  const actualSpeedMs = distanceMeters / durationSeconds;
  const actualSpeedKmh = actualSpeedMs * 3.6;
  
  return {
    timestamp: new Date(),
    streetName: point.streetName,
    distance: distanceMeters,
    duration: durationSeconds,
    actualSpeed: actualSpeedKmh,
    speedLimit: point.speedLimit,
    congestion: ((point.speedLimit - actualSpeedKmh) / point.speedLimit) * 100
  };
}
```

### **Step 3: Calculate Vehicle Density**
```typescript
function calculateVehicleDensity(
  trafficData: TrafficData,
  lanes: number
): VehicleDensity {
  
  // Constants
  const AVG_CAR_LENGTH = 4.5; // meters
  const AVG_TRUCK_LENGTH = 12; // meters
  const CAR_PERCENTAGE = 0.85; // 85% cars, 15% trucks
  
  // Calculate average vehicle length
  const avgVehicleLength = 
    (AVG_CAR_LENGTH * CAR_PERCENTAGE) + 
    (AVG_TRUCK_LENGTH * (1 - CAR_PERCENTAGE));
  
  // Calculate safe following distance based on speed
  // Rule: 1 second following distance per 10 km/h
  const followingDistance = (trafficData.actualSpeed / 10) * 
    (trafficData.actualSpeed / 3.6); // Convert to meters
  
  // Total space per vehicle
  const spacePerVehicle = avgVehicleLength + followingDistance;
  
  // Vehicles per lane
  const vehiclesPerLane = trafficData.distance / spacePerVehicle;
  
  // Total vehicles (all lanes)
  const totalVehicles = vehiclesPerLane * lanes;
  
  // Density (vehicles per meter)
  const density = totalVehicles / trafficData.distance;
  
  return {
    totalVehicles: Math.round(totalVehicles),
    vehiclesPerLane: Math.round(vehiclesPerLane),
    density: density,
    spacePerVehicle: spacePerVehicle,
    congestionLevel: getCongestionLevel(trafficData.congestion)
  };
}

function getCongestionLevel(congestionPercent: number): string {
  if (congestionPercent < 20) return 'free-flow';
  if (congestionPercent < 40) return 'light';
  if (congestionPercent < 60) return 'moderate';
  if (congestionPercent < 80) return 'heavy';
  return 'severe';
}
```

### **Step 4: Time-of-Day Analysis**
```typescript
interface TrafficPattern {
  hour: number;
  dayOfWeek: number;
  samples: TrafficData[];
  avgSpeed: number;
  avgCongestion: number;
  vehicleDensity: VehicleDensity;
}

async function buildTrafficPattern(
  point: SamplePoint,
  samplingSchedule: SamplingSchedule
): Promise<TrafficPattern[]> {
  
  const patterns: TrafficPattern[] = [];
  
  // Sample at different times
  for (const schedule of samplingSchedule) {
    const samples: TrafficData[] = [];
    
    // Take multiple samples (for accuracy)
    for (let i = 0; i < 3; i++) {
      const data = await measureActualSpeed(point);
      samples.push(data);
      await sleep(60000); // Wait 1 minute between samples
    }
    
    // Calculate averages
    const avgSpeed = samples.reduce((sum, s) => sum + s.actualSpeed, 0) / samples.length;
    const avgCongestion = samples.reduce((sum, s) => sum + s.congestion, 0) / samples.length;
    
    patterns.push({
      hour: schedule.hour,
      dayOfWeek: schedule.dayOfWeek,
      samples: samples,
      avgSpeed: avgSpeed,
      avgCongestion: avgCongestion,
      vehicleDensity: calculateVehicleDensity(samples[0], point.lanes)
    });
  }
  
  return patterns;
}
```

---

## 📊 **Database Schema:**

```sql
-- Traffic measurements table
CREATE TABLE traffic_measurements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  street_name VARCHAR(255) NOT NULL,
  start_lat DECIMAL(10, 7),
  start_lng DECIMAL(10, 7),
  end_lat DECIMAL(10, 7),
  end_lng DECIMAL(10, 7),
  
  -- Measurement data
  measured_at TIMESTAMPTZ NOT NULL,
  distance_meters DECIMAL(8, 2),
  duration_seconds INTEGER,
  actual_speed_kmh DECIMAL(5, 2),
  speed_limit_kmh INTEGER,
  congestion_percent DECIMAL(5, 2),
  
  -- Street characteristics
  lanes INTEGER,
  direction VARCHAR(20),
  
  -- Calculated metrics
  estimated_vehicles INTEGER,
  vehicle_density DECIMAL(8, 6),
  congestion_level VARCHAR(20),
  
  -- Metadata
  data_source VARCHAR(50) DEFAULT 'google_directions',
  confidence VARCHAR(20),
  
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_traffic_measurements_street 
ON traffic_measurements(street_name, measured_at);

CREATE INDEX idx_traffic_measurements_time 
ON traffic_measurements(EXTRACT(HOUR FROM measured_at), EXTRACT(DOW FROM measured_at));

-- Traffic patterns (aggregated)
CREATE TABLE traffic_patterns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  street_name VARCHAR(255) NOT NULL,
  hour_of_day INTEGER, -- 0-23
  day_of_week INTEGER, -- 0-6 (Sunday=0)
  
  -- Aggregated data
  avg_speed_kmh DECIMAL(5, 2),
  avg_congestion_percent DECIMAL(5, 2),
  avg_vehicle_density DECIMAL(8, 6),
  congestion_level VARCHAR(20),
  
  -- Statistics
  sample_count INTEGER,
  std_deviation DECIMAL(5, 2),
  confidence VARCHAR(20),
  
  -- Time range
  data_from TIMESTAMPTZ,
  data_to TIMESTAMPTZ,
  
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_traffic_patterns_unique 
ON traffic_patterns(street_name, hour_of_day, day_of_week);
```

---

## 🎯 **Use Cases:**

### **1. Improve Bus Time Estimates**
```typescript
// When calculating bus arrival time:
function estimateBusArrival(
  currentStop: Stop,
  nextStop: Stop,
  route: Route
): EstimatedArrival {
  
  // Get current traffic conditions
  const traffic = await getCurrentTraffic(currentStop.street);
  
  // Adjust speed based on traffic
  const baseSpeed = route.averageSpeed;
  const trafficFactor = 1 - (traffic.congestion / 100);
  const adjustedSpeed = baseSpeed * trafficFactor;
  
  // Calculate time
  const distance = calculateDistance(currentStop, nextStop);
  const estimatedTime = distance / adjustedSpeed;
  
  return {
    time: estimatedTime,
    confidence: traffic.confidence,
    trafficLevel: traffic.congestionLevel,
    delay: estimatedTime - (distance / baseSpeed)
  };
}
```

### **2. Validate Time Interpolation**
```typescript
// Check if our interpolated times match traffic patterns
function validateInterpolation(
  stop: Stop,
  estimatedTime: Time,
  route: Route
): ValidationResult {
  
  // Get traffic pattern for this time
  const hour = estimatedTime.getHours();
  const dayOfWeek = estimatedTime.getDay();
  
  const pattern = await getTrafficPattern(
    stop.street,
    hour,
    dayOfWeek
  );
  
  // Calculate expected speed based on traffic
  const expectedSpeed = stop.speedLimit * (1 - pattern.avgCongestion / 100);
  
  // Compare with our interpolated speed
  const ourSpeed = calculateSpeedFromInterpolation(stop, route);
  
  const difference = Math.abs(expectedSpeed - ourSpeed);
  const isValid = difference < (expectedSpeed * 0.2); // Within 20%
  
  return {
    isValid,
    expectedSpeed,
    ourSpeed,
    difference,
    trafficPattern: pattern
  };
}
```

### **3. Alert System**
```typescript
// Alert when traffic is unusually bad
function checkTrafficAlerts(street: Street): Alert[] {
  const alerts: Alert[] = [];
  
  const current = await getCurrentTraffic(street.name);
  const historical = await getHistoricalPattern(
    street.name,
    new Date().getHours(),
    new Date().getDay()
  );
  
  // Compare current vs historical
  const deviation = current.congestion - historical.avgCongestion;
  
  if (deviation > 30) {
    alerts.push({
      type: 'severe_congestion',
      street: street.name,
      message: `Traffic is ${deviation.toFixed(0)}% worse than usual`,
      impact: 'Bus delays expected',
      recommendation: 'Consider alternative routes'
    });
  }
  
  return alerts;
}
```

### **4. Cross-Validation with Google Places**
```typescript
// Validate our traffic data with Google Places busy times
function crossValidateWithGooglePlaces(
  street: Street,
  nearbyPlaces: GooglePlace[]
): CorrelationResult {
  
  const ourTraffic = await getTrafficPattern(street.name);
  const googleBusy = nearbyPlaces.map(p => p.popularTimes);
  
  // Calculate correlation
  const correlation = calculateCorrelation(
    ourTraffic.map(t => t.avgCongestion),
    googleBusy.map(b => b.busyPercent)
  );
  
  return {
    correlation: correlation,
    confidence: correlation > 0.7 ? 'high' : correlation > 0.5 ? 'medium' : 'low',
    validated: correlation > 0.6,
    insights: generateInsights(ourTraffic, googleBusy)
  };
}
```

---

## 📈 **Benefits:**

### **1. Accurate Bus Times**
- ✅ Real-time traffic adjustment
- ✅ Historical pattern learning
- ✅ Predictive delays

### **2. Traffic Intelligence**
- ✅ Vehicle density estimates
- ✅ Congestion patterns
- ✅ Peak hour identification

### **3. Data Validation**
- ✅ Cross-check with Google Places
- ✅ Validate time interpolation
- ✅ Confidence scoring

### **4. User Value**
- ✅ "Heavy traffic - expect 5 min delay"
- ✅ "Best time to travel: 10 AM"
- ✅ "Current congestion: 75%"

---

## 🚀 **Implementation Priority:**

### **Phase 1: Proof of Concept** (1 week)
- Sample 10 high-traffic streets
- Measure at 3 times per day
- Calculate basic metrics
- Validate with Google Places

### **Phase 2: Scale Up** (2 weeks)
- Sample all major streets
- Hourly measurements
- Build pattern database
- Integrate with bus times

### **Phase 3: Real-Time** (1 month)
- Live traffic monitoring
- Automatic alerts
- Predictive modeling
- User-facing features

---

## 💡 **This is GENIUS Because:**

1. ✅ **Uses existing data** (street info we already have)
2. ✅ **Leverages Google** (their traffic is already accurate)
3. ✅ **Provides new insights** (vehicle density, patterns)
4. ✅ **Validates our work** (cross-check time estimates)
5. ✅ **Adds user value** (real-time traffic info)
6. ✅ **Scalable** (automated sampling)
7. ✅ **Cost-effective** (Google API is free tier friendly)

**This transforms us from a bus stop database into a comprehensive urban traffic intelligence platform!** 🎯

