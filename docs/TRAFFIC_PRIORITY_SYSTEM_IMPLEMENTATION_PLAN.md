# Traffic Priority Scoring System - Complete Implementation Plan

**Project**: Bus Shelter Site Priority Analysis System  
**Platform**: Existing Bus Shelter Management Platform (Supabase + React)  
**Version**: 1.0  
**Date**: October 28, 2025  
**Status**: Ready for Implementation  

---

## 📋 TABLE OF CONTENTS

1. [Executive Summary](#executive-summary)
2. [Business Context](#business-context)
3. [Design Decisions](#design-decisions)
4. [Database Schema](#database-schema)
5. [Implementation Phases](#implementation-phases)
6. [Security Model](#security-model)
7. [Success Criteria](#success-criteria)

---

## 📊 EXECUTIVE SUMMARY

### Purpose
Implement an automated site priority analysis system that combines TomTom Traffic Density API data with bus passenger volumes to calculate dual priority scores for 2000+ potential bus shelter locations across Malta.

### Key Strategy
- ✅ **One-time bulk import** during 30-day TomTom free trial (saves ~€97K/year)
- ✅ **Dual scoring system**: Council (70% passengers) + Faces (35% traffic)
- ✅ **Faces final authority**: Approve/Reject/Defer/Shelve decisions
- ✅ **Manual refresh only**: Update individual sites when needed
- ✅ **Shelved projects registry**: Track candidates for future co-funding
- ❌ **Co-funding deferred**: Build after collecting 20+ candidates

### Timeline
**Total**: 10 weeks  
**Critical**: Weeks 1-4 (free trial bulk import)  
**Production**: Week 10

---

## 🎯 BUSINESS CONTEXT

### The Dual Priority Challenge

**Councils (Public Service)**:
- Primary metric: Bus passenger volume
- Goal: Serve high-usage routes
- Transparency: Want fair prioritization
- Revenue: No benefit from advertising
- Authority: Advisory (propose projects)

**Faces (Commercial)**:
- Primary metric: Advertising impressions (traffic + passengers)
- Goal: Maximize installation ROI
- Privacy: Protect commercial data
- Funding: Bears 100% of costs
- Authority: Final approval power

### Business Rules
1. ✅ Faces can reject any project (even Tier 1 council if Tier 10 commercial)
2. ✅ Council scores visible to councils, Faces scores Faces-only
3. ✅ No revenue sharing with councils
4. ✅ Shelve instead of immediate co-funding
5. ❌ Council priority scores NOT published publicly

---

## ✅ DESIGN DECISIONS

### Decision 1: Separate Sites Entity
**Chosen**: `potential_sites` table separate from `projects`

**Why**: 
- Score 2000+ potential locations before project creation
- Faces reviews scores to decide which submissions to approve
- Projects reference sites via foreign key

### Decision 2: Dual Scoring Tables
**Chosen**: Separate scoring algorithms and tables

**Council Scoring Weights**
**Council**: Passengers 70%, Accessibility 15%, Coverage 15% *(configurable)*  
**Faces**: Traffic 35%, Road Class 20%, Passengers 30%, Peak 10%, Consistency 5% *(configurable)*

**✅ CONFIGURABLE WEIGHTS**: Algorithm weights can be fine-tuned via admin interface without code changes

**Why**: Different stakeholder priorities require separate methodologies

### Decision 3: One-Time Bulk Import
**Chosen**: Import all 2000 sites during free trial, then manual refresh only

**Cost Analysis**:
- Free trial import: €0 (vs €25K value)
- Annual ongoing: €900-2,700 (5-15 manual refreshes/month)
- Alternative (quarterly refresh): €100,000/year
- **Savings: ~€97,000/year**

### Decision 4: Shelve (Not Co-fund Yet)
**Chosen**: Shelve low-priority projects, defer co-funding system

**Why**:
- Collect real data patterns first (need 20+ candidates)
- Less upfront development complexity
- Evidence-based system design later
- Track potential candidates with boolean flag

### Decision 5: Multi-Layer Security
**Chosen**: RLS + API middleware + UI guards + audit logs

**What Councils See**: ✅ Their scores, ❌ Traffic data  
**What Faces Sees**: ✅ Everything

### Decision 6: TomTom Polygon Buffer Approach
**Chosen**: Create 50m buffer polygon around each bus stop coordinate

**Why**:
- TomTom Traffic Density API requires area polygons (not points)
- 50m buffer captures the road segment at the bus stop location
- Returns actual road data: FRC (Functional Road Class), street name, traffic volume
- Multiple segments if bus stop is at intersection (even better!)

**Technical Approach**:
```typescript
// Create square polygon ~50m around bus stop
function createBufferPolygon(lat: number, lon: number, radius: number = 50) {
  const offset = (radius / 111320) * 1.5; // degrees
  return {
    type: "Polygon",
    coordinates: [[
      [lon - offset, lat - offset], // SW
      [lon + offset, lat - offset], // SE
      [lon + offset, lat + offset], // NE
      [lon - offset, lat + offset], // NW
      [lon - offset, lat - offset]  // Close
    ]]
  };
}
```

**Result**: Get road segment with FRC, probeCount (traffic volume), speed limit, street name

---

## 🗄️ DATABASE SCHEMA

### Core Tables

```sql
-- 1. Potential Sites (2000+ locations)
potential_sites (
  id, site_code, site_name, location, 
  annual_bus_passengers, bus_passengers_monthly
)

-- 2. Traffic Data (TomTom results, versioned)
site_traffic_data (
  id, site_id, functional_road_class, 
  average_daily_traffic, hourly_traffic,
  is_baseline, is_current, quarter
)

-- 3. Council Scores (public service focus)
site_council_priority_scores (
  id, site_id, overall_score, priority_tier,
  bus_passenger_score, accessibility_score
)

-- 4. Faces Scores (commercial focus, Faces-only)
site_faces_priority_scores (
  id, site_id, overall_score, priority_tier,
  traffic_volume_score, estimated_monthly_revenue
)

-- 5. Shelved Projects (future co-funding)
shelved_projects_registry (
  id, project_id, council_priority_tier,
  faces_priority_tier, cofunding_candidate
)

-- 6. Job Queue (async processing)
tomtom_job_queue (
  id, site_id, tomtom_job_id, job_status
)

-- 7. Refresh Log (manual refresh tracking)
traffic_data_refresh_log (
  id, site_id, old_faces_tier, new_faces_tier
)
```

### Project Table Updates

```sql
ALTER TABLE projects 
  ADD COLUMN potential_site_id UUID REFERENCES potential_sites(id),
  ADD COLUMN council_priority_tier INTEGER,
  ADD COLUMN faces_priority_tier INTEGER,
  ADD COLUMN priority_alignment TEXT,
  ADD COLUMN faces_decision TEXT,
  ADD COLUMN faces_decision_reason TEXT;
```

### RLS Policies

```sql
-- Traffic data: FACES ONLY
CREATE POLICY "Faces only" ON site_traffic_data
USING (tenant_type_check('Faces'));

-- Council scores: System users
CREATE POLICY "System users" ON site_council_priority_scores
USING (auth.jwt() IS NOT NULL);

-- Faces scores: FACES ONLY
CREATE POLICY "Faces only" ON site_faces_priority_scores
USING (tenant_type_check('Faces'));
```

---

## 🚀 IMPLEMENTATION PHASES

### PHASE 1: Foundation (Week 1-2)
**Goal**: Database + types ready

**Tasks**:
- [ ] Create all database tables
- [ ] Add RLS policies
- [ ] Generate TypeScript types
- [ ] Create repository layer
- [ ] Import 50 sample sites

**Files**:
- `supabase/migrations/20251028_traffic_priority_schema.sql`
- `src/domain/entities/traffic-priority.ts`
- `src/infrastructure/repositories/SiteRepository.ts`

**Deliverables**: ✅ Schema deployed, ✅ Types generated, ✅ Sample data loaded

---

### PHASE 2: TomTom Bulk Import (Week 3-4)
**Goal**: Import all 2000 sites during free trial

**API**: TomTom Traffic Density API  
**Endpoint**: `https://api.tomtom.com/traffic/trafficstats/trafficdensity/1`  
**Method**: POST with polygon geometry

**Tasks**:
- [ ] Geometry helper (`lib/tomtom/geometry-helper.ts`) - Create 50m buffer polygons
- [ ] TomTom client (`lib/tomtom/traffic-density-client.ts`)
- [ ] Result parser (`lib/tomtom/result-parser.ts`) - Extract nearest segment
- [ ] Edge Function: `tomtom-submit-job`
- [ ] Edge Function: `tomtom-poll-status`
- [ ] Edge Function: `tomtom-batch-process`
- [ ] Edge Function: `tomtom-parse-results`
- [ ] Cron schedules (submit: every 5 min, poll: every 30 sec)
- [ ] Admin UI: Batch import dashboard
- [ ] Progress tracking with job states

**Workflow**:
```
1. Admin triggers "Import Q4 2024"
2. System creates 2000 jobs in queue
3. For each job:
   a. Create 50m buffer polygon around bus stop
   b. Submit to TomTom Traffic Density API
   c. Store job_id in tomtom_job_queue
4. Cron processes 5 concurrent jobs (API limit)
5. Poll function checks job status every 30 sec
6. When status = DONE:
   a. Download results (segmentResults)
   b. Find nearest road segment to bus stop
   c. Extract: FRC, probeCount, street name, speed limit
   d. Calculate averageDailyTraffic
   e. Store in site_traffic_data table
7. Mark as baseline (is_baseline = true, quarter = 'Q4_2024')
```

**Key Data Extracted**:
- `functionalRoadClass` (FRC 0-8) - Critical for Faces scoring!
- `probeCount` - Total vehicle passages (convert to daily average)
- `streetName` - For validation
- `speedLimit` - Additional metric
- `segmentShape` - GeoJSON line for visualization

**Deliverables**: ✅ 2000 sites with traffic data, ✅ FRC data, ✅ Baseline Q4 2024 complete

---

### PHASE 3: Dual Scoring Algorithm (Week 5)
**Goal**: Calculate council + faces scores

**Tasks**:
- [ ] Council algorithm (`lib/scoring/council-algorithm.ts`)
- [ ] Faces algorithm (`lib/scoring/faces-algorithm.ts`)
- [ ] Percentile calculations
- [ ] Tier mapping (1-10)
- [ ] Insights generation
- [ ] Edge Function: `calculate-dual-scores`

**Deliverables**: ✅ All sites scored, ✅ Tiers distributed, ✅ Alignment matrix ready

---

### PHASE 4: Decision Authority (Week 6)
**Goal**: Faces can Approve/Reject/Defer/Shelve

**Tasks**:
- [ ] Shelved projects registry
- [ ] Decision service layer
- [ ] Approve/Reject/Defer/Shelve workflows
- [ ] Decision history audit
- [ ] Notifications to councils

**Deliverables**: ✅ Decision system functional, ✅ Shelve capability working

---

### PHASE 5: Shelved Projects Dashboard (Week 7)
**Goal**: Review shelved projects

**Tasks**:
- [ ] `/app/shelved-projects` page (Faces only)
- [ ] Filter by reason, tier, co-funding flag
- [ ] Summary statistics
- [ ] Export to CSV
- [ ] Unshelve/approve actions

**Deliverables**: ✅ Dashboard live, ✅ Ready for co-funding review (when 20+ candidates)

---

### PHASE 6: Manual Refresh System (Week 8)
**Goal**: Refresh individual sites on demand

**Tasks**:
- [ ] Refresh button + dialog
- [ ] Submit single TomTom job
- [ ] Real-time status polling
- [ ] Before/after comparison
- [ ] Tier change detection
- [ ] Refresh log tracking

**Triggers**: Data >18 months, high-value project, tier mismatch, area development

**Deliverables**: ✅ Manual refresh working, ✅ Impact tracked

---

### PHASE 7: Pre-Evaluation UI (Week 8)
**Goal**: Faces sees priorities when council submits

**Tasks**:
- [ ] Integrate into `/app/submittals`
- [ ] Dual priority badges
- [ ] Data age indicator
- [ ] Alignment matrix visual
- [ ] Decision recommendations
- [ ] Decision panel

**Deliverables**: ✅ Pre-evaluation integrated, ✅ Decision support active

---

### PHASE 8: Traffic Tab UI (Week 9)
**Goal**: Faces views traffic analysis (Faces-only)

**Tasks**:
- [ ] TrafficTab component
- [ ] Google Places-style hourly chart
- [ ] Bus passenger trend chart
- [ ] Priority score breakdown
- [ ] Insights display
- [ ] UI guard (hide from councils)

**Components**:
- `src/components/sites/tabs/TrafficTab.tsx`
- `src/components/sites/TrafficVisualization.tsx`
- `src/components/sites/BusPassengerChart.tsx`
- `src/components/sites/PriorityScoreCard.tsx`

**Deliverables**: ✅ Traffic tab complete, ✅ Faces-only verified

---

### PHASE 9: Bus Passenger Import (Week 9)
**Goal**: Import passenger data

**Tasks**:
- [ ] CSV upload component
- [ ] Column mapping
- [ ] Data validation
- [ ] Edge Function: `import-bus-passengers`
- [ ] Bulk update sites
- [ ] Recalculate council scores

**CSV Format**:
```csv
site_code,annual_total,jan,feb,...,dec
SITE_001,125000,10500,9800,...
```

**Deliverables**: ✅ CSV import working, ✅ Passenger data loaded

---

### PHASE 10: Testing & Polish (Week 10)
**Goal**: Production ready

**Tasks**:
- [ ] Load testing (2000 sites)
- [ ] Security audit
- [ ] Performance optimization
- [ ] Documentation
- [ ] User training materials

**Deliverables**: ✅ System verified, ✅ Documentation complete

---

## 🔒 SECURITY MODEL

### Multi-Layer Protection

**Layer 1: Database RLS**
```sql
CREATE POLICY "Faces only" ON site_traffic_data
USING (tenant_type_check('Faces'));
```

**Layer 2: API Middleware**
```typescript
const requireFaces = (req, res, next) => {
  if (req.user.tenant.tenant_type !== 'Faces') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
};
```

**Layer 3: UI Guards**
```typescript
const isFaces = currentTenant?.tenant_type === 'Faces';
{isFaces && <TabsTrigger value="traffic">Traffic</TabsTrigger>}
```

**Layer 4: Audit Logging**
```sql
CREATE TABLE traffic_data_access_log (
  user_id, action, site_id, accessed_at
);
```

---

## ✅ SUCCESS CRITERIA

### Week 4 Milestone
✅ All 2000 sites imported  
✅ Baseline Q4 2024 complete  
✅ Zero cost (free trial)

### Week 10 Milestone
✅ Dual scoring operational  
✅ Decision authority functional  
✅ Shelved projects tracked  
✅ Pre-evaluation integrated  
✅ Traffic tab live  
✅ Manual refresh working

### Production Metrics
- Faces sees dual priorities on every submittal
- Data age clearly displayed
- Refresh <30 minutes
- Cost <€3,000/year
- Zero unauthorized access
- 20+ shelved candidates → Co-funding ready

---

---

## 📚 APPENDIX: TOMTOM TRAFFIC DENSITY API

### API Details

**Service**: TomTom Traffic Density API  
**Base URL**: `https://api.tomtom.com/traffic/trafficstats/trafficdensity/1`  
**Authentication**: API Key in query parameter  
**Processing**: Asynchronous (5-30 minutes per job)  
**Concurrent Limit**: 5 jobs max in CALCULATIONS + SCHEDULED status

### Request Structure

```typescript
// POST request body
{
  "jobName": "Site SITE_001 - Triq il-Kbira",
  "distanceUnit": "KILOMETERS",
  
  "network": {
    "name": "Triq il-Kbira Bus Stop",
    "timeZoneId": "Europe/Malta",
    "frcs": ["0", "1", "2", "3", "4", "5", "6", "7"],  // All road classes
    "probeSource": "ALL",  // Passenger + Fleet vehicles
    "geometry": {
      "type": "Polygon",
      "coordinates": [[  // 50m buffer around 35.8989°N, 14.5146°E
        [14.51415, 35.89845],  // SW
        [14.51505, 35.89845],  // SE
        [14.51505, 35.89935],  // NE
        [14.51415, 35.89935],  // NW
        [14.51415, 35.89845]   // Close polygon
      ]]
    }
  },
  
  "dateRange": {
    "name": "Q4 2024",
    "from": "2024-10-01",
    "to": "2024-12-31",
    "excludedDaysOfWeek": []  // Include all days
  },
  
  "timeSets": [
    {
      "name": "All Hours",
      "timeGroups": [{
        "days": ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"],
        "times": ["00:00-24:00"]
      }]
    }
  ]
}
```

### Response Structure

**1. Job Created**:
```json
{
  "jobId": "12345",
  "responseStatus": "OK",
  "messages": ["Job created. Processing started."]
}
```

**2. Check Status** (GET `/status/1/{jobId}`):
```json
{
  "jobId": "12345",
  "jobState": "DONE",  // NEW → SCHEDULED → CALCULATIONS → DONE
  "responseStatus": "OK",
  "urls": [
    "https://api.tomtom.com/.../result.json.gz"
  ]
}
```

**3. Download Results**:
```json
{
  "network": {
    "segmentResults": [
      {
        "segmentId": 12345678,
        "newSegmentId": "MT-ABC-123",
        "frc": 3,  // 0-8, lower = more important road
        "streetName": "Triq il-Kbira",
        "speedLimit": 50,
        "distance": 85.3,  // meters
        "shape": [[14.5145, 35.8988], [14.5147, 35.8990]],  // Line geometry
        "segmentProbeCounts": [
          {
            "timeSet": 1,
            "dateRange": 1,
            "probeCount": 124567  // TOTAL VEHICLE PASSAGES in period!
          }
        ]
      }
      // May return multiple segments if bus stop at intersection
    ]
  }
}
```

### Data Processing Logic

```typescript
// After downloading results
function parseTrafficData(result, busStopLat, busStopLon) {
  const segments = result.network.segmentResults;
  
  // 1. Find segment closest to bus stop
  const nearestSegment = segments.reduce((nearest, segment) => {
    const midpoint = segment.shape[Math.floor(segment.shape.length / 2)];
    const distance = calculateDistance(
      busStopLat, busStopLon,
      midpoint[1], midpoint[0]
    );
    return distance < nearest.distance ? { segment, distance } : nearest;
  }, { segment: segments[0], distance: Infinity });
  
  const seg = nearestSegment.segment;
  
  // 2. Calculate daily average
  const totalProbes = seg.segmentProbeCounts.reduce(
    (sum, count) => sum + count.probeCount, 
    0
  );
  const daysInRange = 92; // Q4 = 92 days
  const avgDailyTraffic = Math.round(totalProbes / daysInRange);
  
  // 3. Return structured data for database
  return {
    functional_road_class: seg.frc,
    road_class_name: getFRCName(seg.frc),
    street_name: seg.streetName,
    speed_limit: seg.speedLimit,
    segment_length: seg.distance,
    average_daily_traffic: avgDailyTraffic,
    total_probe_count: totalProbes,
    segment_shape: seg.shape,
    quarter: 'Q4_2024',
    is_baseline: true,
    is_current: true
  };
}

function getFRCName(frc: number): string {
  return {
    0: "Motorway",
    1: "Major Road",
    2: "Other Major Road",
    3: "Secondary Road",
    4: "Local Connecting Road",
    5: "Local Road",
    6: "Local Road",
    7: "Local Road",
    8: "Other Road"
  }[frc] || "Unknown";
}
```

### Job State Flow

```
NEW (job created)
  ↓
SCHEDULED (waiting for processing)
  ↓
MAPMATCHING (finding roads in polygon)
  ↓
READING_GEOBASE (loading map data)
  ↓
CALCULATIONS (analyzing traffic) ← 5-30 minutes
  ↓
DONE (results ready)
```

**Failure States**:
- `ERROR` - Processing failed
- `REJECTED` - No roads found or insufficient data
- `CANCELLED` - User cancelled

### File Structure

```
src/
  lib/
    tomtom/
      geometry-helper.ts          # Create buffer polygons
      traffic-density-client.ts   # API client
      result-parser.ts            # Parse segment data
      types.ts                    # TypeScript interfaces
      
supabase/
  functions/
    tomtom-submit-job/
      index.ts                    # Submit single job
    tomtom-batch-process/
      index.ts                    # Process next 5 pending
    tomtom-poll-status/
      index.ts                    # Check processing jobs
    tomtom-parse-results/
      index.ts                    # Download & parse results
```

### Cost Optimization Strategy

**Free Trial (30 days)**:
- Import all 2000 sites: €0
- Estimated value: €25,000
- Target: Complete before trial ends

**Post-Trial**:
- Manual refresh only: 5-15 sites/month
- Cost per job: ~€5-15
- Monthly cost: €75-225
- Annual cost: €900-2,700

**Alternative (Rejected)**:
- Quarterly full refresh: 2000 sites × 4 quarters × €12.50 = €100,000/year
- **Savings: ~€97,000/year with our approach**

---

**END OF IMPLEMENTATION PLAN**

**Next Action**: Begin Phase 1 - Create database schema migration
