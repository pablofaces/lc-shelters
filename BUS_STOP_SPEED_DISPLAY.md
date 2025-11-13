# 🚌 Bus Speed Display in UI

**Date:** November 12, 2025, 1:55 PM  
**Purpose:** Show calculated bus speeds for transparency and validation

---

## 📊 **Speed Data Available:**

### **From Agata Example:**
```json
{
  "route": "21",
  "direction": "outbound",
  "calculated_speed_ms": 1.19,    // meters per second
  "calculated_speed_kmh": 4.28,   // kilometers per hour
  "distance_from_prev": 28.6,     // meters
  "distance_to_next": 42.9,       // meters
  "time_from_prev": 24,           // seconds
  "time_to_next": 36,             // seconds
  "confidence": "high"
}
```

---

## 🎨 **UI Display Options:**

### **Option 1: In Timetable Section (Compact)**

```
🚌 Route 21 → Sliema Ferries (Inbound only)
   11:01* ✓  11:21* ✓  11:41* ✓  12:01* ✓
   
   * Estimated (±30s) • High confidence
   📍 Based on: Ferries 1 → Agata → Savoy
   🚗 Assumed speed: 4.3 km/h (urban traffic)
```

### **Option 2: Detailed Info Card**

```
┌─────────────────────────────────────────────────────────┐
│ ⏱️ TIME ESTIMATION DETAILS                              │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ Route 21 - Agata Stop                                   │
│                                                          │
│ 📏 Distance:                                            │
│    From Ferries 1: 28.6 meters                          │
│    To Savoy: 42.9 meters                                │
│    Total segment: 71.5 meters                           │
│                                                          │
│ ⏱️ Time:                                                 │
│    From Ferries 1: 24 seconds                           │
│    To Savoy: 36 seconds                                 │
│    Total segment: 60 seconds                            │
│                                                          │
│ 🚗 Calculated Speed:                                    │
│    1.19 m/s (4.3 km/h)                                  │
│    ✅ Realistic for urban traffic                       │
│                                                          │
│ 📊 Speed Context:                                       │
│    Walking speed: ~5 km/h                               │
│    Urban bus (congested): 3-8 km/h                      │
│    Urban bus (normal): 15-25 km/h                       │
│    This segment: 4.3 km/h (heavy traffic)               │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### **Option 3: Visual Speed Indicator**

```tsx
<div className="speed-indicator">
  <div className="speed-value">
    <span className="number">4.3</span>
    <span className="unit">km/h</span>
  </div>
  
  <div className="speed-bar">
    <div className="speed-range walking">
      <span>🚶 Walking (5 km/h)</span>
    </div>
    <div className="speed-range congested active">
      <span>🚌 Heavy Traffic (3-8 km/h)</span>
      <div className="marker" style="left: 27%">📍 4.3 km/h</div>
    </div>
    <div className="speed-range normal">
      <span>🚌 Normal Traffic (15-25 km/h)</span>
    </div>
  </div>
  
  <div className="speed-note">
    ℹ️ Speed calculated from official timetables between major stops
  </div>
</div>
```

### **Option 4: Comparison Table**

```
┌─────────────────────────────────────────────────────────┐
│ 📊 SPEED ANALYSIS                                       │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ Segment: Ferries 1 → Agata → Savoy                     │
│                                                          │
│ ┌────────────────────┬──────────┬──────────┐           │
│ │ Metric             │ Value    │ Status   │           │
│ ├────────────────────┼──────────┼──────────┤           │
│ │ Distance           │ 71.5 m   │ ✓        │           │
│ │ Time               │ 60 sec   │ ✓        │           │
│ │ Calculated Speed   │ 4.3 km/h │ ✓        │           │
│ │ Expected Range     │ 3-8 km/h │ ✓ Match  │           │
│ │ Confidence         │ High     │ ✓        │           │
│ └────────────────────┴──────────┴──────────┘           │
│                                                          │
│ ✅ Speed is realistic for urban traffic conditions      │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 🎯 **Recommended: Combined Approach**

### **In Main Card (Always Visible):**

```tsx
<div className="route-card">
  <div className="route-header">
    <span className="route-number">21</span>
    <span className="route-destination">→ Sliema Ferries</span>
    <span className="badge">Inbound only</span>
  </div>
  
  <div className="timetable">
    <span className="time estimated">11:01* ✓</span>
    <span className="time estimated">11:21* ✓</span>
    <span className="time estimated">11:41* ✓</span>
  </div>
  
  <div className="estimation-info">
    <div className="info-row">
      <span className="icon">📍</span>
      <span>Based on: Ferries 1 → Agata → Savoy</span>
    </div>
    <div className="info-row">
      <span className="icon">🚗</span>
      <span>Speed: 4.3 km/h (heavy traffic)</span>
      <button className="btn-link" onClick={showSpeedDetails}>
        Details
      </button>
    </div>
    <div className="info-row">
      <span className="icon">✓</span>
      <span>High confidence (±30s)</span>
    </div>
  </div>
</div>
```

### **In Expandable Details:**

```tsx
<Accordion>
  <AccordionItem title="⏱️ Time Calculation Details">
    <div className="calculation-details">
      <h4>How we calculated the time:</h4>
      
      <div className="step">
        <div className="step-number">1</div>
        <div className="step-content">
          <strong>Measured distance between major stops</strong>
          <p>Ferries 1 to Savoy: 71.5 meters</p>
        </div>
      </div>
      
      <div className="step">
        <div className="step-number">2</div>
        <div className="step-content">
          <strong>Got official times from timetable</strong>
          <p>Ferries 1: 11:00 → Savoy: 11:01 (60 seconds)</p>
        </div>
      </div>
      
      <div className="step">
        <div className="step-number">3</div>
        <div className="step-content">
          <strong>Calculated average speed</strong>
          <p>71.5m ÷ 60s = 1.19 m/s (4.3 km/h)</p>
          <div className="speed-context">
            <div className="speed-bar">
              <div className="range walking">🚶 5 km/h</div>
              <div className="range congested active">
                🚌 3-8 km/h
                <span className="marker">📍 4.3</span>
              </div>
              <div className="range normal">🚌 15-25 km/h</div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="step">
        <div className="step-number">4</div>
        <div className="step-content">
          <strong>Applied to Agata stop</strong>
          <p>Distance from Ferries 1: 28.6m</p>
          <p>Time: 28.6m ÷ 1.19 m/s = 24 seconds</p>
          <p>Estimated arrival: 11:00 + 24s = 11:00:24</p>
        </div>
      </div>
      
      <div className="validation">
        <h5>✅ Validation Checks:</h5>
        <ul>
          <li>✓ Speed is realistic (4.3 km/h for heavy traffic)</li>
          <li>✓ Time is between major stops (11:00 < 11:00:24 < 11:01)</li>
          <li>✓ Distance makes sense (Agata is 40% of the way)</li>
          <li>✓ High confidence (all checks passed)</li>
        </ul>
      </div>
    </div>
  </AccordionItem>
</Accordion>
```

---

## 📊 **Speed Context Reference:**

### **Urban Bus Speeds (Malta):**

```typescript
const speedRanges = {
  walking: { min: 4, max: 6, label: "🚶 Walking pace" },
  heavyTraffic: { min: 3, max: 8, label: "🚌 Heavy traffic" },
  normalTraffic: { min: 15, max: 25, label: "🚌 Normal traffic" },
  highway: { min: 50, max: 80, label: "🛣️ Highway" }
};

function getSpeedContext(speedKmh: number): string {
  if (speedKmh < 3) return "⚠️ Unrealistically slow";
  if (speedKmh <= 8) return "🚌 Heavy traffic (typical for city center)";
  if (speedKmh <= 15) return "🚌 Moderate traffic";
  if (speedKmh <= 25) return "🚌 Normal urban traffic";
  if (speedKmh <= 40) return "🚌 Light traffic";
  if (speedKmh > 40) return "⚠️ Unrealistically fast for urban bus";
  return "Unknown";
}
```

---

## 🎨 **Visual Speed Indicator Component:**

```tsx
interface SpeedIndicatorProps {
  speedKmh: number;
  confidence: 'high' | 'medium' | 'low';
  segment: {
    from: string;
    to: string;
    distance: number;
    duration: number;
  };
}

export function SpeedIndicator({ speedKmh, confidence, segment }: SpeedIndicatorProps) {
  const context = getSpeedContext(speedKmh);
  const percentage = Math.min((speedKmh / 30) * 100, 100); // Scale to 30 km/h max
  
  return (
    <div className="speed-indicator">
      <div className="speed-header">
        <h4>🚗 Calculated Speed</h4>
        <span className={`badge confidence-${confidence}`}>
          {confidence} confidence
        </span>
      </div>
      
      <div className="speed-display">
        <div className="speed-value">
          <span className="number">{speedKmh.toFixed(1)}</span>
          <span className="unit">km/h</span>
        </div>
        <div className="speed-context">{context}</div>
      </div>
      
      <div className="speed-bar-container">
        <div className="speed-bar">
          <div 
            className="speed-fill" 
            style={{ width: `${percentage}%` }}
          />
          <div 
            className="speed-marker" 
            style={{ left: `${percentage}%` }}
          >
            📍
          </div>
        </div>
        <div className="speed-labels">
          <span>0</span>
          <span>5</span>
          <span>10</span>
          <span>15</span>
          <span>20</span>
          <span>25</span>
          <span>30+</span>
        </div>
      </div>
      
      <div className="speed-calculation">
        <small>
          {segment.distance.toFixed(0)}m ÷ {segment.duration}s = {speedKmh.toFixed(1)} km/h
          <br />
          Between {segment.from} and {segment.to}
        </small>
      </div>
    </div>
  );
}
```

---

## 📱 **Mobile-Friendly Version:**

```tsx
<div className="speed-chip">
  <span className="icon">🚗</span>
  <span className="value">4.3 km/h</span>
  <button className="info-btn" onClick={showDetails}>ℹ️</button>
</div>
```

---

## ✅ **Benefits of Showing Speed:**

1. **✅ Transparency:** Users understand how times are calculated
2. **✅ Validation:** Speed helps verify if estimation is realistic
3. **✅ Context:** Users know if it's heavy traffic or normal
4. **✅ Trust:** Shows we're using real physics, not guessing
5. **✅ Education:** Users learn about urban bus speeds

---

## 🎯 **Example: Full Agata Display**

```
🚏 Agata (SLM 28)
Sliema • Secondary Stop

🚌 Route 21 → Sliema Ferries (Inbound only)
   11:01* ✓  11:21* ✓  11:41* ✓  12:01* ✓
   
   📍 Based on: Ferries 1 → Agata → Savoy
   🚗 Speed: 4.3 km/h (heavy traffic) • High confidence
   ⏱️ Estimated ±30 seconds
   
   [📊 View Calculation Details]

───────────────────────────────────────────────

⏱️ TIME CALCULATION DETAILS

Distance: 71.5m between major stops
Time: 60 seconds (from timetable)
Speed: 4.3 km/h

Speed Context:
🚶 Walking: 5 km/h
🚌 Heavy traffic: 3-8 km/h  ← 📍 4.3 km/h
🚌 Normal traffic: 15-25 km/h

✅ Speed is realistic for urban center traffic
✅ All validation checks passed
```

**This makes the entire calculation process transparent and trustworthy!** 🎯

