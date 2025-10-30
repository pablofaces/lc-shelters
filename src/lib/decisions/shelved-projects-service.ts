// Traffic Priority Scoring System - Shelved Projects Management Service
// Phase 4: Decision Authority (Week 6)
// File: src/lib/decisions/shelved-projects-service.ts

import { supabase } from '@/integrations/supabase/client';
import { shelvedProjectsRepository } from '@/infrastructure/repositories/SiteRepository';
import { ShelvedProject, UpdateShelvedProject } from '@/domain/entities/traffic-priority';

export interface ShelvedProjectSummary {
  id: string;
  projectId: string;
  projectTitle: string;
  tenantName: string;
  councilTier: number;
  facesTier: number;
  shelvedReason: string;
  shelvedAt: string;
  daysShelved: number;
  cofundingCandidate: boolean;
  cofundingPotential: number;
  lastReviewedAt?: string;
  nextReviewDate?: string;
}

export interface UnshelveRequest {
  shelvedProjectId: string;
  newStatus: string;
  reason: string;
  unshelvedBy: string;
  unshelvedAt?: string;
}

export interface ReviewRequest {
  shelvedProjectId: string;
  reviewNotes: string;
  nextReviewDate?: string;
  reviewedBy: string;
  reviewedAt?: string;
}

/**
 * Shelved Projects Management Service
 * Handles shelved projects registry, reviews, and unshelving
 */
export class ShelvedProjectsService {
  /**
   * Get all shelved projects with summary information
   */
  async getShelvedProjects(options: {
    limit?: number;
    offset?: number;
    sortBy?: 'shelved_at' | 'cofunding_potential' | 'faces_tier';
    sortOrder?: 'asc' | 'desc';
    cofundingCandidatesOnly?: boolean;
    minCofundingPotential?: number;
  } = {}): Promise<{
    projects: ShelvedProjectSummary[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      const {
        limit = 50,
        offset = 0,
        sortBy = 'shelved_at',
        sortOrder = 'desc',
        cofundingCandidatesOnly = false,
        minCofundingPotential
      } = options;

      // Build query
      let query = supabase
        .from('shelved_projects_registry')
        .select(`
          *,
          project:projects(
            id,
            bus_stop_id,
            status,
            tenant:tenant_id(name),
            bus_stop:bus_stop_id(street_name)
          )
        `, { count: 'exact' });

      // Apply filters
      if (cofundingCandidatesOnly) {
        query = query.eq('cofunding_candidate', true);
      }

      if (minCofundingPotential !== undefined) {
        query = query.gte('cofunding_potential_score', minCofundingPotential);
      }

      // Apply sorting
      const validSortFields = ['shelved_at', 'cofunding_potential_score', 'faces_priority_tier'];
      const sortField = validSortFields.includes(sortBy) ? sortBy : 'shelved_at';
      query = query.order(sortField, { ascending: sortOrder === 'asc' });

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) throw error;

      // Transform to summary format
      const projects: ShelvedProjectSummary[] = (data || []).map(item => ({
        id: item.id,
        projectId: item.project_id,
        projectTitle: (item.project as any)?.bus_stop?.street_name || `Project ${item.project_id.slice(0, 8)}`,
        tenantName: (item.project as any)?.tenant?.name || 'Unknown',
        councilTier: item.council_priority_tier,
        facesTier: item.faces_priority_tier,
        shelvedReason: item.shelved_reason,
        shelvedAt: item.shelved_at,
        daysShelved: Math.floor((Date.now() - new Date(item.shelved_at).getTime()) / (1000 * 60 * 60 * 24)),
        cofundingCandidate: item.cofunding_candidate,
        cofundingPotential: item.cofunding_potential_score || 0,
        lastReviewedAt: item.last_reviewed_at,
        nextReviewDate: item.next_review_date
      }));

      return {
        projects,
        total: count || 0,
        hasMore: (offset + limit) < (count || 0)
      };

    } catch (error) {
      console.error('Failed to get shelved projects:', error);
      throw error;
    }
  }

  /**
   * Get shelved project details
   */
  async getShelvedProjectDetails(shelvedProjectId: string): Promise<ShelvedProjectSummary | null> {
    try {
      const shelvedProject = await shelvedProjectsRepository.findById(shelvedProjectId);
      if (!shelvedProject) return null;

      // Get additional project details
      const { data: project } = await supabase
        .from('projects')
        .select(`
          id,
          bus_stop_id,
          status,
          created_at,
          faces_decision_reason,
          council_priority_tier,
          faces_priority_tier,
          potential_site:potential_site_id(site_name, latitude, longitude)
        `)
        .eq('id', shelvedProject.project_id)
        .single();

      if (!project) return null;

      return {
        id: shelvedProject.id,
        projectId: shelvedProject.project_id,
        projectTitle: (project as any).bus_stop?.street_name || `Project ${shelvedProject.project_id.slice(0, 8)}`,
        tenantName: 'Unknown', // Would need to fetch from project
        councilTier: shelvedProject.council_priority_tier || project.council_priority_tier,
        facesTier: shelvedProject.faces_priority_tier || project.faces_priority_tier,
        shelvedReason: shelvedProject.shelved_reason,
        shelvedAt: shelvedProject.shelved_at,
        daysShelved: Math.floor((Date.now() - new Date(shelvedProject.shelved_at).getTime()) / (1000 * 60 * 60 * 24)),
        cofundingCandidate: shelvedProject.cofunding_candidate,
        cofundingPotential: shelvedProject.cofunding_potential_score || 0,
        lastReviewedAt: shelvedProject.last_reviewed_at,
        nextReviewDate: shelvedProject.next_review_date
      };

    } catch (error) {
      console.error(`Failed to get shelved project details for ${shelvedProjectId}:`, error);
      return null;
    }
  }

  /**
   * Review a shelved project
   */
  async reviewShelvedProject(request: ReviewRequest): Promise<boolean> {
    try {
      const updateData: UpdateShelvedProject = {
        last_reviewed_at: request.reviewedAt || new Date().toISOString(),
        next_review_date: request.nextReviewDate
      };

      await shelvedProjectsRepository.update(request.shelvedProjectId, updateData);

      // Log the review
      await supabase
        .from('activity_log')
        .insert({
          user_id: request.reviewedBy,
          action: 'updated',
          entity_type: 'project',
          entity_id: request.shelvedProjectId,
          changes: {
            action_type: 'shelved_project_reviewed',
            review_notes: request.reviewNotes,
            next_review_date: request.nextReviewDate
          },
          created_at: new Date().toISOString()
        });

      console.log(`Shelved project ${request.shelvedProjectId} reviewed successfully`);
      return true;

    } catch (error) {
      console.error(`Failed to review shelved project ${request.shelvedProjectId}:`, error);
      throw error;
    }
  }

  /**
   * Unshelve a project (reactivate it)
   */
  async unshelveProject(request: UnshelveRequest): Promise<boolean> {
    try {
      // Get shelved project details
      const shelvedProject = await shelvedProjectsRepository.findById(request.shelvedProjectId);
      if (!shelvedProject) {
        throw new Error('Shelved project not found');
      }

      // Update project status
      const { error: projectError } = await supabase
        .from('projects')
        .update({
          status: request.newStatus,
          faces_decision: 'approved', // Reset decision
          faces_decision_reason: `Unshelved: ${request.reason}`,
          faces_decision_at: request.unshelvedAt || new Date().toISOString(),
          faces_decision_by: request.unshelvedBy,
          deferral_until: null // Clear any deferral
        })
        .eq('id', shelvedProject.project_id);

      if (projectError) throw projectError;

      // Remove from shelved registry (or mark as unshelved)
      await shelvedProjectsRepository.delete(request.shelvedProjectId);

      // Log the unshelving
      await supabase
        .from('activity_log')
        .insert({
          user_id: request.unshelvedBy,
          action: 'status_transition',
          entity_type: 'project',
          entity_id: shelvedProject.project_id,
          changes: {
            action_type: 'project_unshelved',
            reason: request.reason,
            new_status: request.newStatus,
            shelved_project_id: request.shelvedProjectId
          },
          created_at: new Date().toISOString()
        });

      console.log(`Project ${shelvedProject.project_id} unshelved successfully`);
      return true;

    } catch (error) {
      console.error(`Failed to unshelve project ${request.shelvedProjectId}:`, error);
      throw error;
    }
  }

  /**
   * Update cofunding candidacy
   */
  async updateCofundingCandidacy(
    shelvedProjectId: string,
    cofundingCandidate: boolean,
    cofundingPotential?: number,
    updatedBy?: string
  ): Promise<boolean> {
    try {
      const updateData: UpdateShelvedProject = {
        cofunding_candidate: cofundingCandidate
      };

      if (cofundingPotential !== undefined) {
        updateData.cofunding_potential_score = cofundingPotential;
      }

      await shelvedProjectsRepository.update(shelvedProjectId, updateData);

      // Log the update
      if (updatedBy) {
        await supabase
          .from('activity_log')
          .insert({
            user_id: updatedBy,
            action: 'updated',
            entity_type: 'project',
            entity_id: shelvedProjectId,
            changes: {
              action_type: 'cofunding_candidacy_updated',
              cofunding_candidate: cofundingCandidate,
              cofunding_potential: cofundingPotential
            },
            created_at: new Date().toISOString()
          });
      }

      console.log(`Cofunding candidacy updated for shelved project ${shelvedProjectId}`);
      return true;

    } catch (error) {
      console.error(`Failed to update cofunding candidacy for ${shelvedProjectId}:`, error);
      throw error;
    }
  }

  /**
   * Get shelved projects statistics
   */
  async getShelvedProjectsStats(): Promise<{
    totalShelved: number;
    cofundingCandidates: number;
    averageShelvedDays: number;
    tierDistribution: Record<string, number>;
    oldestShelved: {
      id: string;
      daysShelved: number;
      projectTitle: string;
    } | null;
  }> {
    try {
      const { projects } = await this.getShelvedProjects({ limit: 1000 });

      const stats = {
        totalShelved: projects.length,
        cofundingCandidates: projects.filter(p => p.cofundingCandidate).length,
        averageShelvedDays: projects.length > 0
          ? Math.round(projects.reduce((sum, p) => sum + p.daysShelved, 0) / projects.length)
          : 0,
        tierDistribution: {
          highPriority: projects.filter(p => p.facesTier <= 3).length,
          mediumPriority: projects.filter(p => p.facesTier >= 4 && p.facesTier <= 6).length,
          lowPriority: projects.filter(p => p.facesTier >= 7).length
        },
        oldestShelved: projects.length > 0
          ? projects.reduce((oldest, current) =>
              current.daysShelved > oldest.daysShelved ? current : oldest
            )
          : null
      };

      return stats;

    } catch (error) {
      console.error('Failed to get shelved projects stats:', error);
      throw error;
    }
  }

  /**
   * Bulk update cofunding candidacy for multiple projects
   */
  async bulkUpdateCofundingCandidacy(
    updates: Array<{
      shelvedProjectId: string;
      cofundingCandidate: boolean;
      cofundingPotential?: number;
    }>,
    updatedBy: string
  ): Promise<{ successful: number; failed: number }> {
    let successful = 0;
    let failed = 0;

    for (const update of updates) {
      try {
        await this.updateCofundingCandidacy(
          update.shelvedProjectId,
          update.cofundingCandidate,
          update.cofundingPotential,
          updatedBy
        );
        successful++;
      } catch (error) {
        console.error(`Failed to update cofunding for ${update.shelvedProjectId}:`, error);
        failed++;
      }
    }

    return { successful, failed };
  }

  /**
   * Get projects due for review
   */
  async getProjectsDueForReview(): Promise<ShelvedProjectSummary[]> {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

      const { data, error } = await supabase
        .from('shelved_projects_registry')
        .select(`
          *,
          project:projects(
            id,
            bus_stop_id,
            tenant:tenant_id(name)
          )
        `)
        .or(`next_review_date.lte.${today},next_review_date.is.null`)
        .order('next_review_date', { ascending: true, nullsFirst: true });

      if (error) throw error;

      return (data || []).map(item => ({
        id: item.id,
        projectId: item.project_id,
        projectTitle: (item.project as any)?.bus_stop?.street_name || `Project ${item.project_id.slice(0, 8)}`,
        tenantName: (item.project as any)?.tenant?.name || 'Unknown',
        councilTier: item.council_priority_tier,
        facesTier: item.faces_priority_tier,
        shelvedReason: item.shelved_reason,
        shelvedAt: item.shelved_at,
        daysShelved: Math.floor((Date.now() - new Date(item.shelved_at).getTime()) / (1000 * 60 * 60 * 24)),
        cofundingCandidate: item.cofunding_candidate,
        cofundingPotential: item.cofunding_potential_score || 0,
        lastReviewedAt: item.last_reviewed_at,
        nextReviewDate: item.next_review_date
      }));

    } catch (error) {
      console.error('Failed to get projects due for review:', error);
      throw error;
    }
  }

  /**
   * Archive old shelved projects (cleanup)
   */
  async archiveOldShelvedProjects(
    olderThanDays: number = 365,
    archivedBy: string
  ): Promise<{ archived: number; errors: number }> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

      // Get old shelved projects
      const { data: oldProjects, error: selectError } = await supabase
        .from('shelved_projects_registry')
        .select('id, project_id, shelved_at')
        .lt('shelved_at', cutoffDate.toISOString());

      if (selectError) throw selectError;

      let archived = 0;
      let errors = 0;

      for (const project of oldProjects || []) {
        try {
          // Mark as archived (you could move to an archive table instead)
          await supabase
            .from('shelved_projects_registry')
            .update({
              cofunding_candidate: false,
              next_review_date: null
            })
            .eq('id', project.id);

          // Log the archival
          await supabase
            .from('activity_log')
            .insert({
              user_id: archivedBy,
              action: 'deleted',
              entity_type: 'project',
              entity_id: project.id,
              changes: {
                action_type: 'shelved_project_archived',
                shelved_days: Math.floor((Date.now() - new Date(project.shelved_at).getTime()) / (1000 * 60 * 60 * 24))
              },
              created_at: new Date().toISOString()
            });

          archived++;
        } catch (error) {
          console.error(`Failed to archive shelved project ${project.id}:`, error);
          errors++;
        }
      }

      console.log(`Archived ${archived} old shelved projects, ${errors} errors`);
      return { archived, errors };

    } catch (error) {
      console.error('Failed to archive old shelved projects:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const shelvedProjectsService = new ShelvedProjectsService();
