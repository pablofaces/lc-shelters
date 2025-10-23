import { Result } from '../../domain/entities';

export interface EmailMessage {
  to: string;
  subject: string;
  body: string;
  projectId?: string;
}

export class EmailService {
  static async sendEmail(message: EmailMessage): Promise<Result<void>> {
    try {
      // In a real implementation, integrate with Supabase SMTP or external service
      // For now, log the email
      console.log('Sending email:', message);

      // Simulate sending delay
      await new Promise(resolve => setTimeout(resolve, 500));

      // Log to notification_log (would be done in the repository)
      await this.logNotification(message);

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async sendMagicLink(email: string, redirectUrl: string): Promise<Result<void>> {
    const message: EmailMessage = {
      to: email,
      subject: 'Your magic link to sign in',
      body: `Click here to sign in: ${redirectUrl}`,
    };

    return this.sendEmail(message);
  }

  static async sendStatusChangeNotification(recipientEmail: string, projectId: string, statusFrom: string, statusTo: string): Promise<Result<void>> {
    const message: EmailMessage = {
      to: recipientEmail,
      subject: `Project status changed: ${statusFrom} → ${statusTo}`,
      body: `Your project status has been updated. View details: ${process.env.VITE_APP_URL}/app/projects/${projectId}`,
      projectId,
    };

    return this.sendEmail(message);
  }

  static async sendInvitation(recipientEmail: string, tenantName: string, inviteToken: string): Promise<Result<void>> {
    const message: EmailMessage = {
      to: recipientEmail,
      subject: `Invitation to join ${tenantName}`,
      body: `You have been invited to join ${tenantName}. Accept invitation: ${process.env.VITE_APP_URL}/invite/${inviteToken}`,
    };

    return this.sendEmail(message);
  }

  static getEmailTemplate(templateName: string, variables: Record<string, string>): { subject: string; body: string } {
    const templates: Record<string, { subject: string; body: string }> = {
      'status-change': {
        subject: `Project Status Update: ${variables.new_status}`,
        body: `Hello,\n\nYour project for ${variables.bus_stop_ref} has been updated.\n\nOld Status: ${variables.old_status}\nNew Status: ${variables.new_status}\n\nView project: ${variables.project_url}\n\nBest regards,\nFaces Bus Shelter Portal`
      },
      'overdue-reminder': {
        subject: `Action Required: Overdue Project`,
        body: `Hello ${variables.recipient_name},\n\nThe project for ${variables.bus_stop_ref} has been in ${variables.status} status for ${variables.days_overdue} days and requires your attention.\n\nView project: ${variables.project_url}\n\nBest regards,\nFaces Bus Shelter Portal`
      },
      'invitation': {
        subject: `Invitation to join ${variables.tenant_name}`,
        body: `Hello,\n\nYou have been invited to join ${variables.tenant_name} on the Faces Bus Shelter Portal.\n\nAccept invitation: ${variables.invite_url}\n\nThis invitation expires in 7 days.\n\nBest regards,\nFaces Bus Shelter Portal`
      }
    };

    return templates[templateName] || templates['status-change'];
  }

  private static async logNotification(message: EmailMessage): Promise<void> {
    // In a real implementation, this would call NotificationRepository
    console.log('Logging notification:', message);
  }
}
