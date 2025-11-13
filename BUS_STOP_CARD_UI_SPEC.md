# 🚏 Enhanced Bus Stop Card UI Specification

**Date:** November 12, 2025, 1:52 PM  
**Purpose:** Display comprehensive stop data including validation, estimation, and infrastructure details

---

## 📊 **Data to Display:**

### **1. Basic Stop Information**
```typescript
{
  tm_ref: "SLM 28",
  street_name: "Agata",
  locality: "Sliema",
  lat: 35.9096013,
  lng: 14.5009793
}
```

### **2. Stop Classification**
```typescript
{
  stop_type: "secondary",           // major | secondary
  has_timetable: false,             // true | false
  is_request_stop: false            // true | false
}
```

### **3. Route Information**
```typescript
{
  bus_routes: ["21", "110"],
  routes_last_updated: "2025-11-12 12:23:27",
  data_source: "Transport Malta Website"
}
```

### **4. Infrastructure (from OSM)**
```typescript
{
  road_lanes: 1,                    // Number of lanes
  road_oneway: true,                // One-way street
  road_oneway_direction: "forward", // Direction
  road_maxspeed: 30,                // Speed limit (km/h)
  pavement_width_m: 2.5,            // Sidewalk width
  wheelchair_accessible: "yes",     // Accessibility
  infrastructure_source: "osm",     // Data source
  infrastructure_updated_at: "2025-11-12"
}
```

### **5. Timetable Data**
```typescript
{
  route: "21",
  direction: "inbound",
  times: [
    {
      time: "11:01:24",
      is_estimated: true,
      confidence: "high",
      warnings: [],
      based_on: {
        previous: "Ferries 1 (2578)",
        next: "Savoy (1166)"
      }
    }
  ]
}
```

---

## 🎨 **UI Component Design:**

### **Card Layout:**

```
┌─────────────────────────────────────────────────────────────┐
│ 🚏 Agata                                    [⭐ Favorite]   │
│ SLM 28 • Sliema                            [📍 Navigate]   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ ⚠️ SECONDARY STOP                                           │
│ Times are estimated based on nearby major stops             │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│ 🚌 ROUTES (2)                                               │
│                                                              │
│ Route 21 → Sliema Ferries (Inbound only)                   │
│   11:01* ✓  11:21* ✓  11:41* ✓  12:01* ✓                  │
│   * Estimated (±30s) • High confidence                      │
│   Based on: Ferries 1 → Agata → Savoy                      │
│                                                              │
│ Route 110 → Pembroke P&R                                    │
│   Times not available                                        │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│ 🛣️ STREET INFORMATION                                       │
│                                                              │
│ ⚠️ ONE-WAY STREET (1 lane)                                  │
│ Direction: Uphill from Sliema Ferries                       │
│ Speed Limit: 30 km/h                                        │
│ Sidewalk: 2.5m wide                                         │
│ ♿ Wheelchair Accessible                                     │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│ ℹ️ DATA VALIDATION                                          │
│                                                              │
│ ✅ Routes verified: Transport Malta Website                │
│ ✅ Infrastructure: OpenStreetMap                            │
│ ✅ Times calculated: Speed interpolation                    │
│ ✅ Last updated: Nov 12, 2025 12:23 PM                     │
│                                                              │
│ [📊 View Detailed Analysis] [🐛 Report Issue]              │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 **Component Sections:**

### **Section 1: Header**
```tsx
<div className="stop-header">
  <div className="stop-title">
    <span className="icon">🚏</span>
    <h2>{street_name}</h2>
    <button className="favorite">⭐</button>
  </div>
  <div className="stop-subtitle">
    <span className="tm-ref">{tm_ref}</span>
    <span className="separator">•</span>
    <span className="locality">{locality}</span>
    <button className="navigate">📍 Navigate</button>
  </div>
</div>
```

### **Section 2: Stop Type Badge**
```tsx
{stop_type === 'secondary' && (
  <div className="alert alert-warning">
    <strong>⚠️ SECONDARY STOP</strong>
    <p>Times are estimated based on nearby major stops</p>
  </div>
)}
```

### **Section 3: Routes & Timetables**
```tsx
<div className="routes-section">
  <h3>🚌 ROUTES ({bus_routes.length})</h3>
  
  {bus_routes.map(route => (
    <div key={route} className="route-card">
      <div className="route-header">
        <span className="route-number">{route}</span>
        <span className="route-destination">→ {destination}</span>
        {direction_only && (
          <span className="badge">{direction} only</span>
        )}
      </div>
      
      <div className="timetable">
        {times.map(time => (
          <span className={`time ${time.is_estimated ? 'estimated' : 'exact'}`}>
            {time.time}
            {time.is_estimated && '*'}
            {time.confidence === 'high' && ' ✓'}
          </span>
        ))}
      </div>
      
      {is_estimated && (
        <div className="estimation-info">
          <small>
            * Estimated (±{confidence_margin}) • {confidence} confidence
            <br />
            Based on: {previous_stop} → {this_stop} → {next_stop}
          </small>
        </div>
      )}
    </div>
  ))}
</div>
```

### **Section 4: Street Information**
```tsx
<div className="street-info">
  <h3>🛣️ STREET INFORMATION</h3>
  
  {road_oneway && (
    <div className="oneway-badge">
      <strong>⚠️ ONE-WAY STREET ({road_lanes} lane{road_lanes > 1 ? 's' : ''})</strong>
      {road_oneway_direction && (
        <p>Direction: {formatDirection(road_oneway_direction)}</p>
      )}
    </div>
  )}
  
  <div className="info-grid">
    <div className="info-item">
      <span className="label">Speed Limit:</span>
      <span className="value">{road_maxspeed} km/h</span>
    </div>
    <div className="info-item">
      <span className="label">Sidewalk:</span>
      <span className="value">{pavement_width_m}m wide</span>
    </div>
    <div className="info-item">
      <span className="label">Accessibility:</span>
      <span className="value">
        {wheelchair_accessible === 'yes' ? '♿ Accessible' : '⚠️ Limited'}
      </span>
    </div>
  </div>
</div>
```

### **Section 5: Data Validation**
```tsx
<div className="validation-section">
  <h3>ℹ️ DATA VALIDATION</h3>
  
  <div className="validation-checks">
    <div className="check">
      <span className="icon">✅</span>
      <span>Routes verified: Transport Malta Website</span>
    </div>
    <div className="check">
      <span className="icon">✅</span>
      <span>Infrastructure: OpenStreetMap</span>
    </div>
    <div className="check">
      <span className="icon">✅</span>
      <span>Times calculated: Speed interpolation</span>
    </div>
    <div className="check">
      <span className="icon">✅</span>
      <span>Last updated: {formatDate(routes_last_updated)}</span>
    </div>
  </div>
  
  <div className="actions">
    <button className="btn-secondary">📊 View Detailed Analysis</button>
    <button className="btn-secondary">🐛 Report Issue</button>
  </div>
</div>
```

---

## 📱 **Responsive Design:**

### **Desktop (>768px):**
- Full card with all sections
- Side-by-side layout for info grids
- Expanded timetables

### **Mobile (<768px):**
- Stacked layout
- Collapsible sections
- Compact timetable (show next 3 times)

---

## 🎨 **Color Coding:**

### **Stop Types:**
```css
.stop-type-major {
  background: #10b981; /* Green */
  color: white;
}

.stop-type-secondary {
  background: #f59e0b; /* Amber */
  color: white;
}
```

### **Confidence Levels:**
```css
.confidence-high {
  color: #10b981; /* Green */
}

.confidence-medium {
  color: #f59e0b; /* Amber */
}

.confidence-low {
  color: #ef4444; /* Red */
}
```

### **One-Way Indicator:**
```css
.oneway-badge {
  background: #fef3c7; /* Light yellow */
  border-left: 4px solid #f59e0b; /* Amber */
  padding: 12px;
}
```

---

## 🔍 **Interactive Features:**

### **1. Expandable Sections:**
```tsx
<Accordion>
  <AccordionItem title="🚌 Routes & Timetables" defaultOpen>
    {/* Route content */}
  </AccordionItem>
  
  <AccordionItem title="🛣️ Street Information">
    {/* Street info */}
  </AccordionItem>
  
  <AccordionItem title="ℹ️ Data Validation">
    {/* Validation info */}
  </AccordionItem>
</Accordion>
```

### **2. Detailed Analysis Modal:**
```tsx
<Modal title="Detailed Analysis: Agata (SLM 28)">
  <Tabs>
    <Tab title="Time Calculation">
      {/* Show interpolation math */}
    </Tab>
    <Tab title="Route Geometry">
      {/* Show map with route path */}
    </Tab>
    <Tab title="Data Sources">
      {/* Show all data sources and timestamps */}
    </Tab>
    <Tab title="Validation Checks">
      {/* Show all sanity checks and results */}
    </Tab>
  </Tabs>
</Modal>
```

### **3. Real-Time Updates:**
```tsx
{isLiveTracking && (
  <div className="live-badge">
    <span className="pulse">🔴</span>
    <span>Live tracking available</span>
  </div>
)}
```

---

## 📊 **Example: Agata Stop Card**

```tsx
<BusStopCard
  stop={{
    tm_ref: "SLM 28",
    street_name: "Agata",
    locality: "Sliema",
    stop_type: "secondary",
    has_timetable: false,
    bus_routes: ["21", "110"],
    road_lanes: 1,
    road_oneway: true,
    road_oneway_direction: "forward",
    road_maxspeed: 30,
    routes_last_updated: "2025-11-12T12:23:27Z"
  }}
  timetables={[
    {
      route: "21",
      direction: "inbound",
      times: [
        {
          time: "11:01:24",
          is_estimated: true,
          confidence: "high",
          based_on: {
            previous: "Ferries 1",
            next: "Savoy"
          }
        }
      ]
    }
  ]}
/>
```

---

## ✅ **Benefits:**

1. **✅ Transparency:** Users see exactly how data was calculated
2. **✅ Confidence:** Clear indicators of data quality
3. **✅ Context:** Street information helps users understand the stop
4. **✅ Validation:** Shows data sources and verification
5. **✅ Actionable:** Users can report issues or view details

---

## 🚀 **Implementation Priority:**

1. **Phase 1:** Basic card with routes and times
2. **Phase 2:** Add stop type badges and estimation info
3. **Phase 3:** Add street information section
4. **Phase 4:** Add data validation section
5. **Phase 5:** Add detailed analysis modal

**This UI will make our data quality and methodology completely transparent to users!** 🎯

