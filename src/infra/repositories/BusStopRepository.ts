import { supabase } from '@/integrations/supabase/client';
import { Result } from '../../domain/entities/types';
import { IBusStopRepository } from '../../domain/interfaces/IBusStopRepository';
import { BusStopRef, UserContext } from '../../domain/entities';

export class BusStopRepository implements IBusStopRepository {
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async getById(id: string): Promise<Result<BusStopRef>> {
    try {
      const { data, error } = await supabase
        .from('bus_stop_refs')
        .select('*')
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId)
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByTenant(search?: string): Promise<Result<BusStopRef[]>> {
    try {
      let query = supabase
        .from('bus_stop_refs')
        .select('*')
        .eq('tenant_id', this.context.tenantId)
        .eq('active', true)
        .order('street_name');

      if (search) {
        query = query.or(`street_name.ilike.%${search}%,locality.ilike.%${search}%,tm_ref.ilike.%${search}%`);
      }

      const { data, error } = await query;
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async create(busStop: Omit<BusStopRef, 'id' | 'created_at' | 'updated_at'>): Promise<Result<BusStopRef>> {
    try {
      const { data, error } = await supabase
        .from('bus_stop_refs')
        .insert(busStop)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async update(id: string, updates: Partial<BusStopRef>): Promise<Result<BusStopRef>> {
    try {
      const { data, error } = await supabase
        .from('bus_stop_refs')
        .update(updates)
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async delete(id: string): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('bus_stop_refs')
        .update({ active: false })
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
