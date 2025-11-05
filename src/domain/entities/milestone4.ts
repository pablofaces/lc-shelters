// Milestone 4: Installation & Completion Types

// ============================================================================
// Installation Schedule
// ============================================================================

export interface InstallationSchedule {
  id: string
  project_id: string
  contractor_name: string
  contractor_contact?: string
  contractor_email?: string
  scheduled_date: string
  estimated_duration_days?: number
  actual_start_date?: string
  actual_completion_date?: string
  status: InstallationStatus
  notes?: string
  delay_reason?: string
  created_by?: string
  created_at: string
  updated_at: string
}

export type InstallationStatus = 
  | 'scheduled'
  | 'in_progress'
  | 'completed'
  | 'delayed'
  | 'cancelled'

// ============================================================================
// Installation Milestone
// ============================================================================

export interface InstallationMilestone {
  id: string
  installation_schedule_id: string
  milestone_type: MilestoneType
  milestone_name: string
  description?: string
  sequence_order: number
  status: MilestoneStatus
  completed_date?: string
  progress_percentage: number
  notes?: string
  blocker_reason?: string
  created_at: string
  updated_at: string
}

export type MilestoneType = 
  | 'civil_works'
  | 'shelter_delivery'
  | 'installation'
  | 'inspection'

export type MilestoneStatus = 
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'blocked'

// ============================================================================
// Installation Document
// ============================================================================

export interface InstallationDocument {
  id: string
  installation_schedule_id: string
  document_id: string
  document_type: InstallationDocumentType
  uploaded_at: string
  uploaded_by?: string
}

export type InstallationDocumentType = 
  | 'progress_photo'
  | 'completion_certificate'
  | 'inspection_report'
  | 'warranty'
  | 'as_built_drawing'
  | 'safety_certificate'

// ============================================================================
// Completion Checklist
// ============================================================================

export interface CompletionChecklist {
  id: string
  project_id: string
  shelter_installed: boolean
  shelter_level_and_secure: boolean
  electrical_connected: boolean
  lighting_functional: boolean
  signage_installed: boolean
  area_cleaned: boolean
  safety_compliant: boolean
  inspected_by?: string
  inspected_at?: string
  inspection_notes?: string
  approved_by?: string
  approved_at?: string
  created_at: string
  updated_at: string
}

// ============================================================================
// Combined Types
// ============================================================================

export interface InstallationScheduleWithMilestones extends InstallationSchedule {
  milestones: InstallationMilestone[]
}

export interface InstallationScheduleWithDocuments extends InstallationSchedule {
  documents: InstallationDocument[]
}

// ============================================================================
// Form Data Types
// ============================================================================

export interface InstallationScheduleFormData {
  contractor_name: string
  contractor_contact?: string
  contractor_email?: string
  scheduled_date: string
  estimated_duration_days?: number
  notes?: string
}

export interface CompletionChecklistFormData {
  shelter_installed: boolean
  shelter_level_and_secure: boolean
  electrical_connected: boolean
  lighting_functional: boolean
  signage_installed: boolean
  area_cleaned: boolean
  safety_compliant: boolean
  inspection_notes?: string
}

export interface MilestoneUpdateFormData {
  status: MilestoneStatus
  progress_percentage?: number
  notes?: string
  blocker_reason?: string
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ScheduleInstallationResponse {
  success: boolean
  schedule_id?: string
  message?: string
  error?: string
}

export interface UpdateInstallationProgressResponse {
  success: boolean
  message?: string
  error?: string
}

export interface CompleteMilestoneResponse {
  success: boolean
  all_completed?: boolean
  message?: string
  error?: string
}

export interface SubmitChecklistResponse {
  success: boolean
  checklist_id?: string
  all_checked?: boolean
  message?: string
  error?: string
}

export interface GetInstallationScheduleResponse {
  schedule: InstallationSchedule | null
  milestones: InstallationMilestone[]
}

// ============================================================================
// Helper Types
// ============================================================================

export interface MilestoneProgress {
  total: number
  completed: number
  in_progress: number
  pending: number
  blocked: number
  percentage: number
}

export interface InstallationTimeline {
  scheduled_date: string
  actual_start_date?: string
  estimated_completion_date?: string
  actual_completion_date?: string
  days_elapsed?: number
  days_remaining?: number
  is_delayed: boolean
}

// ============================================================================
// Constants
// ============================================================================

export const MILESTONE_TYPE_LABELS: Record<MilestoneType, string> = {
  civil_works: 'Civil Works',
  shelter_delivery: 'Shelter Delivery',
  installation: 'Shelter Installation',
  inspection: 'Final Inspection'
}

export const MILESTONE_STATUS_LABELS: Record<MilestoneStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  blocked: 'Blocked'
}

export const INSTALLATION_STATUS_LABELS: Record<InstallationStatus, string> = {
  scheduled: 'Scheduled',
  in_progress: 'In Progress',
  completed: 'Completed',
  delayed: 'Delayed',
  cancelled: 'Cancelled'
}

export const CHECKLIST_ITEMS = [
  { key: 'shelter_installed', label: 'Shelter installed and secured' },
  { key: 'shelter_level_and_secure', label: 'Shelter level and properly aligned' },
  { key: 'electrical_connected', label: 'Electrical connection completed' },
  { key: 'lighting_functional', label: 'Lighting functional' },
  { key: 'signage_installed', label: 'Signage installed' },
  { key: 'area_cleaned', label: 'Area cleaned and debris removed' },
  { key: 'safety_compliant', label: 'Safety requirements met' }
] as const

export const DEFAULT_MILESTONES: Array<{
  milestone_type: MilestoneType
  milestone_name: string
  description: string
  sequence_order: number
}> = [
  {
    milestone_type: 'civil_works',
    milestone_name: 'Civil Works',
    description: 'Foundation preparation and electrical conduit installation',
    sequence_order: 1
  },
  {
    milestone_type: 'shelter_delivery',
    milestone_name: 'Shelter Delivery',
    description: 'Shelter arrives on site',
    sequence_order: 2
  },
  {
    milestone_type: 'installation',
    milestone_name: 'Shelter Installation',
    description: 'Shelter erected and secured',
    sequence_order: 3
  },
  {
    milestone_type: 'inspection',
    milestone_name: 'Final Inspection',
    description: 'Quality check and safety compliance',
    sequence_order: 4
  }
]
