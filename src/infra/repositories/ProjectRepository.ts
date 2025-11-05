import { supabase } from '@/integrations/supabase/client';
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
      // Check if current user is Faces tenant
      const { data: tenantData } = await supabase
        .from('tenants')
        .select('type')
        .eq('id', this.context.tenantId)
        .single();

      let query = supabase
        .from('projects')
        .select(`
          *,
          bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality)
        `)
        .eq('id', id);

      // Only filter by tenant_id if NOT Faces (Faces can view all projects)
      if (tenantData?.type !== 'Faces') {
        query = query.eq('tenant_id', this.context.tenantId);
      }

      const { data, error } = await query.single();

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
        .select(`
          *,
          bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality)
        `)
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

  async getAllProjects(): Promise<Result<Project[]>> {
    try {
      // Fetch ALL projects across all tenants (for Faces submittal management)
      // Include tenant information for filtering
      // Use range to fetch all records (Supabase default limit is 1000)
      let allProjects: any[] = []
      let from = 0
      const batchSize = 1000
      let hasMore = true

      console.log('🔄 Starting to fetch all projects...')

      while (hasMore) {
        const { data, error, count } = await supabase
          .from('projects')
          .select(`
            *,
            tenant:tenants!projects_tenant_id_fkey(id, name, type),
            bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality)
          `, { count: 'exact' })
          .order('created_at', { ascending: false })
          .range(from, from + batchSize - 1)

        if (error) throw error
        
        console.log(`📦 Fetched batch: ${data?.length || 0} projects (from ${from} to ${from + batchSize - 1}), Total count: ${count}`)
        
        if (data && data.length > 0) {
          allProjects = [...allProjects, ...data]
          from += batchSize
          hasMore = data.length === batchSize
        } else {
          hasMore = false
        }
      }

      console.log(`✅ Total projects fetched: ${allProjects.length}`)
      return { success: true, data: allProjects }
    } catch (error) {
      console.error('❌ Error fetching projects:', error)
      return { success: false, error: error as Error }
    }
  }

  async create(data: Omit<Project, 'id' | 'created_at' | 'updated_at'>): Promise<Result<Project>> {
    try {
      const { data: project, error } = await supabase
        .from('projects')
        .insert({
          ...data,
          created_by: this.context.userId,
        })
        .select()
        .single();

      if (error) throw error;

      // Create initial timeline entry
      const { error: timelineError } = await supabase
        .from('progress_log')
        .insert({
          project_id: project.id,
          tenant_id: data.tenant_id,
          status_from: null,
          status_to: data.status,
          notes: 'Application created',
          changed_by: data.created_by,
        });

      if (timelineError) {
        console.error('Failed to create initial timeline entry:', timelineError);
        // Don't fail the project creation if timeline entry fails
      }

      return { success: true, data: project };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async update(id: string, updates: Partial<Project>, currentVersion: number): Promise<Result<Project>> {
    try {
      // Check if user is Faces admin (can update any project)
      const { data: tenantData } = await supabase
        .from('tenants')
        .select('type')
        .eq('id', this.context.tenantId)
        .single();

      const isFacesAdmin = tenantData?.type === 'Faces';

      // Build update query
      // Faces admin can update any project, others can only update their own
      let query = supabase
        .from('projects')
        .update({
          ...updates,
          version: currentVersion + 1,
        })
        .eq('id', id)
        .eq('version', currentVersion);

      // Only filter by tenant_id if NOT Faces admin
      if (!isFacesAdmin) {
        query = query.eq('tenant_id', this.context.tenantId);
      }

      const { data, error } = await query.select().single();

      if (error) throw error;
      if (!data) throw new Error('Optimistic lock failed');
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getTimeline(projectId: string): Promise<Result<ProgressLog[]>> {
    try {
      // Fetch progress log entries
      const { data: progressData, error: progressError } = await supabase
        .from('progress_log')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (progressError) throw progressError;

      // Manually fetch user and tenant information for each entry
      const enrichedData = await Promise.all(
        (progressData || []).map(async (entry) => {
          // Fetch user email using RPC function
          let userEmail = 'Unknown user';
          if (entry.changed_by) {
            const { data: emailData } = await supabase
              .rpc('get_user_email', { user_id: entry.changed_by });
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

  async delete(projectId: string): Promise<Result<void>> {
    try {
      // Check if user is Faces admin (can delete any project)
      const { data: tenantData } = await supabase
        .from('tenants')
        .select('type')
        .eq('id', this.context.tenantId)
        .single();

      const isFacesAdmin = tenantData?.type === 'Faces';

      // Delete project (cascading deletes will handle related records)
      // Faces admin can delete any project, others can only delete their own
      let query = supabase
        .from('projects')
        .delete()
        .eq('id', projectId);

      // Only filter by tenant_id if NOT Faces admin
      if (!isFacesAdmin) {
        query = query.eq('tenant_id', this.context.tenantId);
      }

      const { error } = await query;

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  // Complex Workflow Methods - Phase 1: Preliminary Review
  async requestEligibilityReview(projectId: string, notes: string): Promise<Result<void>> {
    try {
      // Get current project
      const projectResult = await this.getById(projectId);
      if (!projectResult.success) {
        return { success: false, error: new Error('Project not found') };
      }

      const project = projectResult.data;

      // Transition to eligibility review requested
      const result = await this.transitionStatus(projectId, 'ELIGIBILITY_REVIEW_REQUESTED', notes);
      if (!result.success) {
        return result;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async submitEligibilityReview(projectId: string, documents: File[]): Promise<Result<void>> {
    try {
      // For now, just transition status - document upload handled separately
      const result = await this.transitionStatus(projectId, 'ELIGIBILITY_REVIEW_SUBMITTED', 'Additional information submitted');
      if (!result.success) {
        return result;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  // Phase 2: Survey & Positioning
  async requestSurvey(projectId: string, surveyorDetails: any): Promise<Result<void>> {
    try {
      // Update project with survey requested date
      const updateResult = await this.update(projectId, {
        survey_requested_date: new Date().toISOString()
      }, 0);
      if (!updateResult.success) {
        return { success: false, error: new Error('Failed to update project') };
      }

      // Transition status
      const result = await this.transitionStatus(projectId, 'SURVEY_REQUESTED', 'Survey requested from third party');
      if (!result.success) {
        return result;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async completeSurvey(projectId: string, cadFile: File, pdfFile: File): Promise<Result<void>> {
    try {
      // For now, just transition status - document upload handled separately
      const result = await this.transitionStatus(projectId, 'SURVEY_COMPLETED', 'Survey documents uploaded');
      if (!result.success) {
        return result;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async completePositioning(projectId: string, drawings: File[], documentation: File[]): Promise<Result<void>> {
    try {
      // Update positioning completed date
      const updateResult = await this.update(projectId, {
        positioning_completed_date: new Date().toISOString()
      }, 0);
      if (!updateResult.success) {
        return { success: false, error: new Error('Failed to update project') };
      }

      // Transition status
      const result = await this.transitionStatus(projectId, 'POSITIONING_COMPLETED', 'Positioning documentation uploaded');
      if (!result.success) {
        return result;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  // Phase 3: Planning Application
  async assignArchitect(projectId: string, architectId: string): Promise<Result<void>> {
    try {
      const result = await this.update(projectId, { architect_id: architectId }, 0);
      if (!result.success) {
        return { success: false, error: new Error('Failed to assign architect') };
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async submitPlanningApplication(projectId: string, documents: File[], paReference: string): Promise<Result<void>> {
    try {
      // Update planning submitted date and reference
      const updateResult = await this.update(projectId, {
        planning_submitted_date: new Date().toISOString(),
        planning_reference: paReference
      }, 0);
      if (!updateResult.success) {
        return { success: false, error: new Error('Failed to update project') };
      }

      // Transition status
      const result = await this.transitionStatus(projectId, 'PLANNING_APPLICATION_SUBMITTED', `Planning application submitted with reference: ${paReference}`);
      if (!result.success) {
        return result;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async uploadDecisionNotice(projectId: string, notice: File, paReference: string): Promise<Result<void>> {
    try {
      // Update planning decision date
      const updateResult = await this.update(projectId, {
        planning_decision_date: new Date().toISOString(),
        planning_reference: paReference
      }, 0);
      if (!updateResult.success) {
        return { success: false, error: new Error('Failed to update project') };
      }

      // Transition status
      const result = await this.transitionStatus(projectId, 'DECISION_NOTICE_UPLOADED', 'Planning decision notice uploaded');
      if (!result.success) {
        return result;
      }

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
