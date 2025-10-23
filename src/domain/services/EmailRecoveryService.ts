import { Result } from '../entities';
import { EmailService } from '../../infra/services/EmailService';

export interface FailedEmail {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  error: string;
  retry_count: number;
  created_at: string;
  last_retry_at?: string;
}

export class EmailRecoveryService {
  static async logFailedEmail(email: {
    to: string;
    subject: string;
    body: string;
  }, error: Error): Promise<Result<void>> {
    try {
      // In a real implementation, insert into failed_jobs table
      console.log('Logging failed email:', email, error);

      // Could also trigger immediate retry for certain errors
      if (this.shouldRetryImmediately(error)) {
        await this.retryFailedEmail('temp-id', email);
      }

      return { success: true, data: undefined };
    } catch (err) {
      return { success: false, error: err as Error };
    }
  }

  static async retryFailedEmails(): Promise<Result<{ retried: number; failed: number }>> {
    try {
      // In a real implementation, query failed_jobs table for emails to retry
      const failedEmails: FailedEmail[] = [];

      let retried = 0;
      let failed = 0;

      for (const email of failedEmails) {
        if (email.retry_count < 3) {
          const success = await this.retryFailedEmail(email.id, {
            to: email.recipient,
            subject: email.subject,
            body: email.body,
          });

          if (success.success) {
            retried++;
          } else {
            failed++;
          }
        }
      }

      return { success: true, data: { retried, failed } };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async retryFailedEmail(emailId: string, email: { to: string; subject: string; body: string }): Promise<Result<void>> {
    try {
      await EmailService.sendEmail(email);

      // In a real implementation, update retry_count and last_retry_at
      console.log('Retried email:', emailId);

      return { success: true, data: undefined };
    } catch (error) {
      // In a real implementation, increment retry_count
      return { success: false, error: error as Error };
    }
  }

  static shouldRetryImmediately(error: Error): boolean {
    // Retry for temporary errors like rate limiting, but not for permanent errors like invalid email
    const retryableErrors = ['rate limit', 'temporary', 'connection'];
    const errorMessage = error.message.toLowerCase();

    return retryableErrors.some(retryable => errorMessage.includes(retryable));
  }

  static async getFailedEmails(limit: number = 50): Promise<Result<FailedEmail[]>> {
    try {
      // In a real implementation, query failed_jobs table
      const failedEmails: FailedEmail[] = [];

      return { success: true, data: failedEmails };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async deleteOldFailedEmails(olderThanDays: number = 30): Promise<Result<number>> {
    try {
      // In a real implementation, delete old failed emails
      const deletedCount = 0;

      return { success: true, data: deletedCount };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async getEmailStats(): Promise<Result<{
    total_sent: number;
    total_failed: number;
    retry_rate: number;
    common_errors: { error: string; count: number }[];
  }>> {
    try {
      // In a real implementation, aggregate from notification_log and failed_jobs
      const stats = {
        total_sent: 0,
        total_failed: 0,
        retry_rate: 0,
        common_errors: [],
      };

      return { success: true, data: stats };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
