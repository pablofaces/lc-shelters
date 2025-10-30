// Traffic Priority Scoring System - TypeScript Entity Types
// Phase 1: Foundation (Week 1-2)
// File: src/domain/entities/traffic-priority.ts

import { BaseEntity } from './common';

// =====================================================
// POTENTIAL SITES (2000+ bus stop locations)
// =====================================================

export interface PotentialSite extends BaseEntity {
  site_code: string;
  site_name: string;
  location: GeoJSON.Point; // PostGIS geography point
  latitude: number;
  longitude: number;

  // Bus passenger data (for Council scoring)
  annual_bus_passengers?: number;
  bus_passengers_monthly?: number;
}

export interface CreatePotentialSiteData {
  site_code: string;
  site_name: string;
  latitude: number;
  longitude: number;
  annual_bus_passengers?: number;
  bus_passengers_monthly?: number;
}

export interface UpdatePotentialSiteData {
  site_name?: string;
  annual_bus_passengers?: number;
  bus_passengers_monthly?: number;
}

// =====================================================
// TRAFFIC DATA (TomTom results, versioned)
// =====================================================

export interface SiteTrafficData extends BaseEntity {
  site_id: string;
  site?: PotentialSite; // Populated by joins

  // TomTom data
  functional_road_class?: number; // 0-8 (0=Motorway, 8=Other)
  road_class_name?: string;
  street_name?: string;
  speed_limit?: number; // km/h
  segment_length?: number; // meters
  segment_shape?: GeoJSON.LineString; // GeoJSON line geometry

  // Traffic metrics
  total_probe_count?: number; // Total vehicle passages
  average_daily_traffic?: number; // Calculated daily average
  hourly_traffic?: Record<string, number>; // Optional: hourly breakdown

  // Data versioning
  quarter?: string; // e.g., 'Q4_2024', 'Q1_2025'
  is_baseline?: boolean; // First data import
  is_current?: boolean; // Latest data for this site

  // Metadata
  data_source?: string; // 'tomtom', 'manual'
  confidence_score?: number; // 0.00-1.00
  imported_at?: string;
}

export interface CreateSiteTrafficData {
  site_id: string;
  functional_road_class?: number;
  road_class_name?: string;
  street_name?: string;
  speed_limit?: number;
  segment_length?: number;
  segment_shape?: GeoJSON.LineString;
  total_probe_count?: number;
  average_daily_traffic?: number;
  hourly_traffic?: Record<string, number>;
  quarter?: string;
  is_baseline?: boolean;
  is_current?: boolean;
  data_source?: string;
  confidence_score?: number;
}

export interface UpdateSiteTrafficData {
  functional_road_class?: number;
  road_class_name?: string;
  street_name?: string;
  speed_limit?: number;
  segment_length?: number;
  segment_shape?: GeoJSON.LineString;
  total_probe_count?: number;
  average_daily_traffic?: number;
  hourly_traffic?: Record<string, number>;
  quarter?: string;
  is_baseline?: boolean;
  is_current?: boolean;
  confidence_score?: number;
}

// =====================================================
// COUNCIL PRIORITY SCORES (public service focus)
// =====================================================

export interface SiteCouncilPriorityScore extends BaseEntity {
  site_id: string;
  site?: PotentialSite; // Populated by joins

  // Scoring components (70% passengers + 15% accessibility + 15% coverage)
  bus_passenger_score?: number; // 0.000-1.000
  accessibility_score?: number; // 0.000-1.000
  service_coverage_score?: number; // 0.000-1.000

  // Overall score and tier
  overall_score: number; // 0.000-1.000
  priority_tier: number; // 1-10 (1=highest priority)

  // Metadata
  calculated_at?: string;
}

export interface CreateSiteCouncilPriorityScore {
  site_id: string;
  bus_passenger_score?: number;
  accessibility_score?: number;
  service_coverage_score?: number;
  overall_score: number;
  priority_tier: number;
}

export interface UpdateSiteCouncilPriorityScore {
  bus_passenger_score?: number;
  accessibility_score?: number;
  service_coverage_score?: number;
  overall_score?: number;
  priority_tier?: number;
}

// =====================================================
// FACES PRIORITY SCORES (commercial focus, Faces-only)
// =====================================================

export interface SiteFacesPriorityScore extends BaseEntity {
  site_id: string;
  site?: PotentialSite; // Populated by joins

  // Scoring components (35% traffic + 20% road class + 30% passengers + 10% peak + 5% consistency)
  traffic_volume_score?: number; // 0.000-1.000
  road_classification_score?: number; // 0.000-1.000
  bus_passenger_score?: number; // 0.000-1.000
  peak_hour_score?: number; // 0.000-1.000
  consistency_score?: number; // 0.000-1.000

  // Commercial metrics
  estimated_monthly_revenue?: number; // € per month
  estimated_yearly_revenue?: number; // € per year

  // Overall score and tier
  overall_score: number; // 0.000-1.000
  priority_tier: number; // 1-10 (1=highest priority)

  // Metadata
  calculated_at?: string;
}

export interface CreateSiteFacesPriorityScore {
  site_id: string;
  traffic_volume_score?: number;
  road_classification_score?: number;
  bus_passenger_score?: number;
  peak_hour_score?: number;
  consistency_score?: number;
  estimated_monthly_revenue?: number;
  estimated_yearly_revenue?: number;
  overall_score: number;
  priority_tier: number;
}

export interface UpdateSiteFacesPriorityScore {
  traffic_volume_score?: number;
  road_classification_score?: number;
  bus_passenger_score?: number;
  peak_hour_score?: number;
  consistency_score?: number;
  estimated_monthly_revenue?: number;
  estimated_yearly_revenue?: number;
  overall_score?: number;
  priority_tier?: number;
}

// =====================================================
// SHELVED PROJECTS REGISTRY (future co-funding)
// =====================================================

export interface ShelvedProject extends BaseEntity {
  project_id: string;
  project?: any; // Reference to Project entity

  // Priority scores at time of shelving
  council_priority_tier?: number;
  faces_priority_tier?: number;

  // Decision metadata
  shelved_reason?: string;
  shelved_by?: string; // User ID
  shelved_at?: string;

  // Co-funding potential
  cofunding_candidate?: boolean;
  cofunding_potential_score?: number; // 0.000-1.000

  // Review tracking
  last_reviewed_at?: string;
  next_review_date?: string;
}

export interface CreateShelvedProject {
  project_id: string;
  council_priority_tier?: number;
  faces_priority_tier?: number;
  shelved_reason?: string;
  cofunding_candidate?: boolean;
  cofunding_potential_score?: number;
  next_review_date?: string;
}

export interface UpdateShelvedProject {
  shelved_reason?: string;
  cofunding_candidate?: boolean;
  cofunding_potential_score?: number;
  next_review_date?: string;
  last_reviewed_at?: string;
}

// =====================================================
// TOMTOM JOB QUEUE (async processing)
// =====================================================

export type JobStatus = 'pending' | 'submitted' | 'processing' | 'completed' | 'failed' | 'cancelled';
export type JobType = 'bulk_import' | 'manual_refresh';

export interface TomTomJob extends BaseEntity {
  site_id: string;
  site?: PotentialSite; // Populated by joins

  // Job tracking
  tomtom_job_id?: string; // TomTom's job identifier
  job_status: JobStatus;
  job_type: JobType;

  // Request data
  request_payload?: Record<string, any>; // Original request sent to TomTom
  date_range?: {
    from: string;
    to: string;
  };

  // Response data
  response_data?: Record<string, any>; // TomTom response (when completed)
  error_message?: string;

  // Processing metadata
  submitted_at?: string;
  completed_at?: string;
  processing_attempts: number;
  max_attempts: number;
}

export interface CreateTomTomJob {
  site_id: string;
  job_status?: JobStatus;
  job_type?: JobType;
  request_payload?: Record<string, any>;
  date_range?: {
    from: string;
    to: string;
  };
  max_attempts?: number;
}

export interface UpdateTomTomJob {
  tomtom_job_id?: string;
  job_status?: JobStatus;
  response_data?: Record<string, any>;
  error_message?: string;
  submitted_at?: string;
  completed_at?: string;
  processing_attempts?: number;
}

// =====================================================
// TRAFFIC DATA REFRESH LOG (manual refresh tracking)
// =====================================================

export type RefreshReason = 'stale_data' | 'high_value_project' | 'tier_mismatch' | 'area_development' | 'manual';

export interface TrafficDataRefreshLog extends BaseEntity {
  site_id: string;
  site?: PotentialSite; // Populated by joins

  // Before/after comparison
  old_faces_tier?: number;
  new_faces_tier?: number;
  tier_change?: number; // Positive = improved, Negative = worsened

  // Data changes
  old_daily_traffic?: number;
  new_daily_traffic?: number;
  traffic_change_percent?: number; // Percentage change

  // Refresh metadata
  refresh_reason: RefreshReason;
  requested_by?: string; // User ID
  refresh_cost?: number; // € cost of this refresh
}

export interface CreateTrafficDataRefreshLog {
  site_id: string;
  old_faces_tier?: number;
  new_faces_tier?: number;
  old_daily_traffic?: number;
  new_daily_traffic?: number;
  refresh_reason: RefreshReason;
  requested_by?: string;
  refresh_cost?: number;
}

// =====================================================
// ENHANCED PROJECT TYPE (with traffic priority fields)
// =====================================================

export interface ProjectWithTrafficPriority extends BaseEntity {
  // Existing project fields...
  bus_stop_id?: string;
  status?: string;
  tenant_id?: string;
  tenant?: any;

  // New traffic priority fields
  potential_site_id?: string;
  potential_site?: PotentialSite;
  council_priority_tier?: number;
  faces_priority_tier?: number;
  priority_alignment?: 'aligned' | 'council_higher' | 'faces_higher';
  faces_decision?: 'approved' | 'rejected' | 'deferred' | 'shelved';
  faces_decision_reason?: string;
  faces_decision_at?: string;
  faces_decision_by?: string;
  traffic_data_last_refreshed?: string;
  deferral_until?: string;
  review_after_date?: string;
}

// =====================================================
// SCORING ALGORITHMS INTERFACES
// =====================================================

export interface ScoringWeights {
  council: {
    bus_passengers: number;      // 70%
    accessibility: number;       // 15%
    service_coverage: number;    // 15%
  };
  faces: {
    traffic_volume: number;      // 35%
    road_classification: number; // 20%
    bus_passengers: number;      // 30%
    peak_hour: number;           // 10%
    consistency: number;         // 5%
  };
}

export interface ScoringResult {
  overall_score: number; // 0.000-1.000
  priority_tier: number; // 1-10 (1=highest priority)
  components: Record<string, number>;
}

// =====================================================
// TOMTOM API INTERFACES
// =====================================================

export interface TomTomTrafficDensityRequest {
  jobName: string;
  distanceUnit: 'KILOMETERS' | 'MILES';
  network: {
    name: string;
    geometry: GeoJSON.Polygon; // 50m buffer around bus stop
    timeZoneId: string;
    frcs: string[]; // ["0", "1", "2", "3", "4", "5", "6", "7"]
    probeSource: 'ALL' | 'PASSENGER' | 'TELEMATICS';
  };
  dateRange: {
    name: string;
    from: string; // "2024-10-01"
    to: string;   // "2024-12-31"
    exclusions?: string[];
  };
  timeSets: Array<{
    name: string;
    timeGroups: Array<{
      days: string[]; // ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"]
      times: string[]; // ["00:00-24:00"]
    }>;
  }>;
}

export interface TomTomTrafficDensityResponse {
  jobId: string;
  responseStatus: 'OK' | 'ERROR';
  messages?: string[];
}

export interface TomTomJobStatusResponse {
  jobId: string;
  jobState: 'NEW' | 'SCHEDULED' | 'MAPMATCHING' | 'READING_GEOBASE' | 'CALCULATIONS' | 'DONE' | 'ERROR' | 'REJECTED' | 'CANCELLED';
  responseStatus: 'OK' | 'ERROR';
  urls?: string[];
  sampleDetailsUrl?: string;
}

export interface TomTomTrafficDensityResult {
  network: {
    segmentResults: Array<{
      segmentId: number;
      newSegmentId: string;
      speedLimit: number;
      frc: number; // 0-8
      streetName: string;
      distance: number; // meters
      shape: GeoJSON.Position[]; // [[lon, lat], [lon, lat], ...]
      segmentProbeCounts: Array<{
        timeSet: number;
        dateRange: number;
        probeCount: number; // TOTAL VEHICLE PASSAGES!
      }>;
    }>;
  };
}

// =====================================================
// UTILITY TYPES
// =====================================================

export type PriorityTier = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface PriorityAlignment {
  type: 'aligned' | 'council_higher' | 'faces_higher';
  council_tier: PriorityTier;
  faces_tier: PriorityTier;
  difference: number;
}

export interface SitePriorityOverview {
  site: PotentialSite;
  traffic_data?: SiteTrafficData;
  council_score?: SiteCouncilPriorityScore;
  faces_score?: SiteFacesPriorityScore;
  alignment?: PriorityAlignment;
}

// =====================================================
// REPOSITORY INTERFACES
// =====================================================

export interface PotentialSitesRepository {
  findById(id: string): Promise<PotentialSite | null>;
  findByCode(siteCode: string): Promise<PotentialSite | null>;
  findByLocation(lat: number, lon: number, radiusKm?: number): Promise<PotentialSite[]>;
  findAll(limit?: number, offset?: number): Promise<PotentialSite[]>;
  create(data: CreatePotentialSiteData): Promise<PotentialSite>;
  update(id: string, data: UpdatePotentialSiteData): Promise<PotentialSite>;
  delete(id: string): Promise<void>;
}

export interface SiteTrafficDataRepository {
  findBySiteId(siteId: string, includeHistorical?: boolean): Promise<SiteTrafficData[]>;
  findCurrentBySiteId(siteId: string): Promise<SiteTrafficData | null>;
  findBaselineBySiteId(siteId: string): Promise<SiteTrafficData | null>;
  create(data: CreateSiteTrafficData): Promise<SiteTrafficData>;
  update(id: string, data: UpdateSiteTrafficData): Promise<SiteTrafficData>;
  markAsNotCurrent(siteId: string): Promise<void>;
}

export interface PriorityScoresRepository {
  findCouncilBySiteId(siteId: string): Promise<SiteCouncilPriorityScore | null>;
  findFacesBySiteId(siteId: string): Promise<SiteFacesPriorityScore | null>;
  createCouncil(data: CreateSiteCouncilPriorityScore): Promise<SiteCouncilPriorityScore>;
  createFaces(data: CreateSiteFacesPriorityScore): Promise<SiteFacesPriorityScore>;
  updateCouncil(id: string, data: UpdateSiteCouncilPriorityScore): Promise<SiteCouncilPriorityScore>;
  updateFaces(id: string, data: UpdateSiteFacesPriorityScore): Promise<SiteFacesPriorityScore>;
}

export interface TomTomJobsRepository {
  findById(id: string): Promise<TomTomJob | null>;
  findByTomTomJobId(tomtomJobId: string): Promise<TomTomJob | null>;
  findPending(limit?: number): Promise<TomTomJob[]>;
  findBySiteId(siteId: string): Promise<TomTomJob[]>;
  findByStatus(status: JobStatus): Promise<TomTomJob[]>;
  create(data: CreateTomTomJob): Promise<TomTomJob>;
  update(id: string, data: UpdateTomTomJob): Promise<TomTomJob>;
  incrementAttempts(id: string): Promise<TomTomJob>;
}

// =====================================================
// SERVICE INTERFACES
// =====================================================

export interface TrafficPriorityService {
  calculateAllPriorities(): Promise<void>;
  calculateSitePriorities(siteId: string): Promise<SitePriorityOverview>;
  getPriorityOverview(siteId: string): Promise<SitePriorityOverview | null>;
}

export interface TomTomService {
  submitTrafficDensityJob(siteId: string, dateRange: { from: string; to: string }): Promise<string>;
  checkJobStatus(jobId: string): Promise<TomTomJobStatusResponse>;
  downloadJobResults(jobId: string): Promise<TomTomTrafficDensityResult>;
  processTrafficData(siteId: string, result: TomTomTrafficDensityResult): Promise<SiteTrafficData>;
}
