import { Project, ProjectStatus } from '../entities';
import { EmailService } from '../../infra/services/EmailService';
import { RecipientService } from './RecipientService';

export class NotificationService {
  static async notifyStatusChange(project: Project, oldStatus: ProjectStatus, newStatus: ProjectStatus): Promise<void> {
    try {
      const recipients = await RecipientService.getRecipientsForStatusChange(project, newStatus);
      
      const variables = {
        bus_stop_ref: project.eligibility?.bus_stop_name || 'Unknown',
        project_url: `${window.location.origin}/app/projects/${project.id}`,
        old_status: oldStatus,
        new_status: newStatus,
        changed_at: new Date().toLocaleDateString(),
      };

      for (const recipient of recipients) {
        const template = EmailService.getEmailTemplate('status-change', {
          ...variables,
          recipient_name: recipient.name,
        });

        await EmailService.sendEmail({
          to: recipient.email,
          subject: `Project Status Changed - ${variables.bus_stop_ref}`,
          body: template,
          projectId: project.id,
        });
      }
    } catch (error) {
      console.error('Failed to send status change notifications:', error);
    }
  }

  static async notifySurveyReceived(project: Project): Promise<void> {
    try {
      const recipients = await RecipientService.getSurveyRecipients(project);
      
      const variables = {
        bus_stop_ref: project.eligibility?.bus_stop_name || 'Unknown',
        project_url: `${window.location.origin}/app/projects/${project.id}`,
        uploaded_at: new Date().toLocaleDateString(),
      };

      for (const recipient of recipients) {
        const template = EmailService.getEmailTemplate('survey-received', {
          ...variables,
          recipient_name: recipient.name,
        });

        await EmailService.sendEmail({
          to: recipient.email,
          subject: `Survey Received – ${variables.bus_stop_ref}`,
          body: template,
          projectId: project.id,
        });
      }
    } catch (error) {
      console.error('Failed to send survey received notifications:', error);
    }
  }

  static async notifyDocumentUploaded(project: Project, documentName: string, category: string): Promise<void> {
    try {
      const recipients = await RecipientService.getDocumentRecipients(project, category);
      
      const variables = {
        bus_stop_ref: project.eligibility?.bus_stop_name || 'Unknown',
        project_url: `${window.location.origin}/app/projects/${project.id}`,
        document_name: documentName,
        category,
        uploaded_at: new Date().toLocaleDateString(),
      };

      for (const recipient of recipients) {
        const template = EmailService.getEmailTemplate('document-uploaded', {
          ...variables,
          recipient_name: recipient.name,
        });

        await EmailService.sendEmail({
          to: recipient.email,
          subject: `Document Uploaded – ${variables.bus_stop_ref}`,
          body: template,
          projectId: project.id,
        });
      }
    } catch (error) {
      console.error('Failed to send document upload notifications:', error);
    }
  }

  static async notifyOverdueProject(project: Project): Promise<void> {
    try {
      const recipients = await RecipientService.getOverdueRecipients(project);
      
      const variables = {
        bus_stop_ref: project.eligibility?.bus_stop_name || 'Unknown',
        project_url: `${window.location.origin}/app/projects/${project.id}`,
        status: project.status,
        days_overdue: Math.floor((Date.now() - new Date(project.updated_at).getTime()) / (1000 * 60 * 60 * 24)),
      };

      for (const recipient of recipients) {
        const template = EmailService.getEmailTemplate('overdue-reminder', {
          ...variables,
          recipient_name: recipient.name,
        });

        await EmailService.sendEmail({
          to: recipient.email,
          subject: `Overdue Project – ${variables.bus_stop_ref}`,
          body: template,
          projectId: project.id,
        });
      }
    } catch (error) {
      console.error('Failed to send overdue notifications:', error);
    }
  }

  static async notifyInvitationSent(inviteId: string, email: string, tenantName: string): Promise<void> {
    try {
      const variables = {
        tenant_name: tenantName,
        invite_url: `${window.location.origin}/accept/${inviteId}`,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString(),
      };

      const template = EmailService.getEmailTemplate('invitation', {
        ...variables,
        recipient_name: email.split('@')[0], // Simple name extraction
      });

      await EmailService.sendEmail({
        to: email,
        subject: '[Faces Portal] You\'re invited to your council workspace',
        body: template,
      });
    } catch (error) {
      console.error('Failed to send invitation notification:', error);
    }
  }

  static async notifyPasswordReset(email: string, resetUrl: string): Promise<void> {
    try {
      const template = EmailService.getEmailTemplate('password-reset', {
        reset_url: resetUrl,
        expires_at: new Date(Date.now() + 60 * 60 * 1000).toLocaleDateString(), // 1 hour
      });

      await EmailService.sendEmail({
        to: email,
        subject: '[Faces Portal] Reset your password',
        body: template,
      });
    } catch (error) {
      console.error('Failed to send password reset notification:', error);
    }
  }
}
