// Common types
export type Result<T, E = Error> = { success: true; data: T } | { success: false; error: E };

export type TenantType = 'LocalCouncil' | 'RegionalCouncil' | 'LCA' | 'Faces';
export type Role = 'Owner' | 'Admin' | 'User' | 'Viewer' | 'Executive_Secretary' | 'Mayor';
export type ProjectStatus = 'DRAFT' | 'PENDING_MAYOR_APPROVAL' | 'ELIGIBILITY_SUBMITTED' | 'SURVEY_RECEIVED' | 'TECHNICAL_PACK_READY' | 'PRECHECKS_IN_PROGRESS' | 'PRECHECKS_COMPLETE' | 'AWAITING_FACES_APPROVAL' | 'ELIGIBILITY_REVIEW_REQUESTED' | 'ELIGIBILITY_REVIEW_SUBMITTED' | 'SURVEY_REQUESTED' | 'SURVEY_COMPLETED' | 'POSITIONING_COMPLETED' | 'POSITIONING_PACKAGE_SENT' | 'COUNCIL_EVALUATING_POSITIONING' | 'POSITIONING_APPROVED' | 'POSITIONING_REJECTED' | 'ARCHITECT_INVITED' | 'ARCHITECT_DRAFT_SUBMITTED' | 'PA_DRAFT_UNDER_REVIEW' | 'PA_DRAFT_AMENDMENTS_REQUESTED' | 'PA_DRAFT_APPROVED' | 'ARCHITECT_ENGAGED' | 'PLANNING_APPLICATION_SUBMITTED' | 'PA_SUBMITTED' | 'PA_UNDER_REVIEW' | 'PA_ADDITIONAL_INFO_REQUESTED' | 'PA_AMENDMENTS_REQUESTED' | 'PA_PENDING_DECISION' | 'PA_APPROVED' | 'PA_APPROVED_WITH_CONDITIONS' | 'PA_REFUSED' | 'PLANNING_DECISION_REQUESTED' | 'PLANNING_DECISION_RECEIVED' | 'DECISION_NOTICE_UPLOADED' | 'PA_DECISION_NOTICE_UPLOADED' | 'FACES_APPROVED' | 'FACES_REJECTED' | 'DNO_SUBMITTED' | 'DNO_APPROVED' | 'DNO_REJECTED' | 'CIVIL_WORKS_IN_PROGRESS' | 'CIVIL_WORKS_DONE' | 'CERTIFIED' | 'INSTALL_SCHEDULED' | 'INSTALL_IN_PROGRESS' | 'INSTALLED' | 'COMPLETE';
export type DocumentCategory = 'survey' | 'photos' | 'tm_precheck' | 'im_precheck' | 'enemalta_precheck' | 'technical_pack' | 'dno_application' | 'dno_approval' | 'certification' | 'survey_cad' | 'survey_pdf' | 'positioning_drawings_cad' | 'positioning_drawings_pdf' | 'positioning_documentation' | 'faces_positioning_drawings' | 'faces_positioning_cad' | 'faces_info_package' | 'architect_pa_application' | 'architect_drawings' | 'architect_supporting_docs' | 'pa_decision_notice' | 'pa_approved_plans' | 'pa_additional_info_response' | 'planning_application' | 'planning_decision_notice' | 'planning_pa_reference' | 'other';
export type UploadStatus = 'processing' | 'complete' | 'failed';
export type VirusScanStatus = 'pending' | 'clean' | 'infected' | 'failed';
export type ActionType = 'created' | 'updated' | 'deleted' | 'approved' | 'rejected' | 'uploaded' | 'downloaded' | 'invited' | 'logged_in' | 'logged_out';
export type EntityType = 'project' | 'document' | 'bus_stop' | 'tenant' | 'user' | 'comment';
export type NotificationType = 'confirmation' | 'reminder' | 'system' | 'invitation';
export type DeliveryStatus = 'sent' | 'delivered' | 'failed' | 'bounced';
export type JobType = 'send_email' | 'process_upload' | 'generate_report' | 'sync_tm_data';
export type AccessLevel = 'read' | 'write';
