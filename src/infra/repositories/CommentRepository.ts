import { supabase } from '@/integrations/supabase/client';
import { Result } from '../../domain/entities/types';
import { ProjectComment, UserContext } from '../../domain/entities';
import { parseMentions, createMentionRecords } from '../../utils/mentionParser';

export class CommentRepository {
  private context: UserContext;

  constructor(context: UserContext) {
    this.context = context;
  }

  async getByProject(projectId: string): Promise<Result<ProjectComment[]>> {
    try {
      // Fetch comments
      const { data: commentsData, error: commentsError } = await supabase
        .from('project_comments')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (commentsError) throw commentsError;

      // Manually fetch user and tenant information for each comment
      const enrichedData = await Promise.all(
        (commentsData || []).map(async (comment) => {
          // Fetch user email using RPC function
          let userEmail = 'Unknown user';
          if (comment.user_id) {
            const { data: emailData } = await supabase
              .rpc('get_user_email', { user_id: comment.user_id });
            if (emailData) userEmail = emailData;
          }

          // Fetch tenant info
          let tenantName = 'Unknown tenant';
          let tenantType = 'Unknown';
          if (comment.tenant_id) {
            const { data: tenantData } = await supabase
              .from('tenants')
              .select('name, type')
              .eq('id', comment.tenant_id)
              .single();
            if (tenantData) {
              tenantName = tenantData.name;
              tenantType = tenantData.type;
            }
          }

          // Fetch assigned tenant info if it's a task
          let assignedTenantName = undefined;
          let assignedTenantType = undefined;
          if (comment.is_task && comment.assigned_to_tenant_id) {
            const { data: assignedTenantData } = await supabase
              .from('tenants')
              .select('name, type')
              .eq('id', comment.assigned_to_tenant_id)
              .single();
            if (assignedTenantData) {
              assignedTenantName = assignedTenantData.name;
              assignedTenantType = assignedTenantData.type;
            }
          }

          return {
            ...comment,
            user: { email: userEmail },
            tenant: { name: tenantName, type: tenantType },
            assigned_tenant: assignedTenantName ? { 
              name: assignedTenantName, 
              type: assignedTenantType 
            } : undefined
          };
        })
      );

      return { success: true, data: enrichedData as any };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async create(comment: Omit<ProjectComment, 'id' | 'created_at' | 'updated_at' | 'edited'>): Promise<Result<ProjectComment>> {
    try {
      const { data, error } = await supabase
        .from('project_comments')
        .insert({
          ...comment,
          user_id: this.context.userId,
          tenant_id: this.context.tenantId,
          edited: false,
          resolved: false,
          priority: comment.priority || 'normal'
        })
        .select()
        .single();

      if (error) throw error;
      
      // Check if we need to auto-create a task based on comment type
      if (comment.comment_type && !comment.is_task) {
        const autoTaskResult = await this.checkAutoTaskRules(data.id, comment.comment_type, comment.project_id);
        if (!autoTaskResult.success && autoTaskResult.success === false) {
          console.error('Failed to check auto-task rules:', autoTaskResult.error);
        }
      }
      
      // Process @mentions in comment text
      if (comment.comment_text) {
        const mentionResult = await this.processMentions(data.id, comment.comment_text, comment.project_id);
        if (!mentionResult.success && mentionResult.success === false) {
          console.error('Failed to process mentions:', mentionResult.error);
        }
      }
      
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  private async checkAutoTaskRules(commentId: string, commentType: string, projectId: string): Promise<Result<void>> {
    try {
      // Fetch auto-task rule for this comment type
      const { data: rule, error: ruleError } = await supabase
        .from('auto_task_rules')
        .select('*')
        .eq('comment_type', commentType)
        .eq('active', true)
        .single();

      if (ruleError || !rule || !rule.auto_create_task) {
        return { success: true, data: undefined }; // No rule or not auto-creating
      }

      // Calculate due date
      let dueDate: string | undefined;
      if (rule.default_due_days) {
        const due = new Date();
        due.setDate(due.getDate() + rule.default_due_days);
        dueDate = due.toISOString();
      }

      // Determine assignee tenant
      let assignedToTenantId: string | undefined;
      if (rule.default_assignee_type === 'council') {
        // Get project's council tenant
        const { data: project } = await supabase
          .from('projects')
          .select('tenant_id')
          .eq('id', projectId)
          .single();
        assignedToTenantId = project?.tenant_id;
      } else if (rule.default_assignee_type === 'faces') {
        // Get Faces tenant
        const { data: facesTenant } = await supabase
          .from('tenants')
          .select('id')
          .eq('type', 'Faces')
          .limit(1)
          .single();
        assignedToTenantId = facesTenant?.id;
      }

      // Update the comment to be a task
      const { error: updateError } = await supabase
        .from('project_comments')
        .update({
          is_task: true,
          task_status: 'pending',
          requires_response: rule.requires_response || false,
          assigned_to_tenant_id: assignedToTenantId,
          due_date: dueDate,
          priority: rule.priority || 'normal'
        })
        .eq('id', commentId);

      if (updateError) throw updateError;
      
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  private async processMentions(commentId: string, commentText: string, projectId: string): Promise<Result<void>> {
    try {
      // Parse mentions from comment text
      const mentions = parseMentions(commentText);
      
      if (mentions.length === 0) {
        return { success: true, data: undefined };
      }

      // Create mention records in database
      await createMentionRecords(commentId, mentions, projectId, supabase);
      
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async update(id: string, updates: Partial<ProjectComment>): Promise<Result<ProjectComment>> {
    try {
      const { data, error } = await supabase
        .from('project_comments')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
          edited: true
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async updateTaskStatus(
    id: string, 
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  ): Promise<Result<ProjectComment>> {
    try {
      const updates: any = {
        task_status: status,
        updated_at: new Date().toISOString()
      };

      if (status === 'completed') {
        updates.completed_at = new Date().toISOString();
        updates.completed_by = this.context.userId;
      }

      const { data, error } = await supabase
        .from('project_comments')
        .update(updates)
        .eq('id', id)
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
        .from('project_comments')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getPendingTasks(tenantId: string): Promise<Result<ProjectComment[]>> {
    try {
      const { data, error } = await supabase
        .from('project_comments')
        .select(`
          *,
          user:users!project_comments_user_id_fkey(email),
          tenant:tenants!project_comments_tenant_id_fkey(name, type),
          assigned_tenant:tenants!project_comments_assigned_to_tenant_id_fkey(name, type)
        `)
        .eq('assigned_to_tenant_id', tenantId)
        .eq('is_task', true)
        .in('task_status', ['pending', 'in_progress'])
        .order('due_date', { ascending: true, nullsFirst: false });

      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getAllTasksForTenant(tenantId: string): Promise<Result<ProjectComment[]>> {
    try {
      const { data, error } = await supabase
        .from('project_comments')
        .select(`
          *,
          user:users!project_comments_user_id_fkey(email),
          tenant:tenants!project_comments_tenant_id_fkey(name, type),
          assigned_tenant:tenants!project_comments_assigned_to_tenant_id_fkey(name, type),
          project:projects!project_comments_project_id_fkey(
            id,
            bus_stop_id,
            bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality)
          )
        `)
        .eq('assigned_to_tenant_id', tenantId)
        .eq('is_task', true)
        .order('priority', { ascending: false })
        .order('due_date', { ascending: true, nullsFirst: false });

      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
