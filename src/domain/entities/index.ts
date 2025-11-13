import { TenantType, Role, ProjectStatus, DocumentCategory, UploadStatus, VirusScanStatus, ActionType, EntityType, NotificationType, DeliveryStatus, JobType, AccessLevel } from './types';

// Export Result type
export type { Result } from './types';

// Export all enum types
export type {
  TenantType,
  Role,
  ProjectStatus,
  DocumentCategory,
  UploadStatus,
  VirusScanStatus,
  ActionType,
  EntityType,
  NotificationType,
  DeliveryStatus,
  JobType,
  AccessLevel
} from './types';

// Base entity interface
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at?: string;
}

// Tenant entities
export interface Tenant extends BaseEntity {
  name: string;
  type: TenantType;
  region?: string;
  contact_email: string;
  contact_phone?: string;
  active: boolean;
  settings: Record<string, any>;
}

export interface TenantMember extends BaseEntity {
  tenant_id: string;
  user_id: string;
  role: Role;
  active: boolean;
  joined_at: string;
  can_create_internal_comments?: boolean; // Permission to create internal-only comments (hidden from Faces)
}

export interface TenantVisibility extends BaseEntity {
  observer_tenant_id: string;
  target_tenant_id: string;
  access_level: AccessLevel;
}

// Bus Stop Reference
export interface BusStopRef extends BaseEntity {
  tm_ref: string;
  tenant_id: string;
  street_name: string;
  locality: string;
  lat: number;
  lng: number;
  priority: number;
  active: boolean;
  notes?: string;
}

// Project entities
export interface Project extends BaseEntity {
  tenant_id: string;
  bus_stop_id: string;
  status: ProjectStatus;
  next_action?: string;
  eligibility?: Record<string, any>;
  architect_id?: string;
  dno_reference?: string;
  install_scheduled_date?: string;
  planning_reference?: string;        // PA reference number
  surveyor_email?: string;           // Surveyor email address
  survey_invitation_id?: string;     // Link to surveyor_invitations table
  survey_requested_date?: string;    // When survey was requested
  positioning_completed_date?: string; // When positioning was completed
  planning_submitted_date?: string;   // When PA was submitted
  planning_decision_date?: string;    // When decision was received
  preliminary_photo_id?: string;      // Reference to the document (photo) used for preliminary evaluation
  architect_invitation_id?: string;   // Link to architect_invitations table (Milestone 3)
  technical_pack_id?: string;         // Link to technical_packs table (Milestone 3)
  dno_application_id?: string;        // Link to dno_applications table (Milestone 3)
  version: number;
  created_by: string;
  completed_at?: string;
}

// Document entities
export interface Document extends BaseEntity {
  tenant_id: string;
  project_id: string;
  category: DocumentCategory;
  file_name: string;
  file_path: string;
  file_size_bytes: number;
  mime_type: string;
  version_number: number;
  replaced_by?: string;
  uploaded_by: string;
  upload_status: UploadStatus;
  virus_scan_status: VirusScanStatus;
  metadata?: Record<string, any>;
}

export interface DocumentVersion extends BaseEntity {
  document_id: string;
  version_number: number;
  file_path: string;
  file_size_bytes: number;
  uploaded_by: string;
  replaced_reason?: string;
  archived: boolean;
}

// Workflow entities
export interface ProgressLog extends BaseEntity {
  project_id: string;
  tenant_id: string;
  status_from?: string;
  status_to: string;
  changed_by?: string;
  notes?: string;
}

export interface Shelter extends BaseEntity {
  project_id: string;
  tenant_id: string;
  bus_stop_id: string;
  install_date: string;
  installer_name?: string;
  shelter_model?: string;
  serial_number?: string;
  warranty_expires_at?: string;
  maintenance_notes?: string;
}

// Audit entities
export interface ActivityLog extends BaseEntity {
  tenant_id?: string;
  project_id?: string;
  user_id?: string;
  action: ActionType;
  entity_type: EntityType;
  entity_id?: string;
  changes?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
}

export type CommentType = 
  | 'ELIGIBILITY_QUESTION'
  | 'ELIGIBILITY_CLARIFICATION'
  | 'SITE_PHOTO_REQUEST'
  | 'PRIORITY_DISCUSSION'
  | 'SURVEY_ISSUE'
  | 'SURVEY_CLARIFICATION'
  | 'POSITIONING_FEEDBACK'
  | 'POSITIONING_REVISION'
  | 'TECHNICAL_QUESTION'
  | 'COMPLIANCE_ISSUE'
  | 'PLANNING_QUESTION'
  | 'PLANNING_OBJECTION'
  | 'PA_RESPONSE_NEEDED'
  | 'DECISION_NOTICE_ISSUE'
  | 'DNO_COORDINATION'
  | 'INSTALLATION_SCHEDULING'
  | 'SITE_ACCESS'
  | 'CERTIFICATION_ISSUE'
  | 'DOCUMENT_REQUEST'
  | 'DOCUMENT_ISSUE'
  | 'DEADLINE_EXTENSION'
  | 'URGENT_ISSUE'
  | 'STATUS_QUERY'
  | 'GENERAL_NOTE';

export interface ProjectComment extends BaseEntity {
  project_id: string;
  tenant_id: string;
  user_id: string;
  comment_text: string;
  
  // Classification
  comment_type?: CommentType;
  priority: 'low' | 'normal' | 'urgent' | 'critical';
  
  // Visibility control
  visibility: 'internal' | 'external';
  is_internal?: boolean; // Deprecated, use visibility
  
  // Task functionality
  requires_response: boolean;
  is_task: boolean;
  task_status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  assigned_to_tenant_id?: string;
  due_date?: string;
  completed_at?: string;
  completed_by?: string;
  
  // Resolution
  resolved: boolean;
  resolved_at?: string;
  resolved_by?: string;
  
  // Threading
  parent_comment_id?: string;
  
  // Context reference - what this comment is about
  context_reference_id?: string;
  context_reference_type?: 'status_change' | 'activity' | 'document' | 'standalone';
  
  // Metadata
  edited: boolean;
  
  // Enriched data (from joins)
  user?: { email: string };
  tenant?: { name: string; type: string };
  assigned_tenant?: { name: string; type: string };
  mentions?: CommentMention[];
  reactions?: CommentReaction[];
}

export interface CommentMention extends BaseEntity {
  comment_id: string;
  mentioned_user_id?: string;
  mentioned_tenant_id?: string;
  mentioned_role?: string;
  notified_at?: string;
  read_at?: string;
}

export interface CommentReaction extends BaseEntity {
  comment_id: string;
  user_id: string;
  reaction_type: 'helpful' | 'resolved' | 'important';
}

export interface AutoTaskRule extends BaseEntity {
  comment_type: CommentType;
  auto_create_task: boolean;
  default_assignee_type?: string;
  default_due_days?: number;
  requires_response: boolean;
  priority: string;
  notification_rules?: Record<string, any>;
  active: boolean;
}

// Communication entities
export interface NotificationLog extends BaseEntity {
  project_id?: string;
  tenant_id?: string;
  recipient_email: string;
  recipient_user_id?: string;
  subject: string;
  body: string;
  type: NotificationType;
  sent_at: string;
  delivery_status: DeliveryStatus;
  retry_count: number;
  error_message?: string;
}

export interface FailedJob extends BaseEntity {
  job_type: JobType;
  payload: Record<string, any>;
  error_message?: string;
  stack_trace?: string;
  retry_count: number;
  max_retries: number;
  next_retry_at?: string;
  resolved: boolean;
  resolved_at?: string;
}

// Invitation entity
export interface Invite extends BaseEntity {
  email: string;
  tenant_id: string;
  role: Role;
  token: string;
  expires_at: string;
  accepted_at?: string;
  accepted_by?: string;
  created_by: string;
}

// User context for repositories
export interface UserContext {
  tenantId: string;
  userId: string;
  role: Role;
}

// Export surveyor module types
export * from './surveyor';

// Export positioning module types
export * from './positioning';

// Export architect module types
export * from './architect';

// Export planning module types
export * from './planning';

// Export infrastructure module types
export * from './infrastructure';

// Export commercial viability module types
export * from './commercial-viability';

// Export bus stop passenger data module types
export * from './bus-stop-passenger-data';
