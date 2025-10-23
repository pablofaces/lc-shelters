import { Result, UserContext, ActionType, EntityType } from '../entities';
import { ActivityLog } from '../entities';

export interface IActivityLogRepository {
  constructor(context: UserContext): void;
  logActivity(action: ActionType, entityType: EntityType, entityId?: string, changes?: Record<string, any>): Promise<Result<void>>;
  getByProject(projectId: string): Promise<Result<ActivityLog[]>>;
  getByTenant(limit?: number): Promise<Result<ActivityLog[]>>;
  getByUser(userId: string, limit?: number): Promise<Result<ActivityLog[]>>;
}
