// Notification Service
// Handles creation and management of in-app notifications

import { supabase } from "@/integrations/supabase/client"
import { 
  NotificationType, 
  NotificationPriority, 
  NotificationActionType,
  CreateNotificationParams,
  NotifyProjectStakeholdersParams
} from "@/domain/entities/notification"

export class NotificationService {
  /**
   * Create a notification for a specific user
   */
  static async createNotification(params: CreateNotificationParams): Promise<string | null> {
    try {
      const { data, error } = await supabase.rpc('create_notification', {
        p_user_id: params.user_id,
        p_tenant_id: params.tenant_id,
        p_project_id: params.project_id || null,
        p_type: params.type,
        p_title: params.title,
        p_message: params.message,
        p_priority: params.priority || 'medium',
        p_is_actionable: params.is_actionable || false,
        p_action_type: params.action_type || null,
        p_action_url: params.action_url || null,
        p_action_data: params.action_data || null
      })

      if (error) throw error
      return data
    } catch (error) {
      console.error('Error creating notification:', error)
      return null
    }
  }

  /**
   * Notify all stakeholders of a project (council + Faces)
   */
  static async notifyProjectStakeholders(params: NotifyProjectStakeholdersParams): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('notify_project_stakeholders', {
        p_project_id: params.project_id,
        p_type: params.type,
        p_title: params.title,
        p_message: params.message,
        p_priority: params.priority || 'medium',
        p_is_actionable: params.is_actionable || false,
        p_action_type: params.action_type || null,
        p_action_url: params.action_url || null,
        p_action_data: params.action_data || null,
        p_include_faces: params.include_faces !== false
      })

      if (error) throw error
      return data || 0
    } catch (error) {
      console.error('Error notifying project stakeholders:', error)
      return 0
    }
  }

  /**
   * Notify when status changes
   */
  static async notifyStatusChange(
    projectId: string,
    newStatus: string,
    oldStatus: string,
    busStopId: string
  ): Promise<void> {
    const statusLabel = newStatus.replace(/_/g, ' ')
    
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'status_change',
      title: `Status Updated: ${statusLabel}`,
      message: `Project status changed from ${oldStatus.replace(/_/g, ' ')} to ${statusLabel}`,
      priority: 'medium',
      is_actionable: false,
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when mayor authorization is required
   */
  static async notifyMayorAuthorizationRequired(
    mayorUserId: string,
    tenantId: string,
    projectId: string,
    busStopId: string,
    submittedBy: string
  ): Promise<void> {
    await this.createNotification({
      user_id: mayorUserId,
      tenant_id: tenantId,
      project_id: projectId,
      type: 'mayor_authorization_required',
      title: '⚠️ Mayor Authorization Required',
      message: `Application for ${busStopId} requires your approval. Submitted by ${submittedBy}.`,
      priority: 'high',
      is_actionable: true,
      action_type: 'approve',
      action_url: `/app/projects/${projectId}`
    })
  }

  /**
   * Notify when mayor authorizes application
   */
  static async notifyMayorAuthorized(
    projectId: string,
    busStopId: string,
    mayorName: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'mayor_authorized',
      title: '✅ Mayor Authorized Application',
      message: `Mayor ${mayorName} approved application for ${busStopId}`,
      priority: 'medium',
      is_actionable: false,
      action_url: `/app/projects/${projectId}`,
      include_faces: false
    })
  }

  /**
   * Notify when mayor rejects application
   */
  static async notifyMayorRejected(
    projectId: string,
    busStopId: string,
    mayorName: string,
    reason: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'mayor_rejected',
      title: '❌ Mayor Rejected Application',
      message: `Mayor ${mayorName} rejected application for ${busStopId}. Reason: ${reason}`,
      priority: 'high',
      is_actionable: true,
      action_type: 'view_details',
      action_url: `/app/projects/${projectId}`,
      include_faces: false
    })
  }

  /**
   * Notify when application is submitted to Faces
   */
  static async notifyApplicationSubmitted(
    projectId: string,
    busStopId: string,
    councilName: string,
    priorityScore?: number
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'application_submitted',
      title: '🆕 New Application Submitted',
      message: `${councilName} submitted application for ${busStopId}${priorityScore ? ` (Priority: ${priorityScore})` : ''}`,
      priority: 'medium',
      is_actionable: true,
      action_type: 'review',
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when Faces approves application
   */
  static async notifyFacesApproved(
    projectId: string,
    busStopId: string,
    priorityScore: number
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'faces_approval_decision',
      title: '✅ Application Approved by Faces',
      message: `Your application for ${busStopId} has been approved (Priority Score: ${priorityScore}). Next step: Engage surveyor.`,
      priority: 'high',
      is_actionable: true,
      action_type: 'view_details',
      action_url: `/app/projects/${projectId}`,
      include_faces: false
    })
  }

  /**
   * Notify when Faces rejects application
   */
  static async notifyFacesRejected(
    projectId: string,
    busStopId: string,
    reason: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'faces_approval_decision',
      title: '❌ Application Rejected by Faces',
      message: `Your application for ${busStopId} was not approved. Reason: ${reason}`,
      priority: 'high',
      is_actionable: true,
      action_type: 'view_details',
      action_url: `/app/projects/${projectId}`,
      include_faces: false
    })
  }

  /**
   * Notify when surveyor is invited
   */
  static async notifySurveyorInvited(
    projectId: string,
    busStopId: string,
    surveyorEmail: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'surveyor_invited',
      title: '📧 Surveyor Invited',
      message: `Survey invitation sent to ${surveyorEmail} for ${busStopId}`,
      priority: 'medium',
      is_actionable: false,
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when survey deadline is approaching
   */
  static async notifySurveyDeadlineApproaching(
    projectId: string,
    busStopId: string,
    daysRemaining: number,
    surveyorEmail: string
  ): Promise<void> {
    const priority = daysRemaining === 1 ? 'critical' : daysRemaining <= 3 ? 'high' : 'medium'
    const icon = daysRemaining === 1 ? '🚨' : '⏰'
    
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'survey_deadline_approaching',
      title: `${icon} Survey Due in ${daysRemaining} Day${daysRemaining > 1 ? 's' : ''}`,
      message: `Survey for ${busStopId} is due soon. Surveyor: ${surveyorEmail}`,
      priority,
      is_actionable: true,
      action_type: 'view_details',
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when survey is submitted
   */
  static async notifySurveySubmitted(
    projectId: string,
    busStopId: string,
    surveyorEmail: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'survey_submitted',
      title: '✅ Survey Submitted',
      message: `Survey for ${busStopId} has been submitted by ${surveyorEmail}. Ready for Faces review.`,
      priority: 'high',
      is_actionable: true,
      action_type: 'review',
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when technical pack is ready
   */
  static async notifyTechnicalPackReady(
    projectId: string,
    busStopId: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'technical_pack_ready',
      title: '📦 Technical Pack Ready for Review',
      message: `Faces prepared technical positioning package for ${busStopId}. Please review and approve.`,
      priority: 'high',
      is_actionable: true,
      action_type: 'review',
      action_url: `/app/projects/${projectId}`,
      include_faces: false
    })
  }

  /**
   * Notify when architect is invited
   */
  static async notifyArchitectInvited(
    projectId: string,
    busStopId: string,
    architectEmail: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'architect_invited',
      title: '📧 Architect Invited',
      message: `Architect invitation sent to ${architectEmail} for ${busStopId}`,
      priority: 'medium',
      is_actionable: false,
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when PA draft is submitted
   */
  static async notifyPADraftSubmitted(
    projectId: string,
    busStopId: string,
    architectEmail: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'pa_draft_submitted',
      title: '📄 PA Draft Submitted for Review',
      message: `Architect ${architectEmail} submitted PA application draft for ${busStopId}`,
      priority: 'high',
      is_actionable: true,
      action_type: 'review',
      action_url: `/app/projects/${projectId}`,
      include_faces: false
    })
  }

  /**
   * Notify when PA is approved
   */
  static async notifyPAApproved(
    projectId: string,
    busStopId: string,
    paReference: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'pa_status_update',
      title: '✅ PA Application APPROVED',
      message: `PA Malta approved application for ${busStopId} (Ref: ${paReference})`,
      priority: 'high',
      is_actionable: true,
      action_type: 'view_details',
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when installation is scheduled
   */
  static async notifyInstallationScheduled(
    projectId: string,
    busStopId: string,
    scheduledDate: string,
    contractorName: string
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'installation_scheduled',
      title: '📅 Installation Scheduled',
      message: `Installation scheduled for ${busStopId} on ${scheduledDate}. Contractor: ${contractorName}`,
      priority: 'high',
      is_actionable: false,
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when project is completed
   */
  static async notifyProjectCompleted(
    projectId: string,
    busStopId: string,
    durationDays: number
  ): Promise<void> {
    await this.notifyProjectStakeholders({
      project_id: projectId,
      type: 'project_completed',
      title: '🎉 Project COMPLETE!',
      message: `Project for ${busStopId} is now complete! Duration: ${durationDays} days. Thank you for your collaboration.`,
      priority: 'high',
      is_actionable: false,
      action_url: `/app/projects/${projectId}`,
      include_faces: true
    })
  }

  /**
   * Notify when user is @mentioned in a comment
   */
  static async notifyMentionedInComment(
    userId: string,
    tenantId: string,
    projectId: string,
    busStopId: string,
    commenterName: string,
    commentPreview: string
  ): Promise<void> {
    await this.createNotification({
      user_id: userId,
      tenant_id: tenantId,
      project_id: projectId,
      type: 'mentioned_in_comment',
      title: '💬 You Were Mentioned',
      message: `${commenterName} mentioned you in a comment on ${busStopId}: "${commentPreview}"`,
      priority: 'medium',
      is_actionable: true,
      action_type: 'respond',
      action_url: `/app/projects/${projectId}?tab=comments`
    })
  }

  /**
   * Notify when task is assigned
   */
  static async notifyTaskAssigned(
    userId: string,
    tenantId: string,
    projectId: string,
    taskTitle: string,
    dueDate: string,
    priority: string
  ): Promise<void> {
    await this.createNotification({
      user_id: userId,
      tenant_id: tenantId,
      project_id: projectId,
      type: 'task_assigned',
      title: '✅ Task Assigned to You',
      message: `New task: "${taskTitle}" - Due: ${dueDate}`,
      priority: priority === 'critical' ? 'critical' : priority === 'high' ? 'high' : 'medium',
      is_actionable: true,
      action_type: 'view_details',
      action_url: `/app/tasks`
    })
  }

  /**
   * Notify when task is overdue
   */
  static async notifyTaskOverdue(
    userId: string,
    tenantId: string,
    projectId: string,
    taskTitle: string,
    daysOverdue: number
  ): Promise<void> {
    await this.createNotification({
      user_id: userId,
      tenant_id: tenantId,
      project_id: projectId,
      type: 'task_overdue',
      title: '🚨 Task OVERDUE',
      message: `Task "${taskTitle}" is overdue by ${daysOverdue} day${daysOverdue > 1 ? 's' : ''}`,
      priority: 'critical',
      is_actionable: true,
      action_type: 'view_details',
      action_url: `/app/tasks`
    })
  }
}
