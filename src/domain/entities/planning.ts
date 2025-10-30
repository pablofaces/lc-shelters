import { BaseEntity } from './index'

// PA Application Status
export type PAApplicationStatus =
  | 'draft'
  | 'ready_for_submission'
  | 'submitted'
  | 'under_review'
  | 'additional_info_requested'
  | 'amendments_requested'
  | 'pending_decision'
  | 'approved'
  | 'approved_with_conditions'
  | 'refused'
  | 'withdrawn'

// PA Decision Type
export type PADecisionType =
  | 'approved'
  | 'approved_with_conditions'
  | 'refused'

// Planning Application Entity
export interface PlanningApplication extends BaseEntity {
  project_id: string
  architect_invitation_id?: string
  
  // PA Malta Reference
  pa_reference_number?: string
  pa_submitted_date?: string
  pa_submitted_by?: string
  
  // Current Status
  current_status: PAApplicationStatus
  
  // PA Malta Portal Link
  pa_portal_link?: string
  
  // Consultation Tracking
  tm_consultation_requested: boolean
  tm_consultation_response_date?: string
  tm_consultation_status?: string
  
  im_consultation_requested: boolean
  im_consultation_response_date?: string
  im_consultation_status?: string
  
  // Additional Information Requests
  additional_info_requested_date?: string
  additional_info_due_date?: string
  additional_info_submitted_date?: string
  additional_info_notes?: string
  
  // Decision
  pa_decision_date?: string
  decision_type?: PADecisionType
  decision_notes?: string
  decision_notice_uploaded: boolean
  decision_notice_url?: string
  
  // Conditions (if approved with conditions)
  conditions?: string[]
}

// PA Status History Entity
export interface PAStatusHistory extends BaseEntity {
  planning_application_id: string
  
  // Status change
  from_status?: string
  to_status: string
  changed_by: string
  changed_at: string
  
  // Notes
  notes?: string
}

// Enriched planning application (with joins)
export interface PlanningApplicationWithDetails extends PlanningApplication {
  project?: {
    id: string
    bus_stop_id: string
    status: string
    tenant_id: string
  }
  submitted_by_user?: {
    email: string
  }
  status_history?: PAStatusHistory[]
}

// PA Submission Payload
export interface PASubmissionPayload {
  project_id: string
  architect_invitation_id?: string
  pa_reference_number: string
  pa_portal_link?: string
  documents: File[]
}

// PA Status Update Payload
export interface PAStatusUpdatePayload {
  application_id: string
  new_status: PAApplicationStatus
  notes?: string
}

// PA Decision Upload Payload
export interface PADecisionUploadPayload {
  application_id: string
  decision_type: PADecisionType
  decision_notice: File
  decision_notes?: string
  conditions?: string[]
}
