// =====================================================
// INFRASTRUCTURE SCORING MODULE TYPES
// =====================================================

// Infrastructure data types
export type RoadType = 'primary' | 'secondary' | 'residential' | 'service' | 'unclassified';
export type PavementCondition = 'excellent' | 'good' | 'fair' | 'poor' | 'none';
export type SurfaceType = 'asphalt' | 'concrete' | 'paving_stones' | 'gravel' | 'dirt' | 'unknown';
export type SurfaceQuality = 'excellent' | 'good' | 'fair' | 'poor';
export type UtilityConflictRisk = 'low' | 'medium' | 'high' | 'critical';
export type TrafficDirection = 'one_way' | 'two_way' | 'unknown';
export type ShelterType = 'full_shelter' | 'partial_shelter' | 'pole_only' | 'no_shelter';
export type RoadClass = 'A' | 'B' | 'C' | 'D';

// =====================================================
// STOP INFRASTRUCTURE ENTITY
// =====================================================

import { BaseEntity } from './index';

export interface StopInfrastructure extends BaseEntity {
  stop_id: string;
  tenant_id: string;

  // Road Classification (Malta-specific)
  road_type?: RoadType;
  road_type_source?: string;
  road_name?: string;
  road_class?: RoadClass;

  // Lane Configuration
  lane_count?: number;
  lane_count_source?: string;

  // Pavement/Sidewalk (CRITICAL for Malta bus stops)
  pavement_exists?: boolean;
  pavement_width_m?: number;
  pavement_width_source?: string;
  pavement_condition?: PavementCondition;
  pavement_notes?: string;

  // Lighting & Visibility
  has_lighting?: boolean;
  lighting_type?: string;
  sight_distance_m?: number;
  visibility_obstructions?: string[];

  // Surface Quality
  surface_type?: SurfaceType;
  surface_quality?: SurfaceQuality;
  surface_notes?: string;

  // Planning & Heritage (Malta-specific)
  planning_zone?: string;
  heritage_designation?: string;
  planning_likelihood_score?: number;
  planning_notes?: string;

  // Utilities & Infrastructure
  utility_conflict_risk?: UtilityConflictRisk;
  utility_types_present?: string[];
  overhead_obstructions?: string[];

  // Traffic & Flow
  traffic_direction?: TrafficDirection;
  speed_limit_kmh?: number;
  daily_traffic_estimate?: number;

  // Bus Stop Specific
  shelter_type?: ShelterType;
  bench_present?: boolean;
  timetable_present?: boolean;

  // Scoring & Metadata
  infrastructure_score?: number;
  data_completeness_score?: number;
  last_surveyed_date?: string;
  surveyed_by?: string;

  // Audit
  created_by?: string;
  updated_by?: string;
}

// =====================================================
// INFRASTRUCTURE SCORING COMPONENTS
// =====================================================

export interface InfrastructureScoreBreakdown {
  pavement_score: number; // 0-30
  road_type_score: number; // 0-20
  lighting_score: number; // 0-10
  surface_score: number; // 0-10
  planning_score: number; // 0-20
  shelter_score: number; // 0-10
  utility_penalty: number; // 0 to -10
  total_score: number; // 0-100
}

export interface InfrastructureCompletenessScore {
  total_fields: number;
  completed_fields: number;
  completeness_percentage: number;
  missing_critical_fields: string[];
}

// =====================================================
// INFRASTRUCTURE DATA SOURCES
// =====================================================

export type InfrastructureDataSource = 'manual' | 'osm' | 'survey' | 'planning_office' | 'authority';

export interface InfrastructureDataSourceInfo {
  field_name: string;
  source: InfrastructureDataSource;
  confidence: number; // 0-1
  last_updated: string;
  updated_by?: string;
}

// =====================================================
// INFRASTRUCTURE VALIDATION
// =====================================================

export interface InfrastructureValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface InfrastructureValidationResult {
  is_valid: boolean;
  errors: InfrastructureValidationError[];
  warnings: InfrastructureValidationError[];
}
