import { createClient } from '@supabase/supabase-js';
import { Result, UserContext, ActionType, EntityType } from '../../domain/entities';
import { IActivityLogRepository } from '../../domain/interfaces';
import { ActivityLog } from '../../domain/entities';

export class ActivityLogRepository implements IActivityLogRepository {
  private supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.VITE_SUPABASE_ANON_KEY!
  );
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async logActivity(action: ActionType, entityType: EntityType, entityId?: string, changes?: Record<string, any>): Promise<Result<void>> {
    try {
      const { error } = await this.supabase.rpc('log_activity', {
        p_action: action,
        p_entity_type: entityType,
        p_entity_id: entityId,
        p_changes: changes ? JSON.stringify(changes) : null,
      });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByProject(projectId: string): Promise<Result<ActivityLog[]>> {
    try {
      const { data, error } = await this.supabase
        .from('activity_log')
        .select('*')
        .eq('project_id', projectId)
        .eq('tenant_id', this.context.tenantId)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByTenant(limit = 50): Promise<Result<ActivityLog[]>> {
    try {
      const { data, error } = await this.supabase
        .from('activity_log')
        .select('*')
        .eq('tenant_id', this.context.tenantId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByUser(userId: string, limit = 50): Promise<Result<ActivityLog[]>> {
    try {
      const { data, error } = await this.supabase
        .from('activity_log')
        .select('*')
        .eq('user_id', userId)
        .eq('tenant_id', this.context.tenantId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
