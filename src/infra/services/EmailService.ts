import { Result } from '../entities';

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

  static async logNotification(message: EmailMessage): Promise<Result<void>> {
    try {
      // In a real implementation, call NotificationRepository
      console.log('Logging notification:', message);
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static retryFailedEmail(notificationId: string): Promise<Result<void>> {
    // In a real implementation, retry logic
    console.log('Retrying failed email:', notificationId);
    return Promise.resolve({ success: true, data: undefined });
  }

  static getEmailTemplate(templateName: string, variables: Record<string, string>): string {
    // In a real implementation, load from template files
    const templates: Record<string, string> = {
      'invitation': `Subject: [Faces Portal] You're invited to your council workspace

Hello,

You have been invited to access the Faces Bus Shelter Portal for {{tenant_name}}.

Open this link to set up your access:
{{invite_url}}

This invitation expires on {{expires_at}}.

If you didn't expect this email, you can ignore it.

—
Faces Support
notifications@faces.com.mt`,

      'survey-received': `Subject: [Faces Portal] Survey Received – {{bus_stop_ref}}

Hello,

A survey has been uploaded for bus stop {{bus_stop_ref}}.

View project: {{project_url}}

—
Faces Support`,

      'welcome': `Subject: [Faces Portal] Welcome to the Bus Shelter Portal

Hello,

Welcome to the Faces Bus Shelter Application Portal. Your account has been created.

You can now log in and start managing your council's bus shelter applications.

—
Faces Support`
    };

    let template = templates[templateName] || 'Template not found';
    
    // Replace variables
    Object.entries(variables).forEach(([key, value]) => {
      template = template.replace(new RegExp(`{{${key}}}`, 'g'), value);
    });

    return template;
  }
}
