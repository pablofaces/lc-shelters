# 📊 VISION ANALYSIS - PART 3: PHASED DEVELOPMENT ROADMAP

---

## **STRATEGIC APPROACH: HYBRID MODEL**

Given the analysis, I recommend a **phased hybrid approach** that:
1. Enhances current rule-based system immediately
2. Collects data in parallel
3. Gradually introduces ML components
4. Maintains fallback mechanisms throughout

This avoids the "all-or-nothing" risk of pure ML while moving toward the vision.

---

## **PHASE 0: IMMEDIATE WINS (Week 1-2)**
**Goal:** Maximize current system without new data collection

### **Actions:**

#### **1. Complete OSM Enrichment** [READY NOW]
```bash
npx tsx batch_enrich_all_stops.ts
```
**Impact:** 
- Coverage: 0.4% → 100%
- Confidence: 57% → 75%
- Cost: Free
- Time: 2-48 hours

#### **2. Add Real Passenger Data**
**Source:** Transport Malta API or CSV  
**Impact:** Better validation, +5% accuracy  
**Effort:** 1-2 days

#### **3. Enhance Temporal Patterns**
**Add:**
- Day-of-week multipliers (weekday vs weekend)
- Time-of-day patterns (morning/afternoon/evening/night)
- Public holiday flags

**Implementation:**
```typescript
const temporalMultipliers = {
  weekday: {
    morning: 1.2,    // 7-10am
    midday: 0.9,     // 10am-4pm
    evening: 1.3,    // 4-7pm
    night: 0.4       // 7pm-7am
  },
  weekend: {
    morning: 0.8,
    midday: 1.1,
    evening: 1.0,
    night: 0.5
  }
};
```

**Effort:** 2-3 days  
**Impact:** +10% accuracy for time-sensitive use cases

---

**PHASE 0 DELIVERABLES:**
- ✅ All stops OSM-enriched
- ✅ Real passenger data integrated
- ✅ Basic temporal patterns
- ✅ Improved confidence scores (75% average)

**Timeline:** 2 weeks  
**Cost:** €0 (internal time only)  
**Risk:** Low

---

## **PHASE 1: DATA FOUNDATION (Month 1-2)**
**Goal:** Collect minimum viable training data

### **Track A: Physical Count Collection**

#### **1.1 Stop Selection Strategy**
Select 50-100 representative stops covering:
- **Road types:** Highway (5), Arterial (15), Collector (20), Local (30), Residential (30)
- **Localities:** Tourist (20), Residential (40), Commercial (20), Mixed (20)
- **Traffic levels:** High (20), Medium (40), Low (40)
- **Infrastructure:** With/without sidewalks, lighting, POIs

#### **1.2 Counting Methodology**
**Recommended:** Video analysis with AI counting

**Vendors:**
- Viso.ai
- Camio
- Custom solution (OpenCV + YOLO)

**Setup:**
1. Install cameras at 50 stops
2. Record 24/7 for 2 weeks
3. AI counts pedestrians + vehicles per hour
4. Manual validation of 10% samples

**Cost Breakdown:**
- Camera rental: €50/stop × 50 = €2,500
- AI processing: €100/stop = €5,000
- Setup/retrieval: €2,000
- **Total: €9,500**

#### **1.3 Data Structure**
```sql
CREATE TABLE physical_counts (
  id UUID PRIMARY KEY,
  stop_id UUID REFERENCES bus_stop_refs(id),
  timestamp TIMESTAMPTZ,
  hour INTEGER,
  day_of_week INTEGER,
  pedestrian_count INTEGER,
  vehicular_count INTEGER,
  weather_condition TEXT,
  is_holiday BOOLEAN,
  notes TEXT
);
```

### **Track B: Events Calendar**

#### **1.4 Event Data Collection**
**Sources:**
- VisitMalta API/scraper
- Local council websites
- Sports fixtures
- Religious calendar

**Schema:**
```sql
CREATE TABLE events (
  id UUID PRIMARY KEY,
  name TEXT,
  location GEOGRAPHY(POINT),
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  expected_attendance INTEGER,
  event_type TEXT,
  affected_radius_meters INTEGER
);
```

**Effort:** 1 week development + ongoing updates  
**Cost:** €2,000 (development)

### **Track C: Pavement Measurements (High-Value Stops)**

#### **1.5 Manual Survey**
Survey 100 highest-traffic stops:
- Pavement width (meters)
- Obstacles (poles, trees, bins)
- Effective width
- Surface condition

**Cost:** €30/stop × 100 = €3,000  
**Duration:** 2 weeks

---

**PHASE 1 DELIVERABLES:**
- ✅ 50-100 stops with 2 weeks of hourly counts
- ✅ Events calendar (historical + future)
- ✅ 100 stops with pavement measurements
- ✅ Validation dataset for model training

**Timeline:** 2 months  
**Cost:** €14,500  
**Risk:** Medium (vendor reliability, weather)

---

## **PHASE 2: FEATURE ENGINEERING & BASELINE ML (Month 3-4)**
**Goal:** Build and validate first ML model

### **2.1 Feature Engineering Pipeline**

#### **Temporal Features:**
```python
# Hour of day (cyclic encoding)
hour_sin = np.sin(2 * np.pi * hour / 24)
hour_cos = np.cos(2 * np.pi * hour / 24)

# Day of week (cyclic encoding)
dow_sin = np.sin(2 * np.pi * day_of_week / 7)
dow_cos = np.cos(2 * np.pi * day_of_week / 7)

# Event proximity
event_impact = sum(
  event.attendance * exp(-distance / event.radius)
  for event in nearby_events
)
```

#### **Spatial Features:**
```python
# POI density (multiple radii)
poi_density_50m = count_pois(stop, radius=50) / (pi * 50^2)
poi_density_250m = count_pois(stop, radius=250) / (pi * 250^2)

# Network centrality (from OSM)
betweenness = calculate_betweenness(stop, street_network)
closeness = calculate_closeness(stop, street_network)

# Land use mix
land_use_entropy = -sum(p * log(p) for p in land_use_proportions)
```

#### **Capacity Features:**
```python
# Pavement capacity (Fruin LOS)
capacity_persons_per_hour = pavement_width * 2000  # Fruin formula

# Capacity utilization
utilization = predicted_flow / capacity
```

### **2.2 Model Development**

#### **Baseline: XGBoost**
```python
from xgboost import XGBRegressor

# Separate models for pedestrian and vehicular
ped_model = XGBRegressor(
  n_estimators=500,
  max_depth=6,
  learning_rate=0.05,
  subsample=0.8,
  colsample_bytree=0.8
)

veh_model = XGBRegressor(
  n_estimators=500,
  max_depth=8,
  learning_rate=0.05
)

# Train
ped_model.fit(X_train, y_ped_train)
veh_model.fit(X_train, y_veh_train)
```

#### **Calibration:**
```python
# Scale predictions to match physical counts
scaling_factor = physical_counts.mean() / predictions.mean()
calibrated_predictions = predictions * scaling_factor

# Bias correction per road type
bias_correction = {
  'highway': 1.15,
  'arterial': 1.05,
  'collector': 0.95,
  'local': 0.90
}
```

#### **Validation:**
```python
from sklearn.metrics import mean_absolute_error, r2_score

# Cross-validation
cv_scores = cross_val_score(
  model, X, y, 
  cv=5, 
  scoring='neg_mean_absolute_error'
)

# Test set evaluation
mae = mean_absolute_error(y_test, y_pred)
r2 = r2_score(y_test, y_pred)

print(f"MAE: {mae:.2f} pedestrians/hour")
print(f"R²: {r2:.3f}")
```

### **2.3 Hybrid Fallback System**

```python
def predict_flow(stop, hour, use_ml=True):
  """
  Hybrid prediction with fallback
  """
  # Try ML model first
  if use_ml and has_sufficient_features(stop):
    try:
      prediction = ml_model.predict(features)
      confidence = calculate_confidence(features)
      
      if confidence > 0.6:
        return prediction, confidence, 'ml'
    except Exception as e:
      log_error(e)
  
  # Fallback to rule-based
  prediction = rule_based_calculation(stop, hour)
  confidence = 0.5
  return prediction, confidence, 'rule_based'
```

---

**PHASE 2 DELIVERABLES:**
- ✅ Feature engineering pipeline (50+ features)
- ✅ XGBoost baseline model (pedestrian + vehicular)
- ✅ Calibration system
- ✅ Validation metrics (MAE, R², confidence intervals)
- ✅ Hybrid fallback system
- ✅ Model performance report

**Timeline:** 2 months  
**Cost:** €15,000 (1 data scientist, 2 months)  
**Risk:** Medium (model performance uncertainty)

---

## **PHASE 3: PRODUCTION DEPLOYMENT (Month 5-6)**
**Goal:** Deploy ML predictions to production

### **3.1 Prediction Pipeline**

#### **Batch Prediction System:**
```python
# Daily batch job
def generate_daily_predictions():
  """
  Generate hourly predictions for all stops for next 7 days
  """
  stops = fetch_all_stops()
  dates = get_next_7_days()
  
  predictions = []
  for stop in stops:
    for date in dates:
      for hour in range(24):
        features = engineer_features(stop, date, hour)
        ped_flow = ped_model.predict(features)
        veh_flow = veh_model.predict(features)
        confidence = calculate_confidence(features)
        
        predictions.append({
          'stop_id': stop.id,
          'timestamp': datetime(date, hour),
          'pedestrian_flow': ped_flow,
          'vehicular_flow': veh_flow,
          'confidence': confidence
        })
  
  # Bulk insert to database
  insert_predictions(predictions)
```

#### **Database Schema:**
```sql
CREATE TABLE flow_predictions (
  id UUID PRIMARY KEY,
  stop_id UUID REFERENCES bus_stop_refs(id),
  timestamp TIMESTAMPTZ,
  pedestrian_flow INTEGER,
  vehicular_flow INTEGER,
  confidence FLOAT,
  model_version TEXT,
  created_at TIMESTAMPTZ,
  
  INDEX idx_stop_time (stop_id, timestamp),
  INDEX idx_timestamp (timestamp)
);

-- Partition by month for performance
CREATE TABLE flow_predictions_2025_11 
  PARTITION OF flow_predictions
  FOR VALUES FROM ('2025-11-01') TO ('2025-12-01');
```

### **3.2 API Layer**

```typescript
// New API endpoint
export async function getFlowPredictions(
  stopId: string,
  startTime: Date,
  endTime: Date
) {
  const { data, error } = await supabase
    .from('flow_predictions')
    .select('*')
    .eq('stop_id', stopId)
    .gte('timestamp', startTime.toISOString())
    .lte('timestamp', endTime.toISOString())
    .order('timestamp');
  
  return data;
}

// Aggregate to daily
export async function getDailyImpressions(
  stopId: string,
  date: Date
) {
  const hourly = await getFlowPredictions(
    stopId,
    startOfDay(date),
    endOfDay(date)
  );
  
  return {
    total_pedestrian: sum(hourly.map(h => h.pedestrian_flow)),
    total_vehicular: sum(hourly.map(h => h.vehicular_flow)),
    peak_hour: maxBy(hourly, 'pedestrian_flow').timestamp,
    avg_confidence: mean(hourly.map(h => h.confidence))
  };
}
```

### **3.3 UI Integration**

```typescript
// Update ImpressionBadge to show hourly data
export function ImpressionBadgeEnhanced({ stopId, date }) {
  const { data: hourlyData } = useQuery({
    queryKey: ['hourly-flows', stopId, date],
    queryFn: () => getFlowPredictions(stopId, date, date)
  });
  
  return (
    <div>
      <div className="text-2xl font-bold">
        {hourlyData.total_impressions.toLocaleString()} impressions/day
      </div>
      
      {/* Hourly chart */}
      <LineChart data={hourlyData} />
      
      {/* Peak hours */}
      <div>
        Peak: {hourlyData.peak_hour}:00 
        ({hourlyData.peak_flow.toLocaleString()} people/hour)
      </div>
    </div>
  );
}
```

### **3.4 Monitoring Dashboard**

```typescript
// Admin dashboard for model monitoring
export function ModelMonitoringDashboard() {
  const { data: metrics } = useQuery({
    queryKey: ['model-metrics'],
    queryFn: fetchModelMetrics
  });
  
  return (
    <div>
      <h2>Model Performance</h2>
      
      {/* Accuracy metrics */}
      <MetricCard title="MAE" value={metrics.mae} unit="ped/hour" />
      <MetricCard title="R²" value={metrics.r2} />
      
      {/* Prediction vs actual */}
      <ScatterPlot 
        predicted={metrics.predictions}
        actual={metrics.actuals}
      />
      
      {/* Feature importance */}
      <BarChart 
        data={metrics.feature_importance}
        title="Top 10 Features"
      />
      
      {/* Alerts */}
      {metrics.drift_detected && (
        <Alert severity="warning">
          Model drift detected. Consider retraining.
        </Alert>
      )}
    </div>
  );
}
```

---

**PHASE 3 DELIVERABLES:**
- ✅ Batch prediction pipeline (daily job)
- ✅ Predictions database (partitioned)
- ✅ API endpoints (hourly + daily)
- ✅ UI components (charts, peak analysis)
- ✅ Monitoring dashboard
- ✅ Alerting system

**Timeline:** 2 months  
**Cost:** €10,000 (1 developer, 2 months)  
**Risk:** Low (standard engineering)

---

## **PHASE 4: CONTINUOUS IMPROVEMENT (Month 7+)**
**Goal:** Refine model, expand coverage, add advanced features

### **4.1 Expand Physical Count Coverage**

**Target:** 200 total stops (100 new)  
**Method:** Rotating deployment (reuse cameras)  
**Cost:** €5,000 (incremental)  
**Benefit:** Better geographic coverage, seasonal variation

### **4.2 TomTom Traffic Integration**

**For:** Top 100 high-value stops  
**Cost:** €1,000/month subscription  
**Benefit:** Real vehicular counts, +10% accuracy

### **4.3 Model Enhancements**

#### **A. Ensemble Methods**
```python
# Combine multiple models
ensemble = VotingRegressor([
  ('xgb', xgb_model),
  ('lgbm', lgbm_model),
  ('rf', rf_model)
])
```

#### **B. Temporal Sequences (LSTM)**
```python
# For stops with strong temporal patterns
lstm_model = Sequential([
  LSTM(128, return_sequences=True),
  LSTM(64),
  Dense(24)  # Predict next 24 hours
])
```

#### **C. Graph Neural Network (GNN)**
```python
# Model inter-stop flow interactions
gnn = GraphConvolution(
  in_features=50,
  out_features=1,
  adjacency_matrix=street_network
)
```

### **4.4 Automated Retraining**

```python
# Monthly retraining pipeline
def automated_retraining():
  # Fetch new physical counts
  new_data = fetch_counts_since_last_training()
  
  # Combine with existing data
  full_dataset = combine_datasets(historical_data, new_data)
  
  # Retrain model
  new_model = train_model(full_dataset)
  
  # Validate on holdout set
  metrics = validate_model(new_model, holdout_set)
  
  # Deploy if better than current
  if metrics.mae < current_model.mae:
    deploy_model(new_model)
    notify_team("New model deployed with MAE: {metrics.mae}")
  else:
    notify_team("New model not better, keeping current")
```

---

**PHASE 4 DELIVERABLES:**
- ✅ 200 stops with physical counts
- ✅ TomTom integration (top 100 stops)
- ✅ Ensemble models
- ✅ Advanced models (LSTM, GNN)
- ✅ Automated retraining pipeline
- ✅ 85-90% accuracy (validated)

**Timeline:** Ongoing (3-6 months)  
**Cost:** €20,000 + €1,000/month  
**Risk:** Low (incremental improvements)

---

## **TOTAL INVESTMENT SUMMARY**

| Phase | Duration | Cost | Key Deliverables |
|-------|----------|------|------------------|
| **Phase 0** | 2 weeks | €0 | OSM enrichment, temporal patterns |
| **Phase 1** | 2 months | €14,500 | Physical counts (50 stops), events, pavement |
| **Phase 2** | 2 months | €15,000 | ML model, feature engineering, validation |
| **Phase 3** | 2 months | €10,000 | Production deployment, API, monitoring |
| **Phase 4** | 6 months | €20,000 + €1K/mo | Advanced models, expanded coverage |
| **TOTAL** | **12 months** | **€59,500 + €6K/yr** | **Full ML-based system** |

---

## **ROI ANALYSIS**

### **Business Value:**

**Current System:**
- Impressions: ~5,000-15,000/day per stop
- Confidence: 57-75%
- Accuracy: ~60-70%

**Target System (Phase 3+):**
- Impressions: Accurate hourly predictions
- Confidence: 85-90%
- Accuracy: 85-90% (validated)

**Impact:**
- **Better pricing:** Justify 20-30% premium with validated data
- **Client confidence:** Show hourly heatmaps, peak analysis
- **Campaign optimization:** Schedule ads for peak hours
- **Competitive advantage:** Most accurate in market

**Revenue Impact:**
- If managing 100 stops at €500/month average
- 20% price increase = €10,000/month = €120,000/year
- **ROI:** 200% in first year

---

**Continue to PART 4 for Implementation Recommendations & Decision Framework?**
