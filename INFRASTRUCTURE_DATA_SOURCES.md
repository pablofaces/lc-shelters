# 🏗️ Infrastructure Data - What We Can Extract

**Date:** November 11, 2025  
**Purpose:** Comprehensive guide to extracting infrastructure data for bus stops

---

## 📊 **DATA SOURCES OVERVIEW**

| Source | Data Type | Cost | Accuracy | Coverage |
|--------|-----------|------|----------|----------|
| **OpenStreetMap** | Infrastructure | FREE | High | 90%+ |
| **Google Street View** | Visual/AI | ~$7/1000 | Medium | 95%+ |
| **GPT-4 Vision** | Photo Analysis | ~$0.01/photo | Medium | 100% |
| **Manual Survey** | Ground Truth | €50-100/stop | Very High | Custom |

---

## 🗺️ **1. OPENSTREETMAP DATA (FREE)**

### **✅ Currently Extracting:**
- ✅ `amenity` - Nearby facilities
- ✅ `shop` - Nearby shops
- ✅ `tourism` - Tourist attractions
- ✅ `leisure` - Parks, sports facilities
- ✅ `building` - Building types

### **🆕 PAVEMENT & SURFACE DATA:**

#### **A. Surface Material (`surface` tag)**

**Paved Surfaces:**
- `asphalt` - Asphalt concrete (most common)
- `concrete` - Concrete slabs
- `paving_stones` - Stone pavers/tiles
- `sett` - Cobblestones (hewn)
- `cobblestone` - Rough cobblestones
- `bricks` - Brick paving
- `metal` - Metal plates
- `wood` - Wooden planks

**Unpaved Surfaces:**
- `gravel` - Gravel/crushed stone
- `fine_gravel` - Fine gravel
- `pebblestone` - Pebbles
- `compacted` - Compacted earth
- `dirt` - Dirt/earth
- `earth` - Natural earth
- `grass` - Grass
- `sand` - Sand

**Query Example:**
```sql
-- Get surface data from OSM
SELECT 
  osm_id,
  tags->>'surface' as surface_type,
  tags->>'smoothness' as smoothness,
  tags->>'tracktype' as track_quality
FROM osm_ways
WHERE tags ? 'highway'
  AND ST_DWithin(geom, bus_stop_location, 50);
```

---

#### **B. Sidewalk/Footway Data**

**Width (`width` tag):**
- `width=2.5` - Width in meters
- `est_width=narrow` - Estimated: narrow/medium/wide

**Sidewalk Presence (`sidewalk` tag):**
- `both` - Sidewalks on both sides
- `left` - Sidewalk on left
- `right` - Sidewalk on right
- `no` - No sidewalk
- `separate` - Mapped separately

**Surface Quality (`smoothness` tag):**
- `excellent` - Smooth, suitable for all wheels
- `good` - Minor imperfections
- `intermediate` - Some irregularities
- `bad` - Rough surface
- `very_bad` - Very rough
- `horrible` - Almost impassable
- `very_horrible` - Impassable for most

---

#### **C. Accessibility Features**

**Kerb/Curb (`kerb` tag):**
- `lowered` - Dropped kerb (wheelchair accessible)
- `flush` - No kerb (level with road)
- `raised` - Standard raised kerb
- `rolled` - Rolled/rounded kerb
- `no` - No kerb present

**Kerb Height (`kerb:height` tag):**
- `kerb:height=0.03` - 3cm (accessible)
- `kerb:height=0.15` - 15cm (standard)
- `kerb:height=0.20` - 20cm (high)

**Tactile Paving (`tactile_paving` tag):**
- `yes` - Tactile paving present
- `no` - No tactile paving
- `incorrect` - Incorrectly installed
- `contrasted` - High contrast tactile paving

**Wheelchair Access (`wheelchair` tag):**
- `yes` - Fully accessible
- `limited` - Partially accessible
- `no` - Not accessible
- `designated` - Specifically designed for wheelchairs

---

#### **D. Street Furniture & Obstacles**

**Benches (`amenity=bench`):**
- `bench=yes`
- `seats=3` - Number of seats
- `backrest=yes/no`
- `material=wood/metal/stone`

**Bins (`amenity=waste_basket`):**
- `waste=trash`
- `recycling=yes`

**Lighting (`highway=street_lamp`):**
- `lamp_type=LED/sodium/halogen`
- `lamp_mount=pole/wall/ground`
- `lit=yes/no`

**Bollards (`barrier=bollard`):**
- `bollard=fixed/removable/flexible`

**Trees (`natural=tree`):**
- `species=*`
- `height=*`
- `circumference=*`

---

#### **E. Road/Traffic Data**

**Road Width (`width` tag):**
- `width=6` - Road width in meters
- `lanes=2` - Number of lanes

**Speed Limit (`maxspeed` tag):**
- `maxspeed=50` - Speed in km/h
- `maxspeed:conditional=30 @ (06:00-22:00)`

**Traffic Calming (`traffic_calming` tag):**
- `bump` - Speed bump
- `hump` - Speed hump
- `table` - Raised table
- `chicane` - Chicane
- `choker` - Road narrowing

**Parking (`parking:lane` tag):**
- `parallel` - Parallel parking
- `perpendicular` - Perpendicular parking
- `diagonal` - Diagonal parking
- `no_parking` - No parking

---

### **📍 OSM Query Example:**

```javascript
// Overpass API query for bus stop infrastructure
const query = `
[out:json];
(
  // Get the bus stop
  node(around:50,${lat},${lng})["highway"="bus_stop"];
  
  // Get nearby footways
  way(around:50,${lat},${lng})["highway"="footway"];
  way(around:50,${lat},${lng})["highway"="pedestrian"];
  way(around:50,${lat},${lng})["footway"="sidewalk"];
  
  // Get nearby roads
  way(around:50,${lat},${lng})["highway"~"primary|secondary|tertiary|residential"];
  
  // Get street furniture
  node(around:50,${lat},${lng})["amenity"="bench"];
  node(around:50,${lat},${lng})["amenity"="waste_basket"];
  node(around:50,${lat},${lng})["highway"="street_lamp"];
  
  // Get barriers
  node(around:50,${lat},${lng})["barrier"];
  
  // Get trees
  node(around:50,${lat},${lng})["natural"="tree"];
);
out body;
>;
out skel qt;
`;
```

---

## 📸 **2. GOOGLE STREET VIEW (AI ANALYSIS)**

### **What We Can Extract:**

Using Google Street View Static API + GPT-4 Vision:

#### **A. Pavement Measurements**
- Pavement width (meters)
- Pavement depth (meters)
- Pavement material/surface type
- Pavement condition (cracks, damage)
- Pavement color

#### **B. Road Characteristics**
- Road width (meters)
- Number of lanes
- Lane markings present
- Road surface type
- Road condition

#### **C. Shelter/Infrastructure**
- Shelter present (yes/no)
- Shelter dimensions (width × depth)
- Shelter type (covered/open)
- Shelter condition
- Seating inside shelter
- Shelter material (metal/glass/plastic)

#### **D. Accessibility Features**
- Kerb height (cm)
- Kerb type (dropped/raised/flush)
- Tactile paving present
- Wheelchair access
- Ramp present
- Ramp gradient

#### **E. Street Furniture**
- Benches (count, type)
- Bins (count, type)
- Lighting (count, type)
- Bollards (count, type)
- Trees (count, species estimate)
- Signs (count, types)

#### **F. Obstacles & Hazards**
- Obstacles present
- Obstacle types
- Obstacle locations
- Trip hazards
- Drainage grates
- Utility boxes

### **Cost Estimate:**
- **Street View API:** $7 per 1,000 requests
- **GPT-4 Vision:** ~$0.01 per image
- **Total:** ~$0.017 per bus stop
- **For 1,975 stops:** ~$34

### **Implementation:**

```typescript
// Get Street View image
const streetViewUrl = `https://maps.googleapis.com/maps/api/streetview?
  size=640x640
  &location=${lat},${lng}
  &heading=${heading}
  &pitch=0
  &fov=90
  &key=${GOOGLE_API_KEY}`

// Analyze with GPT-4 Vision
const analysis = await analyzeInfrastructure(streetViewUrl)
```

---

## 🤖 **3. GPT-4 VISION (PHOTO ANALYSIS)**

### **Already Implemented:**
✅ Function: `extract-photo-dimensions`
✅ Analyzes uploaded bus stop photos
✅ Extracts physical measurements

### **What It Extracts:**

```typescript
interface InfrastructureAnalysis {
  // Pavement
  pavement_width_m: number | null
  pavement_width_confidence: number
  pavement_surface: string | null  // NEW
  pavement_condition: string | null // NEW
  
  // Road
  road_width_m: number | null
  road_width_confidence: number
  road_lanes: number | null // NEW
  road_surface: string | null // NEW
  
  // Shelter
  shelter_present: boolean
  shelter_width_m: number | null
  shelter_depth_m: number | null
  shelter_type: string | null // NEW
  shelter_condition: string | null // NEW
  
  // Accessibility
  kerb_height_cm: number | null
  kerb_height_confidence: number
  kerb_type: string | null // NEW
  tactile_paving: boolean // NEW
  wheelchair_accessible: boolean // NEW
  
  // Furniture
  bench_count: number // NEW
  bin_count: number // NEW
  lighting_present: boolean // NEW
  
  // Obstacles
  has_obstacles: boolean
  obstacles_description: string | null
  
  // Overall
  surface_type: string | null
  overall_confidence: number
  analysis_notes: string
}
```

### **Cost:**
- **GPT-4 Vision:** ~$0.01 per photo
- **For 1,052 photos:** ~$10.52

---

## 📋 **4. MANUAL SURVEY (GROUND TRUTH)**

### **What to Measure:**

#### **Essential Measurements:**
1. **Pavement width** (tape measure)
2. **Pavement depth** (tape measure)
3. **Kerb height** (ruler/caliper)
4. **Shelter dimensions** (if present)
5. **Road width** (laser measure)

#### **Observations:**
1. **Surface type** (visual)
2. **Surface condition** (visual + photos)
3. **Accessibility features** (checklist)
4. **Street furniture** (count + photos)
5. **Obstacles** (identify + measure)

### **Survey Template:**

```markdown
## Bus Stop Survey: [TM_REF]

### Location
- Street: _______________
- Coordinates: _______________
- Date: _______________
- Surveyor: _______________

### Pavement
- Width: _____ m
- Depth: _____ m
- Surface: [ ] Asphalt [ ] Concrete [ ] Tiles [ ] Other: _____
- Condition: [ ] Excellent [ ] Good [ ] Fair [ ] Poor
- Notes: _______________

### Road
- Width: _____ m
- Lanes: _____
- Surface: [ ] Asphalt [ ] Concrete [ ] Other: _____
- Speed limit: _____ km/h

### Accessibility
- Kerb height: _____ cm
- Kerb type: [ ] Dropped [ ] Raised [ ] Flush
- Tactile paving: [ ] Yes [ ] No
- Wheelchair access: [ ] Yes [ ] Limited [ ] No
- Notes: _______________

### Shelter
- Present: [ ] Yes [ ] No
- Width: _____ m
- Depth: _____ m
- Seating: _____ seats
- Condition: [ ] Good [ ] Fair [ ] Poor

### Furniture
- Benches: _____
- Bins: _____
- Lights: _____
- Other: _______________

### Obstacles
- Present: [ ] Yes [ ] No
- Description: _______________

### Photos
- [ ] Wide shot
- [ ] Pavement detail
- [ ] Shelter (if present)
- [ ] Accessibility features
- [ ] Obstacles (if any)
```

### **Cost Estimate:**
- **Surveyor:** €50-100 per stop
- **Equipment:** €500-1,000 (one-time)
- **For 50 stops:** €2,500-5,000
- **For all 1,975 stops:** €100,000-200,000

---

## 🎯 **RECOMMENDED APPROACH**

### **Phase 1: FREE Data (Do Now)**
1. ✅ Extract OSM infrastructure data
2. ✅ Add surface types
3. ✅ Add accessibility features
4. ✅ Add street furniture counts

**Cost:** FREE  
**Time:** 1-2 days  
**Coverage:** ~60-70% of stops

---

### **Phase 2: AI Analysis (Low Cost)**
1. Use existing Google Places photos
2. Analyze with GPT-4 Vision
3. Extract measurements + features
4. Validate against OSM data

**Cost:** ~$10-15  
**Time:** 2-3 hours (automated)  
**Coverage:** 100% of stops with photos

---

### **Phase 3: Street View (Medium Cost)**
1. Get Street View images for all stops
2. Analyze with GPT-4 Vision
3. Extract detailed measurements
4. Cross-validate with OSM + photos

**Cost:** ~$34  
**Time:** 3-4 hours (automated)  
**Coverage:** 95%+ of stops

---

### **Phase 4: Manual Survey (High Cost)**
1. Survey 50-100 priority stops
2. Collect ground truth data
3. Validate AI predictions
4. Calibrate confidence scores

**Cost:** €2,500-10,000  
**Time:** 2-4 weeks  
**Coverage:** 5-10% of stops (validation)

---

## 📊 **DATA STORAGE**

### **Proposed Schema:**

```sql
-- Add infrastructure columns to bus_stop_refs
ALTER TABLE bus_stop_refs ADD COLUMN IF NOT EXISTS

  -- Pavement
  pavement_width_m DECIMAL(4,2),
  pavement_surface VARCHAR(50),
  pavement_condition VARCHAR(20),
  
  -- Road
  road_width_m DECIMAL(4,2),
  road_lanes INTEGER,
  road_surface VARCHAR(50),
  
  -- Accessibility
  kerb_height_cm DECIMAL(4,1),
  kerb_type VARCHAR(20),
  tactile_paving BOOLEAN,
  wheelchair_accessible BOOLEAN,
  
  -- Furniture
  bench_count INTEGER,
  bin_count INTEGER,
  lighting_present BOOLEAN,
  tree_count INTEGER,
  
  -- Metadata
  infrastructure_source VARCHAR(20), -- 'osm', 'ai', 'survey'
  infrastructure_confidence INTEGER, -- 0-100
  infrastructure_updated_at TIMESTAMPTZ;
```

---

## 🚀 **NEXT STEPS**

**Which phase would you like to implement?**

1. **Phase 1 (FREE)** - Extract OSM infrastructure data
2. **Phase 2 ($10)** - Analyze existing photos with AI
3. **Phase 3 ($34)** - Get Street View + AI analysis
4. **Phase 4 (€2.5K+)** - Manual survey pilot

I can implement any of these right now! 🎯

