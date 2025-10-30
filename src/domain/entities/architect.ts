import { BaseEntity } from './index'

// Architect Invitation Status (matches database)
export type ArchitectInvitationStatus = 
  | 'pending'
  | 'accessed'
  | 'draft_submitted'
  | 'completed'
  | 'expired'
  | 'cancelled'

// Draft Review Status (matches database)
export type DraftReviewStatus =
  | 'pending'
  | 'approved'
  | 'revision_required'
  | 'rejected'

// Architect Invitation Entity (matches database schema)
export interface ArchitectInvitation extends BaseEntity {
  project_id: string
  
  // Architect details
  architect_email: string
  architect_name: string
  architect_firm_name?: string
  architect_license_number?: string
  architect_phone?: string
  
  // Invitation system
  invitation_token: string
  invited_by_user_id?: string
  invited_at: string
  expires_at: string
  
  // Access tracking
  first_accessed_at?: string
  last_accessed_at?: string
  access_count: number
  
  // Status
  status: ArchitectInvitationStatus
  
  // Submission tracking
  draft_submitted_at?: string
  final_submitted_at?: string
  pa_reference_number?: string
  
  // Notes and communication
  invitation_notes?: string
  council_feedback?: string
}

// Architect Draft Review Entity (matches database schema)
export interface ArchitectDraftReview extends BaseEntity {
  invitation_id: string
  
  // Version tracking
  version_number: number
  submitted_at: string
  reviewed_at?: string
  reviewed_by_user_id?: string
  
  // Review decision
  status: DraftReviewStatus
  council_comments?: string
  revision_notes?: string
  
  // Document references
  draft_document_ids?: string[]
}

// Enriched architect invitation (with joins)
export interface ArchitectInvitationWithDetails extends ArchitectInvitation {
  project?: {
    id: string
    bus_stop_id: string
    status: string
    tenant_id: string
  }
  tenant?: {
    name: string
    type: string
  }
  invited_by_user?: {
    email: string
  }
  reviews?: ArchitectDraftReview[]
}

// Architect invitation validation result
export interface ArchitectInvitationValidationResult {
  invitation_id: string
  project_id: string
  architect_name: string
  architect_email: string
  expires_at: string
  is_expired: boolean
  status: string
  project_details: {
    bus_stop_id: string
    status: string
    tenant_name: string
  }
}

// Architect draft submission payload
export interface ArchitectDraftSubmission {
  invitation_id: string
  notes?: string
  documents: {
    pa_application: File[]
    site_plans: File[]
    floor_plans: File[]
    elevations: File[]
    sections: File[]
    supporting_docs: File[]
  }
}
