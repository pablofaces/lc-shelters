import { createClient } from '@supabase/supabase-js';
import { Result, UserContext, NotificationType } from '../../domain/entities';
import { INotificationRepository } from '../../domain/interfaces';
import { NotificationLog, FailedJob } from '../../domain/entities';

export class NotificationRepository implements INotificationRepository {
  private supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!
  );
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async logNotification(projectId: string | null, recipientEmail: string, subject: string, body: string, type: NotificationType): Promise<Result<void>> {
    try {
      const { error } = await this.supabase
        .from('notification_log')
        .insert({
          project_id: projectId,
          tenant_id: this.context.tenantId,
          recipient_email: recipientEmail,
          subject,
          body,
          type,
        });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByProject(projectId: string): Promise<Result<NotificationLog[]>> {
    try {
      const { data, error } = await this.supabase
        .from('notification_log')
        .select('*')
        .eq('project_id', projectId)
        .eq('tenant_id', this.context.tenantId)
        .order('sent_at', { ascending: false });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByTenant(limit = 100): Promise<Result<NotificationLog[]>> {
    try {
      const { data, error } = await this.supabase
        .from('notification_log')
        .select('*')
        .eq('tenant_id', this.context.tenantId)
        .order('sent_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getFailedJobs(): Promise<Result<FailedJob[]>> {
    try {
      const { data, error } = await this.supabase
        .from('failed_jobs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async retryFailedJob(jobId: string): Promise<Result<void>> {
    try {
      // In a real implementation, this would trigger the email retry logic
      // Use a RPC function or increment in a transaction
      const { data: currentJob, error: fetchError } = await this.supabase
        .from('failed_jobs')
        .select('retry_count')
        .eq('id', jobId)
        .single();

      if (fetchError) throw fetchError;

      const { error } = await this.supabase
        .from('failed_jobs')
        .update({ 
          retry_count: (currentJob.retry_count || 0) + 1,
          next_retry_at: new Date(Date.now() + 3600000).toISOString() // 1 hour later
        })
        .eq('id', jobId);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
