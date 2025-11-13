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
      // First, get the tenant's locality
      const { data: tenantData, error: tenantError } = await supabase
        .from('tenants')
        .select(`
          locality_id,
          locality:localities(name, code)
        `)
        .eq('id', this.context.tenantId)
        .single();

      if (tenantError) throw tenantError;

      const tenantLocalityName = tenantData?.locality?.name;

      // Query bus stop by ID
      let query = supabase
        .from('bus_stop_refs')
        .select('*')
        .eq('id', id);

      // Only filter by locality if tenant has one (Faces doesn't have locality)
      if (tenantLocalityName) {
        query = query.eq('locality', tenantLocalityName);
      }

      const { data, error } = await query.single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByTenant(search?: string): Promise<Result<BusStopRef[]>> {
    try {
      // First, get the tenant's locality
      const { data: tenantData, error: tenantError } = await supabase
        .from('tenants')
        .select(`
          locality_id,
          locality:localities(name, code)
        `)
        .eq('id', this.context.tenantId)
        .single();

      if (tenantError) throw tenantError;

      const tenantLocalityName = tenantData?.locality?.name;

      // Query bus stops filtered by tenant's locality
      let query = supabase
        .from('bus_stop_refs')
        .select('*')
        .eq('active', true)
        .order('street_name');

      // Only filter by locality if tenant has one (Faces doesn't have locality)
      if (tenantLocalityName) {
        query = query.eq('locality', tenantLocalityName);
      }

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
      // First, get the tenant's locality
      const { data: tenantData, error: tenantError } = await supabase
        .from('tenants')
        .select(`
          locality_id,
          locality:localities(name, code)
        `)
        .eq('id', this.context.tenantId)
        .single();

      if (tenantError) throw tenantError;

      const tenantLocalityName = tenantData?.locality?.name;

      // Build update query
      let query = supabase
        .from('bus_stop_refs')
        .update(updates)
        .eq('id', id);

      // Only filter by locality if tenant has one (Faces doesn't have locality)
      if (tenantLocalityName) {
        query = query.eq('locality', tenantLocalityName);
      }

      const { data, error } = await query.select().single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async delete(id: string): Promise<Result<void>> {
    try {
      // First, get the tenant's locality
      const { data: tenantData, error: tenantError } = await supabase
        .from('tenants')
        .select(`
          locality_id,
          locality:localities(name, code)
        `)
        .eq('id', this.context.tenantId)
        .single();

      if (tenantError) throw tenantError;

      const tenantLocalityName = tenantData?.locality?.name;

      // Build delete query
      let query = supabase
        .from('bus_stop_refs')
        .update({ active: false })
        .eq('id', id);

      // Only filter by locality if tenant has one (Faces doesn't have locality)
      if (tenantLocalityName) {
        query = query.eq('locality', tenantLocalityName);
      }

      const { error } = await query;

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
