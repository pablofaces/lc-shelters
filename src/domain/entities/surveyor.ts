import { BaseEntity } from './index'

// =====================================================
// SURVEYOR MODULE TYPES
// =====================================================

export type SurveyorInvitationStatus = 'pending' | 'accessed' | 'completed' | 'expired' | 'cancelled'
export type ExtensionRequestStatus = 'pending' | 'approved' | 'denied'

// =====================================================
// SURVEYOR INVITATION
// =====================================================
export interface SurveyorInvitation extends BaseEntity {
  project_id: string
  surveyor_email: string
  invitation_token: string
  additional_notes?: string
  
  // Timing
  invited_by: string
  invited_at: string
  expires_at: string
  delivery_deadline: string
  
  // Status
  status: SurveyorInvitationStatus
  accessed_at?: string
  survey_submitted_at?: string
  
  // Email Tracking (Resend integration)
  email_sent_at?: string
  email_delivered_at?: string
  email_opened_at?: string
  email_clicked_at?: string
  email_status?: 'pending' | 'sent' | 'delivered' | 'failed' | 'bounced' | 'complained'
  email_error?: string
  resend_email_id?: string
  
  // Extension
  original_invitation_id?: string
  extension_reason?: string
  extension_approved_by?: string
}

// =====================================================
// TREE SURVEY DATA
// =====================================================
export interface TreeSurveyData {
  reference: string // T1, T2, etc.
  species_common: string
  species_latin?: string
  dbh_mm: number // Diameter at Breast Height in millimeters
  height_m: number
  crown_spread_n_m: number
  crown_spread_s_m: number
  crown_spread_e_m: number
  crown_spread_w_m: number
  first_branch_height_m?: number
  rpa_radius_m: number // Root Protection Area radius
  condition: 'Good' | 'Fair' | 'Poor' | 'Dead'
  category: 'A' | 'B' | 'C' | 'U' // BS 5837:2012 categories
  defects?: string
  recommendations?: string
}

// =====================================================
// SURVEY DATA
// =====================================================
export interface SurveyData extends BaseEntity {
  project_id: string
  invitation_id?: string
  surveyor_email: string
  survey_date: string
  submitted_at: string
  
  // Standards Compliance
  coordinate_system?: 'WGS84' | 'Malta_Grid' | 'Local' // EPSG:4326 or EPSG:3857
  coordinate_system_notes?: string
  measurement_accuracy_mm?: number // ±mm accuracy
  survey_equipment?: string // Equipment used
  surveyor_qualifications?: string
  weather_conditions?: string
  
  // Site Measurements (meters)
  pavement_width_total?: number
  pavement_width_effective?: number
  pavement_width_minimum?: number
  pavement_surface_type?: 'Asphalt' | 'Concrete' | 'Paving' | 'Other'
  pavement_condition?: 'Good' | 'Fair' | 'Poor'
  carriageway_width?: number
  road_surface_type?: string
  road_class?: 'Primary' | 'Secondary' | 'Tertiary'
  kerb_height?: number // millimeters
  kerb_type?: 'Dropped' | 'Standard' | 'Raised'
  kerb_material?: 'Concrete' | 'Stone' | 'Other'
  cross_fall_percentage?: number
  longitudinal_fall_percentage?: number
  
  // Clearances (meters)
  distance_to_nearest_boundary?: number
  distance_to_nearest_tree?: number
  distance_to_nearest_furniture?: number
  distance_to_electrical_supply?: number
  
  // Trees
  trees_within_5m?: number
  trees_rpa_conflict?: boolean
  tree_survey_data?: TreeSurveyData[]
  
  // Utilities
  utilities_in_foundation_zone?: boolean
  nearest_manhole_distance?: number
  nearest_gully_distance?: number
  utility_notes?: string
  
  // Drainage
  drainage_adequate?: boolean
  ponding_observed?: boolean
  drainage_notes?: string
  
  // Heritage & Planning
  in_uca?: boolean
  in_aca?: boolean
  near_scheduled_property?: boolean
  heritage_notes?: string
  
  // Visibility
  sightline_30m_clear?: boolean
  sightline_50m_clear?: boolean
  sightline_100m_clear?: boolean
  visibility_obstructions?: string
  
  // Accessibility
  dropped_kerb_present?: boolean
  tactile_paving_present?: boolean
  min_headroom_clearance?: number
  accessibility_notes?: string
  
  // General
  surface_material?: string
  surface_condition?: string
  surveyor_observations?: string
  survey_limitations?: string
  
  // Files
  cad_files?: SurveyFile[]
  pdf_report_path?: string
  data_file_path?: string
  photos?: SurveyPhoto[]
}

// =====================================================
// SURVEY FILE
// =====================================================
export interface SurveyFile {
  type: 'location_plan' | 'block_plan' | 'topographic' | 'tree_constraints' | 'utilities' | 'other'
  file_name: string
  file_path: string
  file_size: number
  uploaded_at: string
}

// =====================================================
// SURVEY PHOTO
// =====================================================
export interface SurveyPhoto {
  file_name: string
  file_path: string
  file_size: number
  caption?: string
  direction?: 'N' | 'S' | 'E' | 'W' | 'NE' | 'NW' | 'SE' | 'SW'
  gps_lat?: number
  gps_lng?: number
  uploaded_at: string
}

// =====================================================
// EXTENSION REQUEST
// =====================================================
export interface SurveyExtensionRequest extends BaseEntity {
  invitation_id: string
  surveyor_email: string
  reason?: string
  
  // Request tracking
  requested_at: string
  status: ExtensionRequestStatus
  
  // Approval tracking
  reviewed_by?: string
  reviewed_at?: string
  extension_days?: number
  review_notes?: string
  
  // New invitation
  new_invitation_id?: string
}

// =====================================================
// VALIDATION RESULT
// =====================================================
export interface InvitationValidationResult {
  valid: boolean
  error?: string
  invitation?: {
    id: string
    project_id: string
    tenant_id: string
    surveyor_email: string
    additional_notes?: string
    invited_at: string
    expires_at: string
    status: SurveyorInvitationStatus
  }
  project?: {
    bus_stop_id: string
    tenant_id: string
    tenant_name: string
    created_at: string
  }
  bus_stop?: {
    tm_ref: string
    street_name: string
    locality: string
    lat: number
    lng: number
  }
}

// =====================================================
// SURVEY SUBMISSION PAYLOAD
// =====================================================
export interface SurveySubmissionPayload {
  invitation_token: string
  survey_date: string
  survey_data: Partial<SurveyData>
  cad_files: SurveyFile[]
  pdf_report_path: string
  data_file_path?: string
  photos?: SurveyPhoto[]
}

// =====================================================
// SITE EVALUATION
// =====================================================
export interface SiteEvaluation {
  survey_data_id: string
  project_id: string
  evaluated_by: string
  evaluated_at: string
  
  // PA Malta Compliance
  pa_adequate_setback: boolean
  pa_pedestrian_path_maintained: boolean
  pa_no_rpa_encroachment: boolean
  pa_heritage_checked: boolean
  pa_drainage_ok: boolean
  pa_notes?: string
  
  // Transport Malta Compliance
  tm_adequate_visibility: boolean
  tm_boarding_area_ok: boolean
  tm_markings_not_obscured: boolean
  tm_dfa_compliant: boolean
  tm_notes?: string
  
  // Outdoor Media Requirements
  om_pavement_width_ok: boolean
  om_foundation_zone_clear: boolean
  om_electrical_supply_ok: boolean
  om_sightlines_ok: boolean
  om_shelter_fits: boolean
  om_notes?: string
  
  // Overall Assessment
  overall_status: 'suitable' | 'suitable_with_conditions' | 'not_suitable'
  conditions?: string[]
  critical_issues?: string[]
  recommendation: string
}
