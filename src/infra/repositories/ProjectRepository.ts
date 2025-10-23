import { supabase } from '../supabase/client';
import { Result, ProjectStatus } from '../../domain/entities/types';
import { IProjectRepository } from '../../domain/interfaces/IProjectRepository';
import { Project, ProgressLog, UserContext } from '../../domain/entities';

export class ProjectRepository implements IProjectRepository {
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async getById(id: string): Promise<Result<Project>> {
    try {
      const { data, error } = await supabase
        .from('projects')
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

  async getByTenant(filters?: { status?: ProjectStatus; busStopId?: string }): Promise<Result<Project[]>> {
    try {
      let query = supabase
        .from('projects')
        .select('*')
        .eq('tenant_id', this.context.tenantId)
        .order('created_at', { ascending: false });

      if (filters?.status) {
        query = query.eq('status', filters.status);
      }
      if (filters?.busStopId) {
        query = query.eq('bus_stop_id', filters.busStopId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async create(project: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Result<Project>> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .insert({
          ...project,
          created_by: this.context.userId,
        })
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async update(id: string, updates: Partial<Project>, currentVersion: number): Promise<Result<Project>> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .update({
          ...updates,
          version: currentVersion + 1,
        })
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId)
        .eq('version', currentVersion)
        .select()
        .single();

      if (error) throw error;
      if (!data) throw new Error('Optimistic lock failed');
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async delete(id: string): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('projects')
        .update({ completed_at: new Date().toISOString() })
        .eq('id', id)
        .eq('tenant_id', this.context.tenantId);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getTimeline(projectId: string): Promise<Result<ProgressLog[]>> {
    try {
      const { data, error } = await supabase
        .from('progress_log')
        .select('*')
        .eq('project_id', projectId)
        .eq('tenant_id', this.context.tenantId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getOverdueProjects(): Promise<Result<Project[]>> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('tenant_id', this.context.tenantId)
        .lt('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .in('status', ['DRAFT', 'ELIGIBILITY_SUBMITTED', 'SURVEY_RECEIVED']);

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async transitionStatus(projectId: string, newStatus: ProjectStatus, notes?: string): Promise<Result<void>> {
    try {
      const { error } = await supabase.rpc('transition_project_status', {
        p_project_id: projectId,
        p_new_status: newStatus,
        p_notes: notes,
      });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
