import { BaseEntity } from './index'

// =====================================================
// LEGAL FRAMEWORK TYPES
// =====================================================

export type UserRole = 
  | 'Executive_Secretary'  // Main admin, can submit applications
  | 'Mayor'                // Authorizer, must approve applications
  | 'Staff'                // Limited permissions, no application submission
  | 'Read_Only'            // View only access

export type LegalDocumentType = 
  | 'terms_of_service'
  | 'privacy_policy'
  | 'data_processing_agreement'
  | 'rolling_agreement_reference'
  | 'indemnity_clause'
  | 'liability_waiver'

export type ApplicationAuthorizationStatus = 
  | 'pending_mayor_approval'
  | 'approved'
  | 'rejected'
  | 'expired'

// =====================================================
// USER LEGAL ACCEPTANCE
// =====================================================
export interface UserLegalAcceptance extends BaseEntity {
  user_id: string
  tenant_id: string
  document_type: LegalDocumentType
  document_version: string
  accepted_at: string
  ip_address?: string
  user_agent?: string
  acceptance_method: 'checkbox' | 'signature' | 'two_factor'
}

// =====================================================
// APPLICATION AUTHORIZATION
// =====================================================
export interface ApplicationAuthorization extends BaseEntity {
  project_id: string
  tenant_id: string
  
  // Submission
  submitted_by_user_id: string // Executive Secretary
  submitted_by_role: UserRole
  submitted_at: string
  submission_ip_address?: string
  
  // Authorization
  requires_authorization_by_user_id: string // Mayor
  requires_authorization_by_role: UserRole
  authorization_status: ApplicationAuthorizationStatus
  authorized_by_user_id?: string
  authorized_at?: string
  authorization_ip_address?: string
  authorization_notes?: string
  
  // Legal
  legal_disclaimers_accepted: boolean
  rolling_agreement_acknowledged: boolean
  council_resolution_number?: string
  council_resolution_date?: string
  
  // Timing
  expires_at?: string // Authorization request expires after X days
  
  // Rejection
  rejection_reason?: string
  rejected_at?: string
}

// =====================================================
// LEGAL DISCLAIMER
// =====================================================
export interface LegalDisclaimer {
  id: string
  type: LegalDocumentType
  version: string
  title: string
  content: string
  effective_date: string
  requires_acceptance: boolean
  is_active: boolean
}

// =====================================================
// COUNCIL ROLLING AGREEMENT
// =====================================================
export interface CouncilRollingAgreement extends BaseEntity {
  tenant_id: string
  agreement_reference: string
  agreement_date: string
  association_name: string // "Association of Local Councils"
  
  // Signatories
  council_signatory_name: string
  council_signatory_role: string
  faces_signatory_name: string
  faces_signatory_role: string
  
  // Status
  is_active: boolean
  start_date: string
  end_date?: string
  renewal_date?: string
  
  // Documents
  agreement_document_path?: string
}

// =====================================================
// GDPR CONSENT
// =====================================================
export interface GDPRConsent extends BaseEntity {
  user_id: string
  tenant_id: string
  
  // Consent types
  data_processing_consent: boolean
  data_processing_consent_date?: string
  
  marketing_consent: boolean
  marketing_consent_date?: string
  
  third_party_sharing_consent: boolean
  third_party_sharing_consent_date?: string
  
  // Rights exercised
  right_to_access_exercised?: boolean
  right_to_access_date?: string
  
  right_to_erasure_exercised?: boolean
  right_to_erasure_date?: string
  
  right_to_portability_exercised?: boolean
  right_to_portability_date?: string
  
  // Withdrawal
  consent_withdrawn?: boolean
  consent_withdrawn_date?: string
  withdrawal_reason?: string
}

// =====================================================
// AUDIT LOG
// =====================================================
export interface AuditLog extends BaseEntity {
  // Who
  user_id: string
  tenant_id: string
  user_role: UserRole
  user_email: string
  
  // What
  action: string
  entity_type: string // 'project', 'user', 'document', etc.
  entity_id: string
  
  // Details
  action_details?: Record<string, any>
  before_state?: Record<string, any>
  after_state?: Record<string, any>
  
  // When & Where
  timestamp: string
  ip_address?: string
  user_agent?: string
  
  // Context
  project_id?: string
  related_user_id?: string
  
  // Legal significance
  is_legally_significant: boolean
  requires_retention: boolean
  retention_period_years?: number
}

// =====================================================
// USER PERMISSIONS
// =====================================================
export interface UserPermissions {
  // Application Management
  can_create_application: boolean
  can_submit_application: boolean
  can_authorize_application: boolean
  can_edit_application: boolean
  can_delete_application: boolean
  
  // User Management
  can_invite_users: boolean
  can_manage_users: boolean
  can_assign_roles: boolean
  can_remove_users: boolean
  
  // Document Management
  can_upload_documents: boolean
  can_delete_documents: boolean
  can_view_all_documents: boolean
  
  // Financial
  can_view_financial_data: boolean
  can_approve_payments: boolean
  
  // Settings
  can_manage_tenant_settings: boolean
  can_view_audit_logs: boolean
  
  // Comments & Tasks
  can_create_comments: boolean
  can_create_tasks: boolean
  can_assign_tasks: boolean
}

// =====================================================
// ROLE PERMISSIONS MAPPING
// =====================================================
export const ROLE_PERMISSIONS: Record<UserRole, UserPermissions> = {
  Executive_Secretary: {
    can_create_application: true,
    can_submit_application: true,
    can_authorize_application: false, // Cannot self-authorize
    can_edit_application: true,
    can_delete_application: true,
    can_invite_users: true,
    can_manage_users: true,
    can_assign_roles: true,
    can_remove_users: true,
    can_upload_documents: true,
    can_delete_documents: true,
    can_view_all_documents: true,
    can_view_financial_data: true,
    can_approve_payments: false,
    can_manage_tenant_settings: true,
    can_view_audit_logs: true,
    can_create_comments: true,
    can_create_tasks: true,
    can_assign_tasks: true,
  },
  Mayor: {
    can_create_application: false,
    can_submit_application: false,
    can_authorize_application: true, // Primary role: authorize applications
    can_edit_application: true,
    can_delete_application: false,
    can_invite_users: false,
    can_manage_users: false,
    can_assign_roles: false,
    can_remove_users: false,
    can_upload_documents: true,
    can_delete_documents: false,
    can_view_all_documents: true,
    can_view_financial_data: true,
    can_approve_payments: true,
    can_manage_tenant_settings: false,
    can_view_audit_logs: true,
    can_create_comments: true,
    can_create_tasks: true,
    can_assign_tasks: true,
  },
  Staff: {
    can_create_application: true,
    can_submit_application: false, // Cannot submit
    can_authorize_application: false,
    can_edit_application: true,
    can_delete_application: false,
    can_invite_users: false,
    can_manage_users: false,
    can_assign_roles: false,
    can_remove_users: false,
    can_upload_documents: true,
    can_delete_documents: false,
    can_view_all_documents: true,
    can_view_financial_data: false,
    can_approve_payments: false,
    can_manage_tenant_settings: false,
    can_view_audit_logs: false,
    can_create_comments: true,
    can_create_tasks: true,
    can_assign_tasks: false,
  },
  Read_Only: {
    can_create_application: false,
    can_submit_application: false,
    can_authorize_application: false,
    can_edit_application: false,
    can_delete_application: false,
    can_invite_users: false,
    can_manage_users: false,
    can_assign_roles: false,
    can_remove_users: false,
    can_upload_documents: false,
    can_delete_documents: false,
    can_view_all_documents: true,
    can_view_financial_data: false,
    can_approve_payments: false,
    can_manage_tenant_settings: false,
    can_view_audit_logs: false,
    can_create_comments: true,
    can_create_tasks: false,
    can_assign_tasks: false,
  },
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

/**
 * Get permissions for a specific role
 */
export function getPermissionsForRole(role: UserRole): UserPermissions {
  return ROLE_PERMISSIONS[role]
}

/**
 * Check if a role has a specific permission
 */
export function hasPermission(role: UserRole, permission: keyof UserPermissions): boolean {
  return ROLE_PERMISSIONS[role][permission]
}

/**
 * Check if user can perform action
 */
export function canPerformAction(
  userRole: UserRole,
  action: 'create' | 'submit' | 'authorize' | 'edit' | 'delete',
  entityType: 'application' | 'user' | 'document'
): boolean {
  const permissions = ROLE_PERMISSIONS[userRole]
  
  if (entityType === 'application') {
    switch (action) {
      case 'create': return permissions.can_create_application
      case 'submit': return permissions.can_submit_application
      case 'authorize': return permissions.can_authorize_application
      case 'edit': return permissions.can_edit_application
      case 'delete': return permissions.can_delete_application
      default: return false
    }
  }
  
  return false
}
