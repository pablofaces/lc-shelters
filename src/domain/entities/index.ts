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

export interface ProjectComment extends BaseEntity {
  project_id: string;
  tenant_id: string;
  user_id: string;
  comment_text: string;
  is_internal: boolean;
  edited: boolean;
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
