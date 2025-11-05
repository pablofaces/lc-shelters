import { supabase } from '@/integrations/supabase/client';

export type EmailTemplate = 
  | 'mayor-authorization-request'
  | 'surveyor-invitation'
  | 'architect-invitation'
  | 'task-reminder'
  | 'status-update'
  | 'comment-mention'
  | 'user-invitation';

interface SendEmailParams {
  to: string;
  template: EmailTemplate;
  data: Record<string, any>;
  projectId?: string;
}

interface EmailResponse {
  success: boolean;
  emailId?: string;
  message?: string;
  error?: string;
}

export class EmailService {
  private static readonly EDGE_FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`;

  /**
   * Send an email using a template
   */
  static async sendEmail(params: SendEmailParams): Promise<EmailResponse> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (!session) {
        throw new Error('Not authenticated');
      }

      const response = await fetch(this.EDGE_FUNCTION_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(params),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to send email');
      }

      return result;
    } catch (error) {
      console.error('EmailService error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Send mayor authorization request email
   */
  static async sendMayorAuthorizationRequest(params: {
    mayorEmail: string;
    mayorName: string;
    busStopId: string;
    streetName: string;
    locality: string;
    councilName: string;
    executiveSecretaryName: string;
    submittedDate: string;
    authorizationUrl: string;
    projectId: string;
  }): Promise<EmailResponse> {
    return this.sendEmail({
      to: params.mayorEmail,
      template: 'mayor-authorization-request',
      data: params,
      projectId: params.projectId,
    });
  }

  /**
   * Send surveyor invitation email
   */
  static async sendSurveyorInvitation(params: {
    surveyorEmail: string;
    surveyorName: string;
    busStopId: string;
    streetName: string;
    locality: string;
    councilName: string;
    invitedByName: string;
    deliveryDeadline: string;
    expiresAt: string;
    surveyPortalUrl: string;
    additionalNotes?: string;
    standardsUrl: string;
    projectId: string;
  }): Promise<EmailResponse> {
    return this.sendEmail({
      to: params.surveyorEmail,
      template: 'surveyor-invitation',
      data: params,
      projectId: params.projectId,
    });
  }

  /**
   * Send architect invitation email
   */
  static async sendArchitectInvitation(params: {
    architectEmail: string;
    architectName: string;
    architectFirmName: string;
    busStopId: string;
    streetName: string;
    locality: string;
    councilName: string;
    invitedByName: string;
    expiresAt: string;
    architectPortalUrl: string;
    architectLicenseNumber: string;
    projectId: string;
  }): Promise<EmailResponse> {
    return this.sendEmail({
      to: params.architectEmail,
      template: 'architect-invitation',
      data: params,
      projectId: params.projectId,
    });
  }

  /**
   * Send task reminder email
   */
  static async sendTaskReminder(params: {
    userEmail: string;
    userName: string;
    taskTitle: string;
    busStopId: string;
    streetName: string;
    locality: string;
    priority: string;
    priorityLabel: string;
    dueDate: string;
    isOverdue: boolean;
    overdueDays?: number;
    taskDescription: string;
    taskUrl: string;
    settingsUrl: string;
    projectId: string;
  }): Promise<EmailResponse> {
    return this.sendEmail({
      to: params.userEmail,
      template: 'task-reminder',
      data: params,
      projectId: params.projectId,
    });
  }

  /**
   * Send status update email
   */
  static async sendStatusUpdate(params: {
    userEmail: string;
    userName: string;
    busStopId: string;
    streetName: string;
    locality: string;
    oldStatus: string;
    newStatus: string;
    changedByName: string;
    changeDate: string;
    notes?: string;
    nextAction?: string;
    projectUrl: string;
    settingsUrl: string;
    projectId: string;
  }): Promise<EmailResponse> {
    return this.sendEmail({
      to: params.userEmail,
      template: 'status-update',
      data: params,
      projectId: params.projectId,
    });
  }

  /**
   * Send comment mention email
   */
  static async sendCommentMention(params: {
    userEmail: string;
    userName: string;
    mentionedByName: string;
    mentionedByTenant: string;
    busStopId: string;
    streetName: string;
    locality: string;
    commentType: string;
    commentDate: string;
    commentText: string;
    requiresResponse: boolean;
    commentUrl: string;
    settingsUrl: string;
    projectId: string;
  }): Promise<EmailResponse> {
    return this.sendEmail({
      to: params.userEmail,
      template: 'comment-mention',
      data: params,
      projectId: params.projectId,
    });
  }

  /**
   * Send user invitation email (magic link registration)
   */
  static async sendUserInvitation(params: {
    email: string;
    title: string;
    firstName: string;
    lastName: string;
    designation: string;
    councilName: string;
    invitationUrl: string;
    expiryDate: string;
    supportUrl?: string;
  }): Promise<EmailResponse> {
    return this.sendEmail({
      to: params.email,
      template: 'user-invitation',
      data: params,
      // No projectId for user invitations
    });
  }

  /**
   * Check if user has email notifications enabled for a specific type
   */
  static async checkNotificationPreference(
    userId: string,
    tenantId: string,
    notificationType: 'status_updates' | 'task_reminders' | 'comment_mentions' | 'mayor_authorization' | 'surveyor_invitation' | 'architect_invitation' | 'user_invitation'
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('notification_preferences')
        .select(`email_${notificationType}`)
        .eq('user_id', userId)
        .eq('tenant_id', tenantId)
        .maybeSingle();

      if (error) throw error;

      // Default to true if no preferences set
      if (!data) return true;

      return data[`email_${notificationType}`] ?? true;
    } catch (error) {
      console.error('Error checking notification preference:', error);
      return true; // Default to enabled on error
    }
  }
}
