// Common types
export type Result<T, E = Error> = { success: true; data: T } | { success: false; error: E };

export type TenantType = 'LocalCouncil' | 'RegionalCouncil' | 'LCA' | 'Faces';
export type Role = 'Owner' | 'Admin' | 'User' | 'Viewer';
export type ProjectStatus = 'DRAFT' | 'ELIGIBILITY_SUBMITTED' | 'SURVEY_RECEIVED' | 'TECHNICAL_PACK_READY' | 'PRECHECKS_IN_PROGRESS' | 'PRECHECKS_COMPLETE' | 'AWAITING_FACES_APPROVAL' | 'FACES_APPROVED' | 'FACES_REJECTED' | 'DNO_SUBMITTED' | 'DNO_APPROVED' | 'DNO_REJECTED' | 'CIVIL_WORKS_IN_PROGRESS' | 'CIVIL_WORKS_DONE' | 'CERTIFIED' | 'INSTALL_SCHEDULED' | 'INSTALLED' | 'COMPLETE';
export type DocumentCategory = 'survey' | 'photos' | 'tm_precheck' | 'im_precheck' | 'enemalta_precheck' | 'technical_pack' | 'dno_application' | 'dno_approval' | 'certification' | 'other';
export type UploadStatus = 'processing' | 'complete' | 'failed';
export type VirusScanStatus = 'pending' | 'clean' | 'infected' | 'failed';
export type ActionType = 'created' | 'updated' | 'deleted' | 'approved' | 'rejected' | 'uploaded' | 'downloaded' | 'invited' | 'logged_in' | 'logged_out';
export type EntityType = 'project' | 'document' | 'bus_stop' | 'tenant' | 'user' | 'comment';
export type NotificationType = 'confirmation' | 'reminder' | 'system' | 'invitation';
export type DeliveryStatus = 'sent' | 'delivered' | 'failed' | 'bounced';
export type JobType = 'send_email' | 'process_upload' | 'generate_report' | 'sync_tm_data';
export type AccessLevel = 'read' | 'write';
