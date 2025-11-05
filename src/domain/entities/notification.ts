// Notification System Types

export interface Notification {
  id: string
  user_id: string
  tenant_id: string
  project_id?: string
  
  // Notification details
  type: NotificationType
  title: string
  message: string
  priority: NotificationPriority
  
  // Actionability
  is_actionable: boolean
  action_type?: NotificationActionType
  action_url?: string
  action_data?: Record<string, any>
  
  // Status
  is_read: boolean
  read_at?: string
  is_archived: boolean
  archived_at?: string
  
  // Task conversion
  converted_to_task_id?: string
  converted_at?: string
  
  // Metadata
  created_at: string
  expires_at?: string
}

export type NotificationPriority = 'critical' | 'high' | 'medium' | 'low'

export type NotificationActionType = 
  | 'create_task'
  | 'approve'
  | 'reject'
  | 'review'
  | 'view_details'
  | 'respond'
  | 'extend'

export type NotificationType =
  // Milestone 1: Application
  | 'application_submitted'
  | 'mayor_authorization_required'
  | 'mayor_authorized'
  | 'mayor_rejected'
  | 'faces_approval_decision'
  | 'additional_info_requested'
  
  // Milestone 2: Survey
  | 'surveyor_invited'
  | 'surveyor_accessed'
  | 'survey_deadline_approaching'
  | 'extension_request_submitted'
  | 'extension_approved'
  | 'extension_denied'
  | 'survey_submitted'
  | 'site_evaluation_complete'
  
  // Milestone 3: Planning
  | 'technical_pack_ready'
  | 'technical_pack_approved'
  | 'architect_invited'
  | 'architect_deadline_reminder'
  | 'architect_extension_request'
  | 'pa_draft_submitted'
  | 'pa_draft_approved'
  | 'pa_submitted_to_malta'
  | 'pa_status_update'
  | 'dno_submitted'
  | 'dno_approved'
  
  // Milestone 4: Installation
  | 'installation_scheduled'
  | 'installation_started'
  | 'milestone_completed'
  | 'installation_complete'
  | 'project_completed'
  
  // Comments & Tasks
  | 'mentioned_in_comment'
  | 'comment_on_project'
  | 'comment_reply'
  | 'task_assigned'
  | 'task_due_soon'
  | 'task_overdue'
  | 'task_completed'
  
  // System
  | 'status_change'
  | 'document_uploaded'
  | 'system_message'

export interface NotificationPreferences {
  id: string
  user_id: string
  
  // Channel preferences
  email_enabled: boolean
  email_frequency: 'immediate' | 'daily' | 'disabled'
  in_app_enabled: boolean
  
  // Type preferences
  enabled_types: string[]
  disabled_types: string[]
  
  // Quiet hours
  quiet_hours_enabled: boolean
  quiet_hours_start?: string
  quiet_hours_end?: string
  quiet_hours_timezone: string
  
  created_at: string
  updated_at: string
}

export interface CreateNotificationParams {
  user_id: string
  tenant_id: string
  project_id?: string
  type: NotificationType
  title: string
  message: string
  priority?: NotificationPriority
  is_actionable?: boolean
  action_type?: NotificationActionType
  action_url?: string
  action_data?: Record<string, any>
}

export interface NotifyProjectStakeholdersParams {
  project_id: string
  type: NotificationType
  title: string
  message: string
  priority?: NotificationPriority
  is_actionable?: boolean
  action_type?: NotificationActionType
  action_url?: string
  action_data?: Record<string, any>
  include_faces?: boolean
}

// Helper constants
export const NOTIFICATION_PRIORITY_LABELS: Record<NotificationPriority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low'
}

export const NOTIFICATION_PRIORITY_COLORS: Record<NotificationPriority, string> = {
  critical: 'text-red-600 bg-red-50',
  high: 'text-orange-600 bg-orange-50',
  medium: 'text-blue-600 bg-blue-50',
  low: 'text-gray-600 bg-gray-50'
}

export const NOTIFICATION_PRIORITY_ICONS: Record<NotificationPriority, string> = {
  critical: '🚨',
  high: '⚠️',
  medium: '📋',
  low: 'ℹ️'
}
