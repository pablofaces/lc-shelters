import { Result, UserContext, NotificationType } from '../entities';
import { NotificationLog, FailedJob } from '../entities';

export interface INotificationRepository {
  constructor(context: UserContext): void;
  logNotification(projectId: string | null, recipientEmail: string, subject: string, body: string, type: NotificationType): Promise<Result<void>>;
  getByProject(projectId: string): Promise<Result<NotificationLog[]>>;
  getByTenant(limit?: number): Promise<Result<NotificationLog[]>>;
  getFailedJobs(): Promise<Result<FailedJob[]>>;
  retryFailedJob(jobId: string): Promise<Result<void>>;
}
