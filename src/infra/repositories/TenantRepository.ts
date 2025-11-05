import { supabase } from '@/integrations/supabase/client';
import { Result } from '../../domain/entities/types';
import { ITenantRepository } from '../../domain/interfaces/ITenantRepository';
import { Tenant, TenantMember, UserContext } from '../../domain/entities';

export class TenantRepository implements ITenantRepository {
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async getById(id: string): Promise<Result<Tenant>> {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getAll(): Promise<Result<Tenant[]>> {
    try {
      const { data, error } = await supabase
        .from('tenants')
        .select('*')
        .order('name');

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getMembers(tenantId: string): Promise<Result<TenantMember[]>> {
    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .select('*')
        .eq('tenant_id', tenantId)
        .eq('active', true);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async addMember(tenantId: string, userId: string, role: string): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('tenant_members')
        .upsert({
          tenant_id: tenantId,
          user_id: userId,
          role,
          active: true
        });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async updateMember(tenantId: string, userId: string, role: string): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('tenant_members')
        .update({ role })
        .eq('tenant_id', tenantId)
        .eq('user_id', userId);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async removeMember(tenantId: string, userId: string): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('tenant_members')
        .update({ active: false })
        .eq('tenant_id', tenantId)
        .eq('user_id', userId);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
