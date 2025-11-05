// Milestone 3: Technical Pack, Architect Extensions, and DNO Application Types

// ============================================
// TECHNICAL PACKS
// ============================================

export interface TechnicalPack {
  id: string;
  project_id: string;
  prepared_by_user_id: string;
  
  // Package metadata
  title: string;
  description?: string;
  instructions_for_tenant?: string;
  notes_for_architect?: string;
  review_deadline?: string; // Date string
  
  // Status tracking
  status: TechnicalPackStatus;
  reviewed_by_user_id?: string;
  reviewed_at?: string; // ISO timestamp
  review_notes?: string;
  
  // Audit
  created_at: string;
  updated_at: string;
}

export type TechnicalPackStatus = 
  | 'pending_review'
  | 'approved'
  | 'rejected'
  | 'changes_requested';

export interface TechnicalPackDocument {
  id: string;
  technical_pack_id: string;
  document_id: string;
  document_order: number;
  notes?: string;
  created_at: string;
}

export interface TechnicalPackWithDocuments extends TechnicalPack {
  documents: Array<{
    id: string;
    name: string;
    category: string;
    file_path: string;
    file_size: number;
    created_at: string;
  }>;
}

// ============================================
// ARCHITECT EXTENSIONS
// ============================================

export interface ArchitectExtensionRequest {
  id: string;
  architect_invitation_id: string;
  
  // Request details
  reason: string;
  requested_days: number;
  
  // Status tracking
  status: ExtensionRequestStatus;
  reviewed_by_user_id?: string;
  reviewed_at?: string;
  admin_notes?: string;
  
  // New expiry if approved
  new_expiry_date?: string;
  
  // Audit
  created_at: string;
  updated_at: string;
}

export type ExtensionRequestStatus = 'pending' | 'approved' | 'denied';

export interface ArchitectExtensionRequestWithInvitation extends ArchitectExtensionRequest {
  invitation: {
    architect_email: string;
    project_id: string;
    expires_at: string;
  };
}

// ============================================
// DNO APPLICATIONS
// ============================================

export interface DNOApplication {
  id: string;
  project_id: string;
  
  // Application details
  enemalta_reference?: string;
  application_date?: string; // Date string
  submitted_by_user_id: string;
  
  // Technical details
  electrical_load_kw?: number;
  connection_point_description?: string;
  special_requirements?: string;
  
  // Status tracking
  status: DNOApplicationStatus;
  decision_date?: string; // Date string
  decision_notes?: string;
  approval_conditions?: string;
  
  // Audit
  created_at: string;
  updated_at: string;
}

export type DNOApplicationStatus =
  | 'draft'
  | 'submitted'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export interface DNOApplicationWithDocuments extends DNOApplication {
  documents: Array<{
    id: string;
    name: string;
    category: string;
    file_path: string;
    file_size: number;
    created_at: string;
  }>;
}

// ============================================
// PA TRACKING (Enhanced)
// ============================================

export interface PAStatusUpdate {
  id: string;
  project_id: string;
  architect_invitation_id?: string;
  
  // PA details
  pa_reference: string;
  pa_public_portal_link?: string;
  
  // Status
  status: PATrackingStatus;
  status_date: string;
  updated_by_user_id: string;
  
  // Notes
  notes?: string;
  
  // Documents
  decision_notice_document_id?: string;
  conditions_document_id?: string;
  
  // Audit
  created_at: string;
  updated_at: string;
}

export type PATrackingStatus =
  | 'submitted'
  | 'under_review'
  | 'additional_info_requested'
  | 'amendments_requested'
  | 'pending_decision'
  | 'approved'
  | 'approved_with_conditions'
  | 'refused';

// ============================================
// FORM DATA TYPES
// ============================================

export interface TechnicalPackFormData {
  title: string;
  description: string;
  instructions_for_tenant: string;
  notes_for_architect: string;
  review_deadline: string;
  selected_document_ids: string[];
}

export interface DNOApplicationFormData {
  enemalta_reference: string;
  application_date: string;
  electrical_load_kw: number;
  connection_point_description: string;
  special_requirements: string;
}

export interface PAStatusUpdateFormData {
  pa_reference: string;
  pa_public_portal_link: string;
  status: PATrackingStatus;
  notes: string;
}

// ============================================
// API RESPONSE TYPES
// ============================================

export interface TechnicalPackResponse {
  success: boolean;
  technical_pack?: TechnicalPack;
  error?: string;
}

export interface ExtensionRequestResponse {
  success: boolean;
  extension_request_id?: string;
  new_expiry_date?: string;
  message?: string;
  error?: string;
}

export interface DNOApplicationResponse {
  success: boolean;
  dno_application?: DNOApplication;
  error?: string;
}
