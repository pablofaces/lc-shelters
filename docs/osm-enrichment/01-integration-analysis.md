# Integration Analysis - Existing Platform Components

**Document:** 01-integration-analysis.md  
**Status:** Completed  
**Last Updated:** 2025-10-31

---

## 📊 Existing Platform Analysis

### Current Architecture Summary

The platform already has a sophisticated **Traffic Priority Scoring System** with:
- TomTom API integration for historical vehicle traffic data
- Bus passenger statistics (annual/monthly volumes)
- Dual scoring algorithms (Council public service + Faces commercial)
- Site evaluation framework from surveyor field assessments
- 26 bus stop locations in `bus_stop_refs` (expandable to full network)
- `potential_sites` table for enrichment data (architecture ready for scale)

---

## 🗄️ Database Schema (Existing)

### Core Tables

#### 1. **potential_sites** (Enrichment data storage)

**Current State:** Table exists but empty. Will store enriched site evaluation data.
**Initial Target:** 26 locations from `bus_stop_refs`
```typescript
interface PotentialSite {
  id: string
  site_code: string              // e.g., "BS_SLM_001"
  site_name: string              // e.g., "Spinola Bay Northbound"
  location: GeoJSON.Point        // PostGIS geography
  latitude: number
  longitude: number
  annual_bus_passengers?: number
  bus_passengers_monthly?: number
  created_at: string
  updated_at: string
}
```

**Usage:** Master list of all bus stop locations. This is our **primary asset inventory**.

---

#### 2. **bus_stop_refs** (Reference data)
```typescript
interface BusStopRef {
  id: string                     // UUID (primary reference for sites)
  tm_ref: string                 // Transport Malta ref, e.g., "SLM-001"
  tenant_id: string              // Local council ownership
  street_name: string            // e.g., "Tower Road"
  locality: string               // e.g., "Sliema"
  lat: number
  lng: number
  created_at: string
  updated_at: string
}
```

**Usage:** Enhanced location metadata used throughout the platform for display.

---

#### 3. **site_traffic_data** (TomTom integration)
```typescript
interface SiteTrafficData {
  id: string
  site_id: string                // FK to potential_sites
  
  // Road characteristics
  functional_road_class?: number // 0-8 (0=Motorway, 8=Other)
  road_class_name?: string       // "Primary Road", "Secondary Road"
  street_name?: string
  speed_limit?: number           // km/h
  segment_length?: number        // meters
  segment_shape?: GeoJSON.LineString
  
  // Traffic metrics
  total_probe_count?: number
  average_daily_traffic?: number
  hourly_traffic?: Record<string, number>
  
  // Data versioning
  quarter?: string               // "Q4_2024"
  is_baseline?: boolean
  is_current?: boolean
  
  // Metadata
  data_source?: string           // "tomtom", "manual"
  confidence_score?: number      // 0.00-1.00
  imported_at?: string
  created_at: string
  updated_at: string
}
```

**Usage:** Historical vehicle traffic data from TomTom API. **Key integration point for OSM enrichment**.

---

#### 4. **site_council_priority_scores** (Public service scoring)
```typescript
interface SiteCouncilPriorityScore {
  id: string
  site_id: string
  
  // Component scores (0.000-1.000)
  bus_passenger_score?: number       // 70% weight
  accessibility_score?: number       // 15% weight
  service_coverage_score?: number    // 15% weight
  
  overall_score: number              // Weighted total
  priority_tier: number              // 1-10 (1=highest)
  calculated_at?: string
  created_at: string
  updated_at: string
}
```

**Usage:** Council-focused priority scoring. **Will benefit from OSM accessibility data**.

---

#### 5. **site_faces_priority_scores** (Commercial scoring - Faces only)
```typescript
interface SiteFacesPriorityScore {
  id: string
  site_id: string
  
  // Component scores
  traffic_volume_score?: number      // 35% weight
  road_classification_score?: number // 20% weight
  bus_passenger_score?: number       // 30% weight
  peak_hour_score?: number           // 10% weight
  consistency_score?: number         // 5% weight
  
  // Revenue estimates
  estimated_monthly_revenue?: number
  estimated_yearly_revenue?: number
  
  overall_score: number
  priority_tier: number              // 1-10
  calculated_at?: string
  created_at: string
  updated_at: string
}
```

**Usage:** Commercial value scoring. **Primary beneficiary of OSM audience intelligence**.

---

#### 6. **projects** (Active installations)
```typescript
interface Project {
  id: string
  tenant_id: string              // Local council
  bus_stop_id: string            // FK to bus_stop_refs
  status: ProjectStatus
  surveyor_email?: string
  survey_invitation_id?: string
  created_by: string
  created_at: string
  updated_at: string
}
```

**Usage:** Active installation projects. Links sites to councils.

---

#### 7. **survey_data** (Surveyor field assessments)
```typescript
interface SurveyData {
  id: string
  project_id: string
  
  // Site measurements
  pavement_width_total?: number
  pavement_width_effective?: number
  carriageway_width?: number
  kerb_height?: number
  cross_fall_percentage?: number
  
  // Clearances
  distance_to_nearest_boundary?: number
  distance_to_nearest_tree?: number
  distance_to_nearest_furniture?: number
  distance_to_electrical_supply?: number
  
  // Trees (BS 5837:2012)
  trees_within_5m?: number
  trees_rpa_conflict?: boolean
  
  // Utilities
  utilities_in_foundation_zone?: boolean
  nearest_manhole_distance?: number
  drainage_adequate?: boolean
  
  // Heritage
  in_uca?: boolean               // Urban Conservation Area
  in_aca?: boolean               // Archaeological Area
  near_scheduled_property?: boolean
  
  // Visibility
  sightline_30m_clear?: boolean
  sightline_50m_clear?: boolean
  sightline_100m_clear?: boolean
  
  // Accessibility
  dropped_kerb_present?: boolean
  tactile_paving_present?: boolean
  
  survey_date: string
  surveyor_observations?: string
  created_at: string
  updated_at: string
}
```

**Usage:** Ground-truth data from field surveys. **Will complement OSM data for validation**.

---

#### 8. **tomtom_job_queue** (TomTom API job tracking)
```typescript
interface TomTomJob {
  id: string
  site_id: string
  tomtom_job_id?: string
  job_status: 'pending' | 'submitted' | 'processing' | 'completed' | 'failed'
  job_type: 'bulk_import' | 'single_site'
  request_payload?: any
  response_data?: any
  date_range?: { from: string; to: string }
  submitted_at?: string
  completed_at?: string
  created_at: string
  updated_at: string
}
```

**Usage:** Async job queue for TomTom data imports. **Template for OSM job queue design**.

---

## 🔌 Existing Services & APIs

### 1. **TomTom Traffic Density Client**
**File:** `src/lib/tomtom/traffic-density-client.ts`

```typescript
// Actual implementation in traffic-density-client.ts
class TomTomTrafficDensityClient {
  async submitJob(siteId, siteName, lat, lng, dateRange, options)
  async checkJobStatus(jobId)
  async downloadResults(jobId)
  async cancelJob(jobId)
  async validateConfiguration()
}
```

**Key Features:**
- Async job submission and status polling
- Geometry buffer creation around coordinates
- Configurable radius (default 100m)
- Malta timezone handling
- Error handling and retry logic

**Integration Pattern:** **This is our template for OSM enrichment service architecture**.

---

### 2. **TomTomResultParser**
**File:** `src/lib/tomtom/result-parser.ts`

```typescript
class TomTomResultParser {
  static parseTrafficData(result, lat, lng, options)
  static findNearestSegment(segments, lat, lng)
  static extractTrafficData(segment, distance)
  static calculateConfidenceScore(distance, segmentCount)
}
```

**Key Features:**
- Nearest road segment detection
- Confidence scoring based on distance
- Data normalization and cleanup

**Integration Pattern:** **We'll use similar pattern for OSM data parsing**.

---

### 3. **FacesAlgorithm** (Commercial scoring)
**File:** `src/lib/scoring/faces-algorithm.ts`

```typescript
class FacesAlgorithm {
  static async calculateScore(siteData) {
    // 35% traffic volume
    // 20% road classification  
    // 30% bus passengers
    // 10% peak hour
    // 5% consistency
    return { overall_score, priority_tier, components }
  }
}
```

**Integration Point:** **OSM data will enhance all scoring components**.

---

### 4. **CouncilAlgorithm** (Public service scoring)
**File:** `src/lib/scoring/council-algorithm.ts`

```typescript
class CouncilAlgorithm {
  static async calculateScore(siteData) {
    // 70% bus passengers
    // 15% accessibility
    // 15% service coverage
    return { overall_score, priority_tier, components }
  }
}
```

**Integration Point:** **OSM accessibility data directly improves this algorithm**.

---

### 5. **SiteRepository**
**File:** `src/infrastructure/repositories/SiteRepository.ts`

```typescript
class SiteRepositoryImpl {
  async findAllSites()
  async findById(id)
  async createSite(data)
  async updateSite(id, data)
  
  // Traffic data methods
  async getTrafficDataBySiteId(siteId)
  async saveTrafficData(data)
}
```

**Integration Point:** **Add OSM enrichment data methods here**.

---

## 🎨 Existing UI Components

### 1. **ProjectDetail.tsx**
**File:** `src/pages/app/ProjectDetail.tsx`

**Current Display:**
- Project header with bus stop name (from `bus_stop_refs`)
- Project status and metadata
- Document upload section
- Comments and activity feed

**Enhancement Opportunity:** **Add Site Intelligence card with OSM data**.

---

### 2. **SiteEvaluationCard.tsx**
**File:** `src/components/project/SiteEvaluationCard.tsx`

**Current Display:**
- Survey data visualization
- PA Malta compliance checks
- Transport Malta compliance
- Outdoor media suitability assessment

**Enhancement Opportunity:** **Add contextual OSM data to evaluation**.

---

### 3. **Dashboard Components**
**Files:** Various dashboard listing components

**Current Display:**
- Site listings with basic info
- Filter and search functionality
- Priority tier badges

**Enhancement Opportunity:** **Add audience type, zone classification tags**.

---

## 🔗 Critical Integration Points

### 1. **Database Extensions Required**

We need to add the following tables (detailed in schema doc):
- `osm_enrichment_data` - Raw OSM query results
- `site_location_intelligence` - Parsed and scored contextual data
- `site_audience_profiles` - Derived audience classifications
- `osm_job_queue` - Async enrichment job tracking
- `api_integrations` - API key and settings management

---

### 2. **Service Layer Extensions**

New services to build:
- `OSMEnrichmentService` - Overpass API integration
- `LocationIntelligenceService` - Data parsing and scoring
- `AudienceClassificationService` - ML-based audience detection
- `SiteIntelligenceAggregator` - Combine all data sources

---

### 3. **UI Component Additions**

New components needed:
- `SiteIntelligenceCard` - Hero metrics display
- `LocationContextPanel` - POI and geography visualization
- `AudienceProfileCard` - Demographic and behavioral data
- `SiteScoresDisplay` - Multi-metric gauge charts
- `POIMapView` - Interactive map with radius circles
- `CampaignSuitabilityTags` - Tag cloud for targeting

---

### 4. **API Endpoint Additions**

New REST endpoints:
```typescript
POST   /api/osm/enrich/single          // Enrich one site
POST   /api/osm/enrich/batch           // Batch enrichment
GET    /api/osm/enrichment/:siteId     // Get enrichment data
POST   /api/osm/refresh/:siteId        // Re-enrich site
GET    /api/osm/jobs                   // List enrichment jobs
GET    /api/osm/jobs/:jobId            // Job status

// Programmatic API for DSPs
GET    /api/programmatic/inventory     // Available sites
GET    /api/programmatic/site/:siteId  // Site intelligence
POST   /api/programmatic/query         // Filter and search
```

---

## 🔄 Data Flow Architecture

### Current Flow
```
TomTom API → tomtom_job_queue → TomTomClient.downloadResults() 
  → TomTomResultParser.parseTrafficData() 
  → site_traffic_data table
  → FacesAlgorithm.calculateScore()
  → site_faces_priority_scores table
```

### New OSM Flow (to be built)
```
Trigger (manual/scheduled) → osm_job_queue → OSMEnrichmentService.submitJob()
  → Overpass API (multiple radius queries)
  → LocationIntelligenceService.parseOSMData()
  → osm_enrichment_data table (raw)
  → AudienceClassificationService.classify()
  → site_location_intelligence table (processed)
  → SiteIntelligenceAggregator.aggregate()
  → Enhanced scoring algorithms
```

---

## 📦 Dependencies & Libraries

### Already Available
✅ Supabase client (database)
✅ PostGIS (geography queries)
✅ TanStack Query (data fetching)
✅ Recharts (data visualization)
✅ Shadcn UI components
✅ Tailwind CSS

### To Be Added
🔨 `@turf/turf` - Geospatial analysis utilities
🔨 `xml2js` - Parse Overpass XML responses
🔨 `node-cache` - In-memory caching for OSM data
🔨 `bull` or similar - Job queue for async processing
🔨 `zod` - Schema validation for API inputs

---

## 🎯 Key Design Decisions

### 1. **Separation of Concerns**
- Keep OSM data in separate tables (not polluting existing traffic/passenger tables)
- Use views/aggregates for combined intelligence display
- Maintain backward compatibility with existing scoring algorithms

### 2. **Performance Strategy**
- Cache OSM data for 30 days (POIs change slowly)
- Lazy load dashboard components
- Use database views for common aggregations
- Index all foreign keys and geo columns

### 3. **Extensibility**
- Design for future data sources (Google Places, Foursquare, etc.)
- Plugin architecture for scoring algorithms
- Configurable weights and thresholds via admin UI

### 4. **Security & Access**
- Faces-only visibility for commercial intelligence data
- Role-based access control (RBAC) integration
- API token-based authentication for external access

---

## ✅ Integration Checklist

- [x] Analyzed existing database schema
- [x] Mapped existing services and APIs
- [x] Identified UI extension points
- [x] Documented data flow patterns
- [x] Listed required dependencies
- [ ] Create new database schema (next doc)
- [ ] Design OSM enrichment service
- [ ] Build UI components
- [ ] Implement API endpoints
- [ ] Write integration tests

---

**Next Document:** [02-database-schema.md](./02-database-schema.md) - Complete database structure for OSM enrichment
