I'll compile the entire implementation brief into a single downloadable markdown document with a preamble that instructs Windsurf to analyze existing code and adapt the plan accordingly.
# Malta Bus Stop Outdoor Media Platform - Complete Implementation Brief

## 🔍 CRITICAL: Pre-Implementation Analysis Required

**BEFORE implementing ANY changes from this document, Windsurf MUST:**

### 1. Conduct Comprehensive Codebase Analysis

Perform a thorough examination of the existing codebase to understand:

#### Database Layer
- [ ] **Supabase Schema Analysis**
  - Export and document all existing tables, columns, and relationships
  - Identify existing RLS (Row Level Security) policies
  - Document current indexes and constraints
  - Check for PostGIS extension and spatial capabilities
  - Map existing foreign keys and cascading rules
  
- [ ] **Data Model Comparison**
  - Compare existing schema against proposed schema in Section 2
  - Identify tables that already exist vs. need creation
  - Document any existing tables not mentioned in this spec
  - Note any naming convention differences (e.g., snake_case vs camelCase)

#### Authentication & User Management
- [ ] **Current Auth Implementation**
  - Document authentication provider (Supabase Auth, NextAuth, custom?)
  - Identify user table structure and location
  - Map out current user roles and permissions
  - Document session management approach
  - Check for existing multi-tenancy implementation
  
- [ ] **Organization/Tenant Model**
  - Determine if multi-tenancy exists and how it's implemented
  - Check for organization/company tables
  - Review user-to-organization relationships
  - Document access control patterns

#### Repository Pattern & Data Access
- [ ] **Existing Repositories**
  - List all existing repository files
  - Document their structure and patterns
  - Identify base repository if it exists
  - Check for consistency in repository methods
  - Note any existing caching mechanisms
  
- [ ] **Database Client Usage**
  - Identify how Supabase client is instantiated
  - Check for client-side vs server-side usage
  - Document any existing connection pooling
  - Review error handling patterns

#### API Integration Layer
- [ ] **External API Clients**
  - Check if Google Places API is already integrated
  - Check if OpenStreetMap/Overpass API is integrated
  - Document existing API client structure
  - Review rate limiting implementation
  - Check for API request logging
  
- [ ] **API Key Management**
  - Locate environment variable configuration
  - Document how keys are accessed
  - Check for any key rotation mechanisms

#### Frontend Architecture
- [ ] **Next.js Structure**
  - Identify App Router vs Pages Router usage
  - Document existing page structure
  - List all existing routes
  - Check for layout components
  - Review loading and error handling patterns
  
- [ ] **State Management**
  - Identify state management solution (Context, Redux, Zustand, none)
  - Document global state structure
  - Review data fetching patterns (SWR, React Query, manual)
  
- [ ] **UI Component Library**
  - Identify UI framework (shadcn/ui, Material-UI, custom, etc.)
  - Document existing design system
  - List reusable components
  - Check for theme configuration

#### Bus Stop Feature
- [ ] **Existing Bus Stop Implementation**
  - Document current bus stop data model
  - Review existing bus stop pages/views
  - Check for map integration (Leaflet, Mapbox, Google Maps)
  - Identify existing filtering/search capabilities
  - Document CRUD operations
  
- [ ] **Data Enrichment Status**
  - Check if any enrichment logic exists
  - Review external API integration status
  - Document any background job setup

### 2. Create Integration Strategy

After completing the analysis above, create an integration strategy document that:

#### Mapping Existing to Proposed
- Create a detailed mapping table:

Proposed Feature	Exists?	Location	Modifications Needed	Priority
Example: BusStopRepository	Yes	/lib/repositories/busStop.ts	Add methods X, Y, Z	HIGH

#### Identifying Gaps
- List features from this spec that don't exist yet
- Prioritize net-new implementations
- Flag any breaking changes that must be avoided

#### Migration Path
- Define step-by-step migration for schema changes
- Plan data migration scripts if needed
- Identify backward compatibility requirements

#### Naming Convention Alignment
- Document existing naming conventions
- Propose adapting this spec to match (e.g., if codebase uses `bus_stop` adapt all references)
- Ensure consistency between database and code

### 3. Adaptation Guidelines

When implementing this specification:

#### DO:
✅ **Preserve existing functionality** - Never break what's working
✅ **Match existing patterns** - Follow established conventions
✅ **Extend, don't replace** - Add to existing repositories/services
✅ **Use existing UI components** - Reuse the component library
✅ **Follow existing auth** - Integrate with current user management
✅ **Maintain existing routes** - Add new routes that don't conflict
✅ **Respect existing state management** - Use the established pattern
✅ **Test backward compatibility** - Ensure existing features still work

#### DON'T:
❌ **Don't rename existing tables** - Adapt spec to existing names
❌ **Don't change auth system** - Work with what's there
❌ **Don't introduce conflicting patterns** - Match the existing style
❌ **Don't break existing APIs** - Add new endpoints, version if needed
❌ **Don't override working components** - Extend or create new ones
❌ **Don't change database relationships** - Add new ones carefully
❌ **Don't ignore existing validations** - Build on top of them

### 4. Implementation Checklist Template

Before starting each section of this spec, complete this checklist:

```markdown
## Section: [Name] - Pre-Implementation Checklist

### Analysis Complete
- [ ] Reviewed existing code in this domain
- [ ] Documented what exists vs what's needed
- [ ] Identified integration points
- [ ] Noted any naming/pattern conflicts

### Adaptation Strategy
- [ ] Mapped proposed changes to existing structure
- [ ] Identified modifications to spec needed
- [ ] Planned backward compatibility approach
- [ ] Reviewed with team if breaking changes unavoidable

### Risk Assessment
- [ ] No existing functionality will break
- [ ] Database migrations are safe
- [ ] API changes are backward compatible
- [ ] UI changes don't conflict with existing pages

### Ready to Implement
- [ ] All adaptations documented
- [ ] Team approved approach
- [ ] Tests planned for existing features
- [ ] Rollback plan exists

________________________________________
Document Purpose & Scope
Target Platform: Bus Stop Outdoor Media Viability Analysis Platform for Malta
Technology Stack: React/Next.js, Supabase (PostgreSQL), TypeScript
External APIs: Google Places, OpenStreetMap (Overpass)
Primary Goal: Assess bus stop locations for outdoor advertising viability through data aggregation, conflict resolution, and commercial evaluation
Key Objectives:
1.	Aggregate data from multiple sources (TM bus passenger data, Google Places, OSM)
2.	Resolve conflicts between data sources intelligently
3.	Calculate infrastructure and commercial viability scores
4.	Estimate CPM (Cost Per Mille) for advertising inventory
5.	Prioritize locations for physical site assessment and investment
6.	Prepare data for programmatic advertising campaign management
________________________________________
Table of Contents
1.	Current Architecture Analysis
2.	Data Model Analysis & Requirements
3.	Multi-Tenancy & User Access Patterns
4.	API Integration Architecture
5.	Data Enrichment Pipeline
6.	Conflict Resolution & Data Validation
7.	Cross-Validation & Correlation Analysis
8.	Scoring & Calculation Engines
9.	UI Components & User Workflows
10.	Additional Data Sources
11.	Implementation Roadmap
12.	Testing & Validation Strategy
13.	Critical Implementation Notes
14.	Next Steps & Action Items
15.	Success Metrics
________________________________________
1. Current Architecture Analysis
1.1 Technology Stack Review
Frontend:
●	React/Next.js (App Router recommended for this use case)
●	TypeScript (assumed for type safety)
●	State Management: ⚠️ TO BE DETERMINED - Check existing implementation
●	UI Library: ⚠️ TO BE DETERMINED - Check existing implementation
Backend:
●	Supabase (PostgreSQL)
●	Repository pattern for data access
●	Row Level Security (RLS) for multi-tenancy
●	Real-time subscriptions (potential use case)
External Integrations:
●	OpenStreetMap (Overpass API)
●	Google Places API
●	Malta Transport data (proprietary)
1.2 Assessment Checklist
⚠️ WINDSURF: Before proceeding, document answers to these questions:
Supabase Database Assessment
Tables to Review:
-- ⚠️ DOCUMENT WHICH OF THESE EXIST:
□ organizations/tenants
□ users (with tenant association)
□ bus_stops
□ stop_infrastructure
□ stop_commercial_context
□ stop_viability_scores
□ external_api_matches
□ data_conflicts
□ audit_logs
□ api_requests_log

Review Questions:
1.	What is the current tenant/organization model? [ANSWER HERE]
2.	How are users associated with tenants? [ANSWER HERE]
3.	What bus stop data already exists? [ANSWER HERE]
4.	Are there any existing enrichment tables? [ANSWER HERE]
5.	Is there an audit trail for data changes? [ANSWER HERE]
6.	Are there indexes on lat/lon for spatial queries? [ANSWER HERE]
7.	Is PostGIS extension enabled for geographic queries? [ANSWER HERE]
8.	What RLS policies exist? [ANSWER HERE]
Repository Pattern Assessment
Review Existing Repositories:
// ⚠️ DOCUMENT WHICH EXIST AND THEIR LOCATIONS:
□ BusStopRepository - Location: [PATH]
□ InfrastructureRepository - Location: [PATH]
□ CommercialDataRepository - Location: [PATH]
□ ViabilityScoreRepository - Location: [PATH]
□ ExternalAPIRepository - Location: [PATH]
□ UserRepository - Location: [PATH]
□ OrganizationRepository - Location: [PATH]

Key Questions:
1.	What CRUD operations are implemented? [ANSWER HERE]
2.	Are repositories using Supabase client properly? [ANSWER HERE]
3.	Is there error handling and retry logic? [ANSWER HERE]
4.	Are transactions supported for multi-table operations? [ANSWER HERE]
5.	Is there caching implemented? [ANSWER HERE]
UI Component Assessment
Existing Components to Review:
□ Bus stop list/table view - Location: [PATH]
□ Bus stop detail view - Location: [PATH]
□ Map visualization (Leaflet/Mapbox?) - Location: [PATH]
□ Data entry forms - Location: [PATH]
□ Dashboard/analytics views - Location: [PATH]
□ User management - Location: [PATH]
□ Settings/configuration - Location: [PATH]

Key Questions:
1.	What visualization libraries are used? [ANSWER HERE]
2.	Is there a map component showing stops? [ANSWER HERE]
3.	What filtering/sorting capabilities exist? [ANSWER HERE]
4.	Are there any existing data quality indicators? [ANSWER HERE]
5.	What is the current navigation structure? [ANSWER HERE]
API Integration Assessment
Current Integration Status:
// ⚠️ CHECK FOR EXISTING API CLIENTS:
□ OSM/Overpass API client - Location: [PATH]
□ Google Places API client - Location: [PATH]
□ Error handling and rate limiting - Implemented? [YES/NO]
□ Caching mechanism - Implemented? [YES/NO]
□ Batch processing capability - Implemented? [YES/NO]

Key Questions:
1.	How are API keys managed (environment variables)? [ANSWER HERE]
2.	Is there rate limiting implemented? [ANSWER HERE]
3.	Is data cached to reduce API calls? [ANSWER HERE]
4.	Are API responses logged for debugging? [ANSWER HERE]
5.	Is there retry logic for failed requests? [ANSWER HERE]
________________________________________
2. Data Model Analysis & Requirements
2.1 Core Database Schema
⚠️ ADAPTATION NOTE: Before implementing these tables, check if they exist with different names. If they do, adapt this spec to use existing names rather than creating duplicates.
Organizations (Multi-Tenancy)
-- ⚠️ CHECK IF EXISTS: organizations, companies, tenants, or similar
-- ADAPT: If exists with different name, use that name throughout spec

CREATE TABLE IF NOT EXISTS organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(50) UNIQUE NOT NULL,
    country_code CHAR(2) DEFAULT 'MT',
    currency CHAR(3) DEFAULT 'EUR',
    settings JSONB DEFAULT '{}',
    subscription_tier VARCHAR(20) DEFAULT 'free',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- ⚠️ ADAPT: Check existing RLS policies before adding
CREATE POLICY org_isolation ON organizations
    FOR ALL
    USING (id IN (
        SELECT organization_id FROM users WHERE id = auth.uid()
    ));

Users & Authentication
-- ⚠️ CHECK IF EXISTS: user_profiles, profiles, users, or similar
-- ⚠️ CRITICAL: Check how authentication is currently implemented
-- DO NOT modify if Supabase Auth is already set up differently

CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role VARCHAR(20) DEFAULT 'viewer', -- admin, editor, viewer
    permissions JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- ⚠️ ADAPT: Modify policy to match existing auth pattern
CREATE POLICY user_org_isolation ON user_profiles
    FOR ALL
    USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

Bus Stops (Core Entity)
-- ⚠️ CRITICAL: Check if bus_stops table exists
-- If it exists, DO NOT DROP. Instead, add missing columns with ALTER TABLE

-- Enable PostGIS if not already enabled
CREATE EXTENSION IF NOT EXISTS postgis;

-- ⚠️ IF CREATING NEW:
CREATE TABLE IF NOT EXISTS bus_stops (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Malta Transport Data (Source of Truth for Passengers)
    tm_reference VARCHAR(20) UNIQUE, -- Malta Transport unique ref
    stop_name VARCHAR(200) NOT NULL,
    stop_name_mt VARCHAR(200), -- Maltese name if different
    
    -- Geographic Data
    location GEOGRAPHY(POINT, 4326) NOT NULL, -- PostGIS geography
    lat DECIMAL(10, 7) NOT NULL,
    lon DECIMAL(10, 7) NOT NULL,
    address TEXT,
    locality VARCHAR(100), -- Malta locality (e.g., "Sliema", "Valletta")
    
    -- Directional Data (CRITICAL)
    bearing INT CHECK (bearing >= 0 AND bearing < 360), -- Travel direction
    direction_label VARCHAR(30), -- 'northbound', 'southbound', 'inbound', 'outbound'
    opposite_stop_id UUID REFERENCES bus_stops(id), -- Link to paired stop
    
    -- Proprietary Malta Transport Data
    daily_passengers INT,
    weekly_passengers INT,
    monthly_passengers INT,
    routes_served TEXT[], -- Array of route numbers
    route_count INT GENERATED ALWAYS AS (array_length(routes_served, 1)) STORED,
    peak_hour_passengers INT,
    average_dwell_time_seconds INT,
    service_frequency_per_hour INT,
    
    -- Status & Metadata
    status VARCHAR(20) DEFAULT 'pending', -- pending, analyzed, approved, rejected
    shelter_exists BOOLEAN DEFAULT FALSE,
    shelter_condition VARCHAR(20), -- good, fair, poor, none
    notes TEXT,
    
    -- Timestamps
    data_last_refreshed TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID REFERENCES user_profiles(id),
    updated_by UUID REFERENCES user_profiles(id),
    
    -- Constraints
    CONSTRAINT valid_coordinates CHECK (
        lat BETWEEN 35.8 AND 36.1 AND 
        lon BETWEEN 14.1 AND 14.6
    ) -- Malta bounds
);

-- ⚠️ IF TABLE EXISTS: Use ALTER TABLE to add missing columns
-- Example:
-- ALTER TABLE bus_stops ADD COLUMN IF NOT EXISTS bearing INT;
-- ALTER TABLE bus_stops ADD COLUMN IF NOT EXISTS opposite_stop_id UUID REFERENCES bus_stops(id);

-- Spatial index for geographic queries
CREATE INDEX IF NOT EXISTS idx_bus_stops_location ON bus_stops USING GIST(location);

-- Index for common queries
CREATE INDEX IF NOT EXISTS idx_bus_stops_org ON bus_stops(organization_id);
CREATE INDEX IF NOT EXISTS idx_bus_stops_tm_ref ON bus_stops(tm_reference);
CREATE INDEX IF NOT EXISTS idx_bus_stops_locality ON bus_stops(locality);
CREATE INDEX IF NOT EXISTS idx_bus_stops_status ON bus_stops(status);

-- Enable RLS
ALTER TABLE bus_stops ENABLE ROW LEVEL SECURITY;

-- ⚠️ ADAPT: Check if RLS policy already exists before creating
CREATE POLICY bus_stops_org_isolation ON bus_stops
    FOR ALL
    USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

External API Matches
-- ⚠️ CHECK IF EXISTS: external_matches, api_matches, or similar

CREATE TABLE IF NOT EXISTS external_api_matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stop_id UUID REFERENCES bus_stops(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Google Places
    google_place_id VARCHAR(100),
    google_matched_at TIMESTAMP WITH TIME ZONE,
    google_match_confidence DECIMAL(3, 2) CHECK (google_match_confidence BETWEEN 0 AND 1),
    google_match_method VARCHAR(50), -- 'exact', 'fuzzy', 'manual'
    google_location GEOGRAPHY(POINT, 4326),
    google_distance_meters DECIMAL(6, 2),
    
    -- OpenStreetMap
    osm_node_id BIGINT,
    osm_way_id BIGINT,
    osm_matched_at TIMESTAMP WITH TIME ZONE,
    osm_match_confidence DECIMAL(3, 2) CHECK (osm_match_confidence BETWEEN 0 AND 1),
    osm_match_method VARCHAR(50),
    osm_location GEOGRAPHY(POINT, 4326),
    osm_distance_meters DECIMAL(6, 2),
    
    -- Metadata
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(stop_id)
);

CREATE INDEX IF NOT EXISTS idx_external_matches_stop ON external_api_matches(stop_id);
CREATE INDEX IF NOT EXISTS idx_external_matches_org ON external_api_matches(organization_id);

-- Enable RLS
ALTER TABLE external_api_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY external_matches_org_isolation ON external_api_matches
    FOR ALL USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

Infrastructure Data
-- ⚠️ CHECK IF EXISTS: infrastructure, stop_infrastructure, or similar

CREATE TABLE IF NOT EXISTS stop_infrastructure (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stop_id UUID REFERENCES bus_stops(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Road Classification
    road_type VARCHAR(50), -- primary, secondary, residential, etc.
    road_type_source VARCHAR(20), -- 'osm', 'google', 'manual', 'transport_malta'
    road_type_confidence DECIMAL(3, 2),
    road_name VARCHAR(200),
    
    -- Lane Configuration
    lane_count INT,
    lane_count_source VARCHAR(20),
    lane_count_confidence DECIMAL(3, 2),
    
    -- Direction & Speed
    is_oneway BOOLEAN,
    oneway_source VARCHAR(20),
    speed_limit_kph INT,
    speed_limit_source VARCHAR(20),
    
    -- Pavement/Sidewalk (CRITICAL for Malta)
    pavement_exists BOOLEAN,
    pavement_width_m DECIMAL(4, 2),
    pavement_width_source VARCHAR(20),
    pavement_width_confidence DECIMAL(3, 2),
    pavement_condition VARCHAR(20), -- excellent, good, fair, poor
    
    -- Lighting
    has_lighting BOOLEAN,
    lighting_source VARCHAR(20),
    
    -- Surface
    surface_type VARCHAR(30), -- paved, asphalt, concrete, unpaved
    surface_quality VARCHAR(20), -- excellent, good, fair, poor
    surface_source VARCHAR(20),
    
    -- Visibility Factors
    sight_distance_m INT,
    visibility_obstructions TEXT[], -- trees, buildings, curves, etc.
    approach_angle_quality VARCHAR(20), -- excellent, good, fair, poor
    
    -- Planning Constraints (Malta-specific)
    planning_zone VARCHAR(50), -- UCA, ODZ, standard, industrial, etc.
    heritage_designation VARCHAR(50), -- UNESCO, scheduled, none
    planning_likelihood_score INT CHECK (planning_likelihood_score BETWEEN 0 AND 100),
    planning_notes TEXT,
    
    -- Utilities Risk
    utility_conflict_risk VARCHAR(20), -- low, medium, high, unknown
    utility_notes TEXT,
    
    -- Ground Conditions
    ground_type VARCHAR(30), -- limestone, concrete, unknown
    ground_stability VARCHAR(20), -- excellent, good, fair, poor, unknown
    
    -- Metadata
    last_verified_at TIMESTAMP WITH TIME ZONE,
    verified_by UUID REFERENCES user_profiles(id),
    data_completeness_score DECIMAL(3, 2), -- 0.0 to 1.0
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(stop_id)
);

CREATE INDEX IF NOT EXISTS idx_infrastructure_stop ON stop_infrastructure(stop_id);
CREATE INDEX IF NOT EXISTS idx_infrastructure_org ON stop_infrastructure(organization_id);

-- Enable RLS
ALTER TABLE stop_infrastructure ENABLE ROW LEVEL SECURITY;
CREATE POLICY infrastructure_org_isolation ON stop_infrastructure
    FOR ALL USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

Commercial Context Data
-- ⚠️ CHECK IF EXISTS: commercial_context, poi_data, or similar

CREATE TABLE IF NOT EXISTS stop_commercial_context (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stop_id UUID REFERENCES bus_stops(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Radius tier (50m, 100m, 300m, 500m)
    radius_meters INT NOT NULL,
    
    -- POI Counts by Category
    poi_total INT DEFAULT 0,
    poi_retail INT DEFAULT 0,
    poi_dining INT DEFAULT 0,
    poi_accommodation INT DEFAULT 0,
    poi_education INT DEFAULT 0,
    poi_healthcare INT DEFAULT 0,
    poi_entertainment INT DEFAULT 0,
    poi_finance INT DEFAULT 0,
    poi_transport INT DEFAULT 0,
    poi_tourist_attraction INT DEFAULT 0,
    poi_office INT DEFAULT 0,
    poi_other INT DEFAULT 0,
    
    -- Directional Relevance (based on stop bearing)
    forward_visible_pois INT, -- POIs in direction of travel
    side_visible_pois INT, -- POIs on same side of street
    behind_pois INT, -- POIs behind stop (less relevant)
    
    -- Commercial Density Indicators
    commercial_density_score DECIMAL(5, 2), -- Calculated weighted score
    affluence_indicator DECIMAL(3, 2), -- Based on POI types
    tourist_density_score DECIMAL(3, 2), -- Hotels, attractions nearby
    business_density_score DECIMAL(3, 2), -- Offices, coworking spaces
    
    -- Google Places Specific Data
    popular_times JSONB, -- Google's popular times data
    typical_busy_hours TEXT[], -- ['07:00-09:00', '17:00-19:00']
    
    -- Pedestrian Traffic Estimates
    estimated_daily_footfall INT,
    footfall_confidence VARCHAR(20), -- high, medium, low
    footfall_source VARCHAR(50), -- google_popular_times, poi_density, manual
    
    -- Metadata
    data_source VARCHAR(20), -- google, osm, manual
    extracted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(stop_id, radius_meters)
);

CREATE INDEX IF NOT EXISTS idx_commercial_stop ON stop_commercial_context(stop_id);
CREATE INDEX IF NOT EXISTS idx_commercial_org ON stop_commercial_context(organization_id);
CREATE INDEX IF NOT EXISTS idx_commercial_radius ON stop_commercial_context(radius_meters);

-- Enable RLS
ALTER TABLE stop_commercial_context ENABLE ROW LEVEL SECURITY;
CREATE POLICY commercial_org_isolation ON stop_commercial_context
    FOR ALL USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

Malta Locality Reference Data
-- ⚠️ CHECK IF EXISTS: localities, malta_localities, or similar

CREATE TABLE IF NOT EXISTS malta_localities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) UNIQUE NOT NULL,
    name_mt VARCHAR(100), -- Maltese name
    region VARCHAR(50), -- Northern, Southern, Central, Gozo, etc.
    
    -- Classification
    locality_type VARCHAR(30), -- urban, suburban, rural, resort, industrial
    affluence_tier INT CHECK (affluence_tier BETWEEN 1 AND 4), -- 1=premium, 4=below avg
    tourist_intensity VARCHAR(20), -- very_high, high, medium, low, minimal
    
    -- Demographics (from NSO data)
    population INT,
    population_density_per_sqkm INT,
    
    -- Commercial Characteristics
    retail_density VARCHAR(20),
    office_density VARCHAR(20),
    hotel_count INT,
    
    -- Scoring Multipliers
    commercial_multiplier DECIMAL(3, 2) DEFAULT 1.0,
    seasonal_variance DECIMAL(3, 2), -- How much activity varies by season
    
    -- Planning Context
    has_uca BOOLEAN DEFAULT FALSE, -- Urban Conservation Area
    has_heritage_sites BOOLEAN DEFAULT FALSE,
    planning_complexity VARCHAR(20), -- easy, moderate, difficult, very_difficult
    
    -- Coordinates (centroid)
    location GEOGRAPHY(POINT, 4326),
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ⚠️ SEED DATA: Only insert if table is empty
INSERT INTO malta_localities (name, region, locality_type, affluence_tier, tourist_intensity, commercial_multiplier) 
SELECT * FROM (VALUES
    ('Valletta', 'Southern', 'urban', 1, 'very_high', 2.0),
    ('Sliema', 'Northern', 'urban', 1, 'very_high', 1.8),
    ('St. Julian''s', 'Northern', 'urban', 1, 'very_high', 1.8),
    ('Bugibba', 'Northern', 'resort', 2, 'very_high', 1.6),
    ('Qawra', 'Northern', 'resort', 2, 'high', 1.5),
    ('Mosta', 'Central', 'urban', 3, 'low', 1.0),
    ('Birkirkara', 'Central', 'urban', 3, 'low', 1.0),
    ('Gzira', 'Northern', 'urban', 2, 'medium', 1.3),
    ('Msida', 'Northern', 'urban', 2, 'medium', 1.2)
) AS new_data(name, region, locality_type, affluence_tier, tourist_intensity, commercial_multiplier)
WHERE NOT EXISTS (SELECT 1 FROM malta_localities LIMIT 1);

Viability Scores & Calculations
-- ⚠️ CHECK IF EXISTS: scores, viability_scores, stop_scores, or similar

CREATE TABLE IF NOT EXISTS stop_viability_scores (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stop_id UUID REFERENCES bus_stops(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Infrastructure Scoring (0-100)
    infrastructure_score INT CHECK (infrastructure_score BETWEEN 0 AND 100),
    infrastructure_subscores JSONB, -- Breakdown by category
    
    -- Commercial Scoring (0-100)
    commercial_score INT CHECK (commercial_score BETWEEN 0 AND 100),
    commercial_subscores JSONB, -- Breakdown by category
    
    -- Planning Scoring (0-100)
    planning_likelihood_score INT CHECK (planning_likelihood_score BETWEEN 0 AND 100),
    planning_risk_factors TEXT[],
    
    -- Overall Viability (0-100)
    overall_score INT CHECK (overall_score BETWEEN 0 AND 100),
    viability_tier VARCHAR(20), -- excellent, good, marginal, poor
    recommendation VARCHAR(50), -- fast_track, proceed, detailed_analysis, deprioritize
    
    -- Impression Calculations
    vehicular_daily_impressions INT,
    pedestrian_daily_impressions INT,
    bus_passenger_daily_impressions INT,
    total_daily_impressions INT,
    total_weekly_impressions INT,
    total_monthly_impressions INT,
    
    -- Seasonal Adjustments (Malta-specific)
    summer_monthly_impressions INT,
    winter_monthly_impressions INT,
    annual_average_monthly_impressions INT,
    
    -- CPM Calculations
    estimated_cpm_base DECIMAL(10, 2), -- Base CPM
    estimated_cpm_low DECIMAL(10, 2), -- Conservative estimate
    estimated_cpm_high DECIMAL(10, 2), -- Optimistic estimate
    recommended_monthly_rate DECIMAL(10, 2),
    
    -- Quality Indicators
    audience_quality_score DECIMAL(3, 2), -- 0-1 scale
    visibility_quality_score DECIMAL(3, 2), -- 0-1 scale
    location_desirability_score DECIMAL(3, 2), -- 0-1 scale
    
    -- Data Quality Metadata
    calculation_confidence VARCHAR(20), -- high, medium, low
    data_completeness DECIMAL(3, 2), -- 0-1 scale
    missing_data_fields TEXT[],
    calculation_notes TEXT,
    
    -- Timestamps
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    calculation_version VARCHAR(10), -- Track algorithm version
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    UNIQUE(stop_id)
);

CREATE INDEX IF NOT EXISTS idx_viability_stop ON stop_viability_scores(stop_id);
CREATE INDEX IF NOT EXISTS idx_viability_org ON stop_viability_scores(organization_id);
CREATE INDEX IF NOT EXISTS idx_viability_overall_score ON stop_viability_scores(overall_score DESC);
CREATE INDEX IF NOT EXISTS idx_viability_tier ON stop_viability_scores(viability_tier);

-- Enable RLS
ALTER TABLE stop_viability_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY viability_org_isolation ON stop_viability_scores
    FOR ALL USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

Data Conflicts & Resolution
-- ⚠️ CHECK IF EXISTS: conflicts, data_conflicts, or similar

CREATE TABLE IF NOT EXISTS data_conflicts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stop_id UUID REFERENCES bus_stops(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    field_name VARCHAR(100) NOT NULL, -- e.g., 'lane_count', 'speed_limit'
    
    -- Conflicting values
    osm_value TEXT,
    osm_confidence DECIMAL(3, 2),
    google_value TEXT,
    google_confidence DECIMAL(3, 2),
    manual_value TEXT,
    manual_confidence DECIMAL(3, 2),
    transport_malta_value TEXT,
    
    -- Resolution
    resolved_value TEXT,
    resolution_method VARCHAR(50), -- highest_confidence, newest, manual, average
    resolved_by VARCHAR(50), -- system, user_id
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT,
    
    -- Metadata
    conflict_severity VARCHAR(20), -- critical, high, medium, low
    requires_verification BOOLEAN DEFAULT FALSE,
    status VARCHAR(20) DEFAULT 'open', -- open, resolved, ignored
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conflicts_stop ON data_conflicts(stop_id);
CREATE INDEX IF NOT EXISTS idx_conflicts_status ON data_conflicts(status);
CREATE INDEX IF NOT EXISTS idx_conflicts_severity ON data_conflicts(conflict_severity);

-- Enable RLS
ALTER TABLE data_conflicts ENABLE ROW LEVEL SECURITY;
CREATE POLICY conflicts_org_isolation ON data_conflicts
    FOR ALL USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

API Request Logs
-- ⚠️ CHECK IF EXISTS: api_logs, request_logs, or similar

CREATE TABLE IF NOT EXISTS api_request_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    stop_id UUID REFERENCES bus_stops(id) ON DELETE SET NULL,
    
    api_provider VARCHAR(30), -- google_places, osm_overpass, transport_malta
    endpoint VARCHAR(200),
    request_type VARCHAR(20), -- nearby_search, find_place, geocode, overpass_query
    
    -- Request details
    request_params JSONB,
    request_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Response details
    response_status INT, -- HTTP status code
    response_data JSONB, -- Store response for analysis
    response_timestamp TIMESTAMP WITH TIME ZONE,
    response_time_ms INT,
    
    -- Result
    success BOOLEAN,
    error_message TEXT,
    results_count INT,
    
    -- Rate limiting tracking
    rate_limit_remaining INT,
    rate_limit_reset_at TIMESTAMP WITH TIME ZONE,
    
    -- Cost tracking (for paid APIs)
    estimated_cost DECIMAL(10, 4), -- Track API costs
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_logs_org ON api_request_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_api_logs_stop ON api_request_logs(stop_id);
CREATE INDEX IF NOT EXISTS idx_api_logs_provider ON api_request_logs(api_provider);
CREATE INDEX IF NOT EXISTS idx_api_logs_timestamp ON api_request_logs(request_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_api_logs_success ON api_request_logs(success);

-- Enable RLS (admins only)
ALTER TABLE api_request_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY api_logs_admin_only ON api_request_logs
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles 
            WHERE id = auth.uid() 
            AND organization_id = api_request_logs.organization_id
            AND role = 'admin'
        )
    );

Physical Site Assessments
-- ⚠️ CHECK IF EXISTS: assessments, site_assessments, site_visits, or similar

CREATE TABLE IF NOT EXISTS site_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stop_id UUID REFERENCES bus_stops(id) ON DELETE CASCADE,
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Assessment details
    assessment_date DATE NOT NULL,
    assessed_by UUID REFERENCES user_profiles(id),
    assessment_type VARCHAR(30), -- initial, detailed, verification, follow_up
    
    -- Photos and documents
    photo_urls TEXT[],
    document_urls TEXT[],
    
    -- Field measurements
    measured_pavement_width_m DECIMAL(4, 2),
    measured_road_width_m DECIMAL(4, 2),
    actual_lane_count INT,
    visibility_assessment TEXT,
    
    -- Ground conditions
    ground_type_observed VARCHAR(50),
    ground_stability_observed VARCHAR(30),
    utility_markers_visible BOOLEAN,
    utility_types_observed TEXT[],
    
    -- Planning observations
    nearby_heritage_sites TEXT[],
    existing_street_furniture TEXT[],
    planning_concerns TEXT,
    
    -- Structural feasibility
    structural_feasibility_rating VARCHAR(20), -- excellent, good, fair, poor, not_viable
    installation_complexity VARCHAR(20), -- simple, moderate, complex, very_complex
    estimated_installation_cost DECIMAL(10, 2),
    
    -- Recommendations
    recommendation TEXT,
    priority_score INT CHECK (priority_score BETWEEN 1 AND 10),
    approved_for_next_stage BOOLEAN,
    
    -- Metadata
    assessment_duration_minutes INT,
    weather_conditions VARCHAR(50),
    notes TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assessments_stop ON site_assessments(stop_id);
CREATE INDEX IF NOT EXISTS idx_assessments_org ON site_assessments(organization_id);
CREATE INDEX IF NOT EXISTS idx_assessments_date ON site_assessments(assessment_date DESC);

-- Enable RLS
ALTER TABLE site_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY assessments_org_isolation ON site_assessments
    FOR ALL USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

Correlation Analysis Cache
-- ⚠️ CHECK IF EXISTS: correlations, analysis_cache, or similar

CREATE TABLE IF NOT EXISTS correlation_analysis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    analysis_type VARCHAR(50), -- routes_passengers, commercial_traffic, passengers_traffic, etc.
    
    -- Statistical measures
    correlation_coefficient DECIMAL(5, 4), -- Pearson correlation (-1 to 1)
    r_squared DECIMAL(5, 4), -- R² value
    sample_size INT,
    
    -- Regression parameters (if applicable)
    slope DECIMAL(10, 4),
    intercept DECIMAL(10, 4),
    
    -- Data points used
    data_points JSONB, -- Array of {x, y} points
    
    -- Interpretation
    strength VARCHAR(20), -- strong, moderate, weak, none
    direction VARCHAR(20), -- positive, negative, none
    statistical_significance DECIMAL(5, 4), -- p-value
    
    -- Outliers detected
    outlier_stop_ids UUID[],
    outlier_notes TEXT,
    
    -- Metadata
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    calculation_parameters JSONB,
    notes TEXT,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_correlation_org ON correlation_analysis(organization_id);
CREATE INDEX IF NOT EXISTS idx_correlation_type ON correlation_analysis(analysis_type);
CREATE INDEX IF NOT EXISTS idx_correlation_date ON correlation_analysis(calculated_at DESC);

-- Enable RLS
ALTER TABLE correlation_analysis ENABLE ROW LEVEL SECURITY;
CREATE POLICY correlation_org_isolation ON correlation_analysis
    FOR ALL USING (organization_id IN (
        SELECT organization_id FROM user_profiles WHERE id = auth.uid()
    ));

2.2 Database Functions & Triggers
⚠️ ADAPT: Check if similar functions already exist before creating
Auto-update timestamps
-- ⚠️ CHECK IF EXISTS: Function might already be defined
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ⚠️ Apply to tables that don't already have this trigger
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bus_stops_updated_at BEFORE UPDATE ON bus_stops
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Repeat for all tables with updated_at column

Calculate overall viability score
-- ⚠️ CHECK IF EXISTS: Similar calculation function
CREATE OR REPLACE FUNCTION calculate_overall_viability_score(
    p_infrastructure_score INT,
    p_commercial_score INT,
    p_planning_score INT
)
RETURNS INT AS $$
BEGIN
    -- Weighted average: Commercial 45%, Planning 30%, Infrastructure 25%
    RETURN ROUND(
        (p_commercial_score * 0.45) + 
        (p_planning_score * 0.30) + 
        (p_infrastructure_score * 0.25)
    );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

Detect opposite direction stops
-- ⚠️ CHECK IF EXISTS: Similar stop-pairing function
CREATE OR REPLACE FUNCTION find_opposite_stops(p_stop_id UUID)
RETURNS TABLE (
    opposite_stop_id UUID,
    distance_meters DECIMAL,
    bearing_difference INT,
    confidence_score DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        bs2.id AS opposite_stop_id,
        ST_Distance(bs1.location, bs2.location)::DECIMAL AS distance_meters,
        ABS(bs1.bearing - bs2.bearing) AS bearing_difference,
        CASE 
            WHEN bs1.stop_name = bs2.stop_name 
                AND ST_Distance(bs1.location, bs2.location) < 50
                AND ABS(ABS(bs1.bearing - bs2.bearing) - 180) < 20
            THEN 0.95
            WHEN bs1.stop_name = bs2.stop_name 
                AND ST_Distance(bs1.location, bs2.location) < 50
            THEN 0.75
            ELSE 0.5
        END AS confidence_score
    FROM bus_stops bs1
    CROSS JOIN bus_stops bs2
    WHERE bs1.id = p_stop_id
        AND bs2.id != p_stop_id
        AND bs1.organization_id = bs2.organization_id
        AND ST_Distance(bs1.location, bs2.location) < 50
        AND ABS(ABS(bs1.bearing - bs2.bearing) - 180) < 30
    ORDER BY confidence_score DESC, distance_meters ASC
    LIMIT 3;
END;
$$ LANGUAGE plpgsql;

Nearby stops search
-- ⚠️ CHECK IF EXISTS: Similar spatial search function
CREATE OR REPLACE FUNCTION find_stops_within_radius(
    p_lat DECIMAL,
    p_lon DECIMAL,
    p_radius_meters INT DEFAULT 1000,
    p_organization_id UUID DEFAULT NULL
)
RETURNS TABLE (
    stop_id UUID,
    stop_name VARCHAR,
    distance_meters DECIMAL,
    bearing INT,
    daily_passengers INT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        bs.id,
        bs.stop_name,
        ST_Distance(
            ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography,
            bs.location
        )::DECIMAL AS distance_meters,
        bs.bearing,
        bs.daily_passengers
    FROM bus_stops bs
    WHERE ST_DWithin(
        ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography,
        bs.location,
        p_radius_meters
    )
    AND (p_organization_id IS NULL OR bs.organization_id = p_organization_id)
    ORDER BY distance_meters ASC;
END;
$$ LANGUAGE plpgsql;

________________________________________
3. Multi-Tenancy & User Access Patterns
⚠️ CRITICAL ADAPTATION POINT: This section assumes a certain auth structure. MUST adapt to existing implementation.
3.1 Multi-Tenant Architecture
Design Principles:
1.	Organization Isolation: Each organization's data is completely isolated
2.	Row-Level Security: Supabase RLS enforces access at database level
3.	Shared Schema: All organizations use same table structure (efficient)
4.	User Roles: Admin, Editor, Viewer roles with different permissions
⚠️ WINDSURF: Before implementing, document:
●	How is authentication currently handled? [ANSWER]
●	Does multi-tenancy already exist? [ANSWER]
●	What is the current user-to-organization relationship? [ANSWER]
●	Are RLS policies already in place? [ANSWER]
3.2 User Roles & Permissions
⚠️ ADAPT: Check if role system already exists. If so, extend it rather than replace it.
// ⚠️ FILE LOCATION: Determine where to place this
// Check if similar types already exist in: /types/user.ts, /lib/types.ts, etc.

// types/user.ts (or adapt to existing location)
export enum UserRole {
  ADMIN = 'admin',
  EDITOR = 'editor',
  VIEWER = 'viewer'
}

export interface UserPermissions {
  canEditStops: boolean;
  canDeleteStops: boolean;
  canImportData: boolean;
  canExportData: boolean;
  canManageUsers: boolean;
  canViewAnalytics: boolean;
  canTriggerApiRefresh: boolean;
  canApproveStops: boolean;
  canManageBilling: boolean;
}

export const rolePermissions: Record<UserRole, UserPermissions> = {
  [UserRole.ADMIN]: {
    canEditStops: true,
    canDeleteStops: true,
    canImportData: true,
    canExportData: true,
    canManageUsers: true,
    canViewAnalytics: true,
    canTriggerApiRefresh: true,
    canApproveStops: true,
    canManageBilling: true,
  },
  [UserRole.EDITOR]: {
    canEditStops: true,
    canDeleteStops: false,
    canImportData: true,
    canExportData: true,
    canManageUsers: false,
    canViewAnalytics: true,
    canTriggerApiRefresh: true,
    canApproveStops: false,
    canManageBilling: false,
  },
  [UserRole.VIEWER]: {
    canEditStops: false,
    canDeleteStops: false,
    canImportData: false,
    canExportData: true,
    canManageUsers: false,
    canViewAnalytics: true,
    canTriggerApiRefresh: false,
    canApproveStops: false,
    canManageBilling: false,
  },
};

3.3 Repository Pattern Implementation
⚠️ CRITICAL ADAPTATION: Check existing repository structure before implementing
// ⚠️ BEFORE CREATING: Check if BaseRepository already exists
// Possible locations: /lib/repositories/base.ts, /lib/db/base.repository.ts, etc.
// If it exists, EXTEND it rather than create new one

// lib/repositories/base.repository.ts (or adapt to existing location)
import { SupabaseClient } from '@supabase/supabase-js';

export abstract class BaseRepository<T> {
  constructor(
    protected supabase: SupabaseClient,
    protected tableName: string
  ) {}

  protected async getCurrentOrganizationId(): Promise<string> {
    // ⚠️ ADAPT: This might work differently in your existing setup
    const { data: { user } } = await this.supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    // ⚠️ ADAPT: Table and column names to match your schema
    const { data: profile } = await this.supabase
      .from('user_profiles') // ⚠️ Might be 'profiles' or 'users'
      .select('organization_id')
      .eq('id', user.id)
      .single();
    
    if (!profile) throw new Error('User profile not found');
    return profile.organization_id;
  }

  async findById(id: string): Promise<T | null> {
    const orgId = await this.getCurrentOrganizationId();
    
    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .eq('id', id)
      .eq('organization_id', orgId)
      .single();

    if (error) throw error;
    return data as T;
  }

  async findAll(filters?: Record<string, any>): Promise<T[]> {
    const orgId = await this.getCurrentOrganizationId();
    
    let query = this.supabase
      .from(this.tableName)
      .select('*')
      .eq('organization_id', orgId);

    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        query = query.eq(key, value);
      });
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as T[];
  }

  async create(entity: Partial<T>): Promise<T> {
    const orgId = await this.getCurrentOrganizationId();
    const { data: { user } } = await this.supabase.auth.getUser();

    const { data, error } = await this.supabase
      .from(this.tableName)
      .insert({
        ...entity,
        organization_id: orgId,
        created_by: user?.id,
      })
      .select()
      .single();

    if (error) throw error;
    return data as T;
  }

  async update(id: string, updates: Partial<T>): Promise<T> {
    const orgId = await this.getCurrentOrganizationId();
    const { data: { user } } = await this.supabase.auth.getUser();

    const { data, error } = await this.supabase
      .from(this.tableName)
      .update({
        ...updates,
        updated_by: user?.id,
      })
      .eq('id', id)
      .eq('organization_id', orgId)
      .select()
      .single();

    if (error) throw error;
    return data as T;
  }

  async delete(id: string): Promise<void> {
    const orgId = await this.getCurrentOrganizationId();

    const { error } = await this.supabase
      .from(this.tableName)
      .delete()
      .eq('id', id)
      .eq('organization_id', orgId);

    if (error) throw error;
  }
}

⚠️ BusStopRepository Implementation
// ⚠️ BEFORE CREATING: Check if BusStopRepository exists
// Possible locations: /lib/repositories/bus-stop.repository.ts, /lib/repositories/busStop.ts, etc.
// If it exists, ADD missing methods rather than replacing the file

// lib/repositories/bus-stop.repository.ts (or adapt to existing location)
import { BaseRepository } from './base.repository';
import { BusStop } from '@/types/bus-stop'; // ⚠️ Adapt to existing type location

export class BusStopRepository extends BaseRepository<BusStop> {
  constructor(supabase: SupabaseClient) {
    super(supabase, 'bus_stops'); // ⚠️ Adapt table name if different
  }

  // ⚠️ ADD this method if it doesn't exist
  async findByTMReference(tmRef: string): Promise<BusStop | null> {
    const orgId = await this.getCurrentOrganizationId();

    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .eq('tm_reference', tmRef) // ⚠️ Adapt column name
      .eq('organization_id', orgId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    return data as BusStop;
  }

  // ⚠️ ADD this method if it doesn't exist
  async findByLocality(locality: string): Promise<BusStop[]> {
    const orgId = await this.getCurrentOrganizationId();

    const { data, error } = await this.supabase
      .from(this.tableName)
      .select('*')
      .eq('locality', locality)
      .eq('organization_id', orgId)
      .order('stop_name');

    if (error) throw error;
    return data as BusStop[];
  }

  // ⚠️ ADD this method if it doesn't exist
  async findWithinRadius(
    lat: number,
    lon: number,
    radiusMeters: number
  ): Promise<BusStop[]> {
    const orgId = await this.getCurrentOrganizationId();

    const { data, error } = await this.supabase
      .rpc('find_stops_within_radius', {
        p_lat: lat,
        p_lon: lon,
        p_radius_meters: radiusMeters,
        p_organization_id: orgId,
      });

    if (error) throw error;
    return data as BusStop[];
  }

  // ⚠️ ADD remaining methods as needed...
}

________________________________________
4. API Integration Architecture
⚠️ ADAPTATION CHECKPOINT: Examine existing API integration before proceeding
4.1 API Client Structure
⚠️ WINDSURF: Document existing API clients:
●	Google Places client exists? Location: [PATH]
●	OSM/Overpass client exists? Location: [PATH]
●	Base API client pattern? Location: [PATH]
●	How are API keys managed? [ANSWER]
// ⚠️ BEFORE CREATING: Check if base API client exists
// Possible locations: /lib/api/base-client.ts, /lib/clients/base.ts, etc.

// lib/api-clients/base-api-client.ts (or adapt to existing location)
import { createClient } from '@supabase/supabase-js';

export abstract class BaseAPIClient {
  protected supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  protected async logAPIRequest(
    provider: string,
    endpoint: string,
    requestType: string,
    params: any,
    success: boolean,
    response: any,
    error?: string,
    stopId?: string
  ): Promise<void> {
    // ⚠️ ADAPT: Check if logging is already implemented differently
    const { data: { user } } = await this.supabase.auth.getUser();
    const { data: profile } = await this.supabase
      .from('user_profiles') // ⚠️ Adapt table name
      .select('organization_id')
      .eq('id', user?.id)
      .single();

    await this.supabase.from('api_request_logs').insert({
      organization_id: profile?.organization_id,
      stop_id: stopId,
      api_provider: provider,
      endpoint,
      request_type: requestType,
      request_params: params,
      response_status: response?.status,
      response_data: success ? response?.data : null,
      response_time_ms: response?.responseTime,
      success,
      error_message: error,
      results_count: response?.results?.length || 0,
    });
  }

  protected async sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

4.2 Google Places API Client
⚠️ CRITICAL: Check if Google Places integration already exists before implementing
// ⚠️ CHECK FIRST: Does Google Places client already exist?
// If YES: Extend existing client with missing methods
// If NO: Create new file at appropriate location

// lib/api-clients/google-places-client.ts (or adapt to existing)
import { BaseAPIClient } from './base-api-client';
import { Client } from '@googlemaps/google-maps-services-js';

// ... (Full implementation as shown in original document)
// ⚠️ Key adaptation points:
// - Match existing error handling patterns
// - Use existing rate limiting if it exists
// - Adapt logging to match existing patterns

4.3 OpenStreetMap (Overpass API) Client
⚠️ CHECK: OSM client implementation status
// ⚠️ CHECK FIRST: Does OSM/Overpass client exist?
// If YES: Extend with missing methods
// If NO: Create at appropriate location

// lib/api-clients/osm-client.ts (or adapt to existing)
// ... (Full implementation as shown in original document)

________________________________________
5. Data Enrichment Pipeline
⚠️ MAJOR ADAPTATION AREA: This is likely new functionality - integrate carefully
5.1 Enrichment Service Architecture
⚠️ WINDSURF: Before implementing:
●	Check if any enrichment logic exists [YES/NO]
●	Document existing background job setup [ANSWER]
●	Identify where to place enrichment service [PATH]
// ⚠️ LOCATION TO DETERMINE: Where do services go in your project?
// Common locations: /lib/services/, /services/, /lib/core/, etc.

// lib/services/enrichment.service.ts (or adapt to existing location)
// ... (Full EnrichmentService implementation from original document)
// ⚠️ Key adaptation points:
// - Match existing service patterns
// - Use existing repository instances
// - Adapt to existing background job system
// - Match existing error handling

________________________________________
6. Conflict Resolution & Data Validation
⚠️ ADAPTATION: New functionality - ensure it fits existing patterns
// lib/services/conflict-resolution.service.ts
// ... (Full implementation from original document)

________________________________________
7. Cross-Validation & Correlation Analysis
⚠️ NEW FEATURE: Ensure proper integration
// lib/services/correlation-analysis.service.ts
// ... (Full implementation from original document)

// lib/services/validation.service.ts
// ... (Full implementation from original document)

________________________________________
8. Scoring & Calculation Engines
8.1 Malta-Specific Calculation Constants
// ⚠️ LOCATION: Determine where constants should go
// Common locations: /lib/constants/, /config/, /lib/config/, etc.

// lib/constants/malta-calculations.ts (or adapt to existing location)

export const MALTA_CONSTANTS = {
  // Traffic multipliers by road type
  TRAFFIC_MULTIPLIERS: {
    primary: 1.5,
    secondary: 1.2,
    tertiary: 1.0,
    residential: 0.5,
    unclassified: 0.7,
  },

  // Average vehicle occupancy in Malta
  VEHICLE_OCCUPANCY: 1.3,

  // Congestion multiplier (Malta has high congestion)
  CONGESTION_MULTIPLIER: 1.5,

  // Seasonal multipliers for Malta tourism
  SEASONAL_MULTIPLIERS: {
    summer: 1.8, // Jun-Sep
    shoulder: 1.2, // Mar-May, Oct
    winter: 0.8, // Nov-Feb
  },

  // Locality commercial multipliers
  LOCALITY_MULTIPLIERS: {
    valletta: 2.0,
    sliema: 1.8,
    st_julians: 1.8,
    bugibba: 1.6,
    gzira: 1.3,
    msida: 1.2,
    mosta: 1.0,
    birkirkara: 1.0,
  },

  // Average bus wait time in Malta (minutes)
  AVERAGE_WAIT_TIME_MINUTES: 10,

  // Impressions per hour while waiting
  IMPRESSIONS_PER_HOUR_WAITING: 50,

  // Route diversity multiplier
  ROUTE_MULTIPLIER_BASE: 0.1, // +10% per additional route

  // CPM targets for Malta market (EUR)
  CPM_RANGE: {
    low: 3.0,
    target: 5.0,
    high: 8.0,
  },

  // Pavement requirements (meters)
  PAVEMENT_REQUIREMENTS: {
    standard_shelter: 2.0,
    slim_shelter: 1.5,
    pole_mounted: 0.5,
  },

  // Malta geographic bounds
  BOUNDS: {
    lat_min: 35.8,
    lat_max: 36.1,
    lon_min: 14.1,
    lon_max: 14.6,
  },
};

export const POI_CATEGORY_WEIGHTS = {
  retail: 1.5,
  dining: 1.3,
  office: 1.2,
  tourist_attraction: 1.4,
  accommodation: 1.3,
  entertainment: 1.1,
  finance: 1.0,
  healthcare: 0.8,
  education: 0.8,
  transport: 0.7,
  other: 0.5,
};

export const VIABILITY_SCORE_WEIGHTS = {
  commercial: 0.45,
  planning: 0.30,
  infrastructure: 0.25,
};

export const INFRASTRUCTURE_SCORE_WEIGHTS = {
  roadAccess: 0.15,
  pavementWidth: 0.30, // Critical in Malta
  planningLikelihood: 0.25,
  groundSuitability: 0.15,
  visibility: 0.10,
  utilityRisk: 0.05,
};

export const COMMERCIAL_SCORE_WEIGHTS = {
  audienceVolume: 0.40, // Passenger count
  audienceQuality: 0.25, // POI density and types
  transitConnectivity: 0.20, // Routes and frequency
  localityMultiplier: 0.15, // Location desirability
};

________________________________________
9. UI Components & User Workflows
⚠️ CRITICAL ADAPTATION AREA: Must integrate with existing UI framework
9.1 Pre-Implementation UI Analysis
⚠️ WINDSURF: Before building any UI components, document:
1.	UI Framework: What is currently used? [shadcn/ui, Material-UI, Custom, etc.]
2.	Component Location: Where do components live? [/components/, /app/components/, etc.]
3.	Styling Approach: What styling is used? [Tailwind, CSS Modules, styled-components, etc.]
4.	State Management: How is data fetched and managed? [SWR, React Query, useState, etc.]
5.	Routing: App Router or Pages Router? [ANSWER]
6.	Existing Bus Stop UI: What already exists? [ANSWER]
9.2 Key UI Components to Build/Modify
⚠️ ADAPT: Use existing component patterns and libraries
Dashboard Overview
// ⚠️ CHECK: Where do pages live in your project?
// App Router: /app/dashboard/page.tsx
// Pages Router: /pages/dashboard.tsx or /pages/dashboard/index.tsx

// app/dashboard/page.tsx (or adapt to existing structure)
import { StopOverviewStats } from '@/components/dashboard/stop-overview-stats';
import { ViabilityDistribution } from '@/components/dashboard/viability-distribution';
import { TopStopsTable } from '@/components/dashboard/top-stops-table';
import { CorrelationInsights } from '@/components/dashboard/correlation-insights';
import { DataQualityIndicator } from '@/components/dashboard/data-quality-indicator';

// ⚠️ ADAPT: Match existing page structure and layout patterns
export default function DashboardPage() {
  return (
    <div className="space-y-6"> {/* ⚠️ Adapt styling classes */}
      <h1 className="text-3xl font-bold">Bus Stop Portfolio Overview</h1>
      
      {/* Key Metrics */}
      <StopOverviewStats />
      
      {/* Viability Distribution Chart */}
      <ViabilityDistribution />
      
      {/* Data Quality Overview */}
      <DataQualityIndicator />
      
      {/* Top Priority Stops */}
      <TopStopsTable />
      
      {/* Correlation Analysis Insights */}
      <CorrelationInsights />
    </div>
  );
}

Bus Stop List View
// ⚠️ ADAPT: Match existing component structure
// ⚠️ USE: Existing table/data-grid component if available

// components/stops/bus-stop-list.tsx (or adapt to existing location)
'use client';

import { useState, useEffect } from 'react';
import { BusStopRepository } from '@/lib/repositories/bus-stop.repository';
import { createClient } from '@/lib/supabase/client';
// ⚠️ ADAPT: Import existing UI components
// import { DataTable } from '@/components/ui/data-table'; // If using shadcn/ui
// import { Button } from '@/components/ui/button';
// import { Badge } from '@/components/ui/badge';

export function BusStopList() {
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    locality: null,
    viabilityTier: null,
    status: null,
    minScore: null,
  });

  // ⚠️ ADAPT: Use existing Supabase client initialization pattern
  const supabase = createClient();
  const repository = new BusStopRepository(supabase);

  useEffect(() => {
    loadStops();
  }, [filters]);

  const loadStops = async () => {
    setLoading(true);
    try {
      const data = await repository.getStopsWithScores(filters);
      setStops(data);
    } catch (error) {
      console.error('Error loading stops:', error);
      // ⚠️ ADAPT: Use existing error handling/toast notification pattern
    } finally {
      setLoading(false);
    }
  };

  // ⚠️ ADAPT: Column definitions to match existing table component API
  const columns = [
    {
      accessorKey: 'tm_reference',
      header: 'TM Ref',
    },
    {
      accessorKey: 'stop_name',
      header: 'Stop Name',
    },
    {
      accessorKey: 'locality',
      header: 'Locality',
    },
    {
      accessorKey: 'daily_passengers',
      header: 'Daily Passengers',
      cell: ({ row }) => row.original.daily_passengers?.toLocaleString() || '-',
    },
    {
      accessorKey: 'route_count',
      header: 'Routes',
    },
    {
      accessorKey: 'scores.overall_score',
      header: 'Score',
      cell: ({ row }) => {
        const score = row.original.scores?.[0]?.overall_score;
        return score ? (
          <Badge variant={getScoreVariant(score)}>{score}/100</Badge>
        ) : '-';
      },
    },
    // ... more columns
  ];

  return (
    <div className="space-y-4">
      {/* ⚠️ ADAPT: Use existing filter components */}
      <div className="flex gap-4">
        {/* Filter components */}
      </div>

      {/* ⚠️ ADAPT: Use existing table component */}
      <DataTable columns={columns} data={stops} loading={loading} />
    </div>
  );
}

// Helper functions
function getScoreVariant(score: number) {
  if (score >= 80) return 'success';
  if (score >= 60) return 'default';
  if (score >= 40) return 'warning';
  return 'destructive';
}

Bus Stop Detail View
// ⚠️ ADAPT: Match existing detail page patterns

// app/stops/[id]/page.tsx (or adapt to existing routing)
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
// ... (Full implementation from original document)
// ⚠️ Key adaptation points:
// - Use existing tab/accordion component
// - Match existing card/section styling
// - Use existing map component if available
// - Adapt button and action patterns

Map Component with Stop Markers
// ⚠️ CHECK: Is there already a map component?
// If YES: Extend it to support bus stop markers
// If NO: Determine which map library to use (Leaflet, Mapbox, Google Maps)

// components/stops/stop-map.tsx (or adapt to existing)
'use client';

import { useEffect, useRef } from 'react';
// ⚠️ ADAPT: Use existing map library
// import L from 'leaflet'; // If using Leaflet
// import 'leaflet/dist/leaflet.css';

export function StopMap({ stop, stops, height = 400 }) {
  // ⚠️ ADAPT: Implementation based on existing map library
  // Full implementation from original document
}

________________________________________
10. Additional Data Sources
10.1 Recommended Data Sources for Enhanced Reliability
Priority Matrix for Integration:
Data Source	Priority	Cost	Complexity	Impact on Reliability
Transport Malta	HIGH	Low	Medium	Very High
Malta Planning Authority	HIGH	Low	Medium	Very High
NSO Demographics	MEDIUM	Low	Low	Medium
MTA Tourism Stats	MEDIUM	Low	Low	Medium
Cruise Port Schedule	MEDIUM	Low	Low	Medium (Valletta only)
Weather API	LOW	Low	Low	Low
Mobile Network Data	LOW	High	High	High
Waze/TomTom	LOW	Medium	Medium	Medium
Social Media	LOW	Low	Medium	Low
Business Registry	LOW	Low	Medium	Low
________________________________________
11. Implementation Roadmap
⚠️ CRITICAL: This roadmap must be adapted based on existing functionality
Pre-Phase: Current State Assessment (Week 0)
⚠️ WINDSURF MUST COMPLETE BEFORE PHASE 1
●	[ ] Complete codebase analysis (Section 1.2)
●	[ ] Document all existing features
●	[ ] Create integration mapping table
●	[ ] Identify all breaking change risks
●	[ ] Establish testing baseline
●	[ ] Create adapted implementation plan
Phase 1: Foundation (Weeks 1-2)
Goal: Establish core data model and basic enrichment
⚠️ ADAPT: Skip any steps for features that already exist
Tasks:
1.	⚠️ Review existing Supabase schema
2.	⚠️ Implement ONLY missing tables from Section 2
3.	⚠️ Add RLS policies (only for new tables)
4.	⚠️ Create database functions (check for existing first)
5.	⚠️ Extend existing repositories (don't replace)
6.	⚠️ Create BusStopRepository methods (add missing only)
7.	⚠️ Extend API clients (don't replace if exist)
8.	⚠️ Implement API request logging (if doesn't exist)
Deliverables:
●	✅ Complete database schema (with existing + new)
●	✅ Working repository layer (extended, not replaced)
●	✅ API clients with rate limiting (integrated with existing)
⚠️ Success Criteria:
●	All existing functionality still works
●	New tables integrate smoothly
●	No breaking changes to existing code
Phase 2: Data Enrichment (Weeks 3-4)
Goal: Build automated enrichment pipeline
⚠️ ADAPT: Integrate with existing background job system
Tasks:
1.	⚠️ Implement EnrichmentService (using existing patterns)
2.	⚠️ Create background job (adapt to existing job system)
3.	⚠️ Build conflict detection system
4.	⚠️ Implement data validation rules
5.	⚠️ Test enrichment on sample stops (10-20)
6.	⚠️ Tune calculation parameters for Malta
7.	⚠️ Set up enrichment monitoring/logging
Deliverables:
●	✅ Working enrichment pipeline
●	✅ Enriched data for test stops
●	✅ Validation reports
⚠️ Success Criteria:
●	Enrichment runs without errors
●	Data quality meets thresholds
●	No impact on existing features
Phase 3: Scoring & Calculations (Weeks 5-6)
Goal: Implement viability scoring and CPM calculations
Tasks:
1.	⚠️ Implement infrastructure scoring
2.	⚠️ Implement commercial scoring
3.	⚠️ Implement planning likelihood scoring
4.	⚠️ Build impression calculation engine
5.	⚠️ Implement CPM calculation
6.	⚠️ Create correlation analysis service
7.	⚠️ Run correlation analyses on enriched data
8.	⚠️ Validate calculations against expected ranges
Deliverables:
●	✅ Complete scoring system
●	✅ CPM calculations for all stops
●	✅ Correlation analysis reports
Phase 4: UI Development (Weeks 7-9)
Goal: Build user-facing interface
⚠️ CRITICAL: Integrate with existing UI, don't replace
Tasks:
1.	⚠️ Extend dashboard (don't replace existing)
2.	⚠️ Enhance bus stop list (add new features)
3.	⚠️ Extend bus stop detail page
4.	⚠️ Integrate/enhance map component
5.	⚠️ Add infrastructure data display
6.	⚠️ Add commercial context display
7.	⚠️ Add viability scores visualization
8.	⚠️ Create conflicts panel
9.	⚠️ Create site assessments interface
10.	⚠️ Add data quality indicators
Deliverables:
●	✅ Enhanced UI (not replaced)
●	✅ Interactive map (integrated)
●	✅ Data visualization components
⚠️ Success Criteria:
●	Existing UI still works
●	New features integrate seamlessly
●	Consistent design language
Phase 5: Advanced Features (Weeks 10-12)
Goal: Add validation, reporting, and optimization
Tasks:
1.	⚠️ Implement batch validation
2.	⚠️ Create validation reports
3.	⚠️ Build opposite stop detection
4.	⚠️ Implement stop pairing workflow
5.	⚠️ Create export functionality (CSV, PDF reports)
6.	⚠️ Build priority scoring for site assessments
7.	⚠️ Enhance user roles and permissions (extend existing)
8.	⚠️ Add audit logging for data changes
9.	⚠️ Create API endpoints for external integrations
10.	⚠️ Performance optimization
Deliverables:
●	✅ Validation system
●	✅ Reporting capabilities
●	✅ Optimized performance
Phase 6: Integration & Testing (Weeks 13-14)
Goal: Integrate additional data sources and test thoroughly
Tasks:
1.	⏳ Integrate Transport Malta data (if available)
2.	⏳ Integrate Malta Planning Authority GIS data
3.	⏳ Add NSO demographic data
4.	⏳ Implement MTA tourism data integration
5.	⏳ Comprehensive testing (unit, integration, E2E)
6.	⏳ Regression testing (ensure existing features work)
7.	⏳ Performance testing with full dataset
8.	⏳ Security audit
9.	⏳ Documentation completion
Deliverables:
●	✅ Additional data sources integrated
●	✅ Comprehensive test coverage
●	✅ All existing features verified working
●	✅ Complete documentation
Phase 7: Launch & Iteration (Week 15+)
Goal: Deploy to production and gather feedback
Tasks:
1.	⏳ Production deployment (staged rollout recommended)
2.	⏳ Monitor enrichment jobs
3.	⏳ Gather user feedback
4.	⏳ Iterate on calculations based on field assessments
5.	⏳ Refine scoring algorithms
6.	⏳ Add requested features
7.	⏳ Optimize API costs
8.	⏳ Plan programmatic integration
Deliverables:
●	✅ Live production platform
●	✅ Feedback-driven improvements
●	✅ Roadmap for programmatic features
________________________________________
12. Testing & Validation Strategy
⚠️ CRITICAL: Must include regression testing for existing features
12.1 Testing Priorities
1.	Regression Testing: Ensure existing functionality still works
2.	Integration Testing: Verify new features integrate properly
3.	Unit Testing: Test new components in isolation
4.	E2E Testing: Verify complete workflows
12.2 Regression Test Checklist
⚠️ MUST VERIFY before deploying each phase:
●	[ ] Existing user authentication still works
●	[ ] Existing bus stop CRUD operations still work
●	[ ] Existing pages load without errors
●	[ ] Existing API endpoints still function
●	[ ] Existing database queries still return correct data
●	[ ] Existing user permissions still enforced
●	[ ] Performance hasn't degraded
●	[ ] No console errors introduced
12.3 Unit Testing
⚠️ ADAPT: Use existing testing framework
// ⚠️ CHECK: What testing framework is used?
// Jest? Vitest? Other?
// Match existing test patterns

// __tests__/repositories/bus-stop.repository.test.ts
// ... (Testing implementation from original document)

________________________________________
13. Critical Implementation Notes
13.1 What MUST Be Done
⚠️ BEFORE ANY IMPLEMENTATION:
1.	Complete Current State Analysis (Section 1.2)
○	Document everything that exists
○	Create integration plan
○	Identify all risks
2.	Database Schema Migration
○	ONLY add missing tables
○	Use ALTER TABLE for existing tables
○	Test migrations on dev environment first
○	Create rollback scripts
3.	Repository Pattern
○	Extend existing repositories
○	Don't replace working code
○	Add methods incrementally
○	Test each addition
4.	API Integration
○	Check what already exists
○	Integrate, don't replace
○	Match existing patterns
○	Preserve existing functionality
5.	UI Components
○	Use existing component library
○	Match existing design patterns
○	Extend existing pages
○	Don't break existing routes
13.2 What Should Be Avoided
❌ NEVER DO THESE:
1.	Don't Drop Existing Tables
○	Always use ALTER TABLE ADD COLUMN
○	Never DROP and recreate
○	Preserve existing data
2.	Don't Rename Existing Code
○	Adapt spec to existing names
○	Don't force new naming
○	Consistency with existing > consistency with spec
3.	Don't Replace Working Auth
○	Work with existing system
○	Extend, don't rebuild
○	Respect existing sessions
4.	Don't Break Existing UI
○	Add new pages, don't replace
○	Extend components, don't rebuild
○	Preserve existing routes
5.	Don't Ignore Existing Patterns
○	Match existing code style
○	Use existing conventions
○	Follow established practices
13.3 Integration Principles
✅ ALWAYS FOLLOW:
1.	Analyze First: Understand before changing
2.	Extend, Don't Replace: Add to existing
3.	Test Backward Compatibility: Ensure nothing breaks
4.	Document Changes: Track what was modified
5.	Incremental Updates: Small changes, frequent testing
6.	Preserve Data: Never lose existing data
7.	Match Patterns: Follow existing conventions
8.	Communicate: Discuss breaking changes with team
________________________________________
14. Next Steps & Action Items
Immediate Actions (This Week)
⚠️ WINDSURF: Complete these BEFORE any implementation
1.	Analyze Current State
○	[ ] Export current Supabase schema
○	[ ] Document existing tables/fields
○	[ ] List existing repositories
○	[ ] Document existing API integrations
○	[ ] Map existing UI components
○	[ ] Review existing authentication
○	[ ] Document existing routing
2.	Create Integration Plan
○	[ ] Map existing → proposed features
○	[ ] Identify gaps (what needs to be built)
○	[ ] Flag potential conflicts
○	[ ] Plan database migrations
○	[ ] Design integration approach
3.	Risk Assessment
○	[ ] Identify breaking change risks
○	[ ] Plan mitigation strategies
○	[ ] Create rollback procedures
○	[ ] Establish testing checkpoints
Short Term (Next 2 Weeks)
1.	Database Updates
○	[ ] Create migration scripts
○	[ ] Test on dev environment
○	[ ] Execute migrations
○	[ ] Verify data integrity
2.	Repository Extensions
○	[ ] Add missing repository methods
○	[ ] Test new methods
○	[ ] Verify existing methods work
○	[ ] Document changes
3.	API Integration
○	[ ] Set up API clients
○	[ ] Test with sample data
○	[ ] Implement rate limiting
○	[ ] Add logging
Medium Term (Next Month)
1.	Enrichment Pipeline
○	[ ] Build enrichment service
○	[ ] Test with 10-20 stops
○	[ ] Tune calculations
○	[ ] Monitor performance
2.	Validation System
○	[ ] Implement validation rules
○	[ ] Create reports
○	[ ] Build correlation analysis
○	[ ] Test with full dataset
3.	UI Enhancements
○	[ ] Extend existing pages
○	[ ] Add new visualizations
○	[ ] Implement filtering
○	[ ] User testing
________________________________________
15. Success Metrics
Integration Success Metrics
⚠️ PRIMARY METRIC: No existing functionality broken
●	Breaking Changes: 0
●	Regression Bugs: 0
●	Data Loss: 0
●	Downtime: 0
Data Quality Metrics
●	Data Completeness: >90% of stops have all critical fields
●	Confidence Scores: Average confidence >0.75
●	Validation Pass Rate: >95% of stops pass validation
●	Correlation Strength: Routes-Passengers R² >0.7
Platform Performance Metrics
●	Enrichment Success Rate: >95%
●	API Error Rate: <5%
●	Page Load Time: <2 seconds (not slower than before)
●	Enrichment Time: <5 minutes per stop
Business Outcome Metrics
●	Stops Analyzed: 500+ Malta bus stops
●	High-Viability Stops Identified: 50-100 stops with score >80
●	Site Assessments Prioritized: Top 50 stops ranked
●	Investment Decisions Supported: Data-driven ROI calculations
________________________________________
Conclusion
This implementation brief provides a complete roadmap for enhancing the Malta Bus Stop Outdoor Media Platform.
⚠️ CRITICAL SUCCESS FACTORS:
1.	Thorough Analysis First: Understand what exists before changing
2.	Extend, Don't Replace: Build on existing foundation
3.	Test Continuously: Verify nothing breaks
4.	Communicate Often: Discuss changes with team
5.	Document Everything: Track all modifications
6.	Iterate Incrementally: Small steps, frequent validation
The key to success is respecting existing work while adding new capabilities. Every section of this document must be adapted to fit the existing codebase structure, patterns, and conventions.
Remember:
●	The goal is to enhance, not rebuild
●	Existing functionality takes priority over new features
●	Data integrity is paramount
●	User experience should improve, not degrade
●	Team collaboration is essential
________________________________________
Document Metadata
Version: 1.0 (Adaptation-Ready)
Last Updated: November 2025
Status: Ready for Current State Analysis
Next Review: After Pre-Phase Analysis Complete
⚠️ IMPORTANT: This document should not be used for implementation until Windsurf completes the Pre-Phase Analysis (Week 0) and creates an adapted implementation plan based on the actual current state of the codebase.
________________________________________
Appendix A: Adaptation Checklist
Use this checklist as you go through each section:
For Each Feature/Component:
●	[ ] Does this exist in current codebase?
●	[ ] If yes, where is it located?
●	[ ] What modifications are needed?
●	[ ] Are there naming conflicts?
●	[ ] Will this break existing functionality?
●	[ ] How will this integrate?
●	[ ] What tests are needed?
●	[ ] Is rollback plan in place?
Before Deploying:
●	[ ] All regression tests pass
●	[ ] New features tested
●	[ ] Integration points verified
●	[ ] Performance benchmarks met
●	[ ] Security audit complete
●	[ ] Documentation updated
●	[ ] Team review complete
●	[ ] Rollback plan ready
________________________________________
END OF DOCUMENT

This complete markdown document is now ready to be downloaded. It includes:

1. **Critical preamble** instructing Windsurf to analyze existing code first
2. **Adaptation warnings** throughout (⚠️ markers)
3. **Complete technical specification** from all previous sections
4. **Integration guidance** to prevent breaking existing functionality
5. **Detailed implementation roadmap** with adaptation checkpoints
6. **Testing strategies** including regression testing
7. **Success metrics** focused on safe integration

The document emphasizes **extending rather than replacing** existing functionality and requires a thorough **current state analysis** before any implementation begins.


