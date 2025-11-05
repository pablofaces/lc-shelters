import { supabase } from '@/integrations/supabase/client';
import { Result, UserContext, ActionType, EntityType } from '../../domain/entities';
import { IActivityLogRepository } from '../../domain/interfaces';
import { ActivityLog } from '../../domain/entities';

export class ActivityLogRepository implements IActivityLogRepository {
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async logActivity(action: ActionType, entityType: EntityType, entityId?: string, changes?: Record<string, any>): Promise<Result<void>> {
    try {
      const { error } = await supabase.rpc('log_activity', {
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
      // Fetch activity log entries
      const { data: activityData, error: activityError } = await supabase
        .from('activity_log')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false})
        .limit(100);

      if (activityError) throw activityError;

      // Manually fetch user and tenant information for each entry
      const enrichedData = await Promise.all(
        (activityData || []).map(async (entry) => {
          // Fetch user email using RPC function
          let userEmail = 'Unknown user';
          if (entry.user_id) {
            const { data: emailData } = await supabase
              .rpc('get_user_email', { user_id: entry.user_id });
            if (emailData) userEmail = emailData;
          }

          // Fetch tenant info
          let tenantName = 'Unknown tenant';
          let tenantType = 'Unknown';
          if (entry.tenant_id) {
            const { data: tenantData } = await supabase
              .from('tenants')
              .select('name, type')
              .eq('id', entry.tenant_id)
              .single();
            if (tenantData) {
              tenantName = tenantData.name;
              tenantType = tenantData.type;
            }
          }

          return {
            ...entry,
            user: { email: userEmail },
            tenant: { name: tenantName, type: tenantType }
          };
        })
      );

      return { success: true, data: enrichedData as any };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByTenant(limit = 50): Promise<Result<ActivityLog[]>> {
    try {
      const { data, error } = await supabase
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
      const { data, error } = await supabase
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
