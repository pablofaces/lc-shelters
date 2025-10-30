// Traffic Priority Scoring System - Faces Decision Authority Service
// Phase 4: Decision Authority (Week 6)
// File: src/lib/decisions/faces-decision-service.ts

import { supabase } from '@/integrations/supabase/client';
import { shelvedProjectsRepository } from '@/infrastructure/repositories/SiteRepository';
import {
  ProjectWithTrafficPriority,
  ShelvedProject,
  CreateShelvedProject,
  UpdateShelvedProject
} from '@/domain/entities/traffic-priority';

export type DecisionType = 'approved' | 'rejected' | 'deferred' | 'shelved';

export interface DecisionRequest {
  projectId: string;
  decision: DecisionType;
  reason?: string;
  deferralUntil?: string;
  decisionBy: string; // User ID
  decisionAt?: string;
}

export interface DecisionResult {
  success: boolean;
  projectId: string;
  oldStatus?: string;
  newStatus?: string;
  decision: DecisionType;
  shelvedProjectId?: string;
  error?: string;
}

export interface DecisionWorkflowState {
  projectId: string;
  currentStatus: string;
  availableDecisions: DecisionType[];
  requiresReason: boolean;
  canDefer: boolean;
  canShelve: boolean;
  priorityAlignment?: 'aligned' | 'council_higher' | 'faces_higher';
  councilTier?: number;
  facesTier?: number;
}

/**
 * Faces Decision Authority Service
 * Handles Approve/Reject/Defer/Shelve workflows with proper business logic
 */
export class FacesDecisionService {
  /**
   * Execute a decision on a project
   */
  static async executeDecision(request: DecisionRequest): Promise<DecisionResult> {
    try {
      console.log(`Executing ${request.decision} decision for project ${request.projectId}`);

      // Validate decision
      const validation = await this.validateDecision(request);
      if (!validation.valid) {
        return {
          success: false,
          projectId: request.projectId,
          decision: request.decision,
          error: validation.error
        };
      }

      // Get current project state
      const currentProject = await this.getProjectState(request.projectId);
      if (!currentProject) {
        return {
          success: false,
          projectId: request.projectId,
          decision: request.decision,
          error: 'Project not found'
        };
      }

      // Execute the decision
      const result = await this.processDecision(request, currentProject);

      // Log the decision
      await this.logDecision(request, result);

      // Send notifications
      await this.sendNotifications(request, result);

      console.log(`Decision ${request.decision} executed successfully for project ${request.projectId}`);

      return result;

    } catch (error) {
      console.error(`Error executing decision for project ${request.projectId}:`, error);

      return {
        success: false,
        projectId: request.projectId,
        decision: request.decision,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get available decisions for a project
   */
  static async getAvailableDecisions(projectId: string): Promise<DecisionWorkflowState> {
    try {
      const project = await this.getProjectState(projectId);
      if (!project) {
        throw new Error('Project not found');
      }

      const state: DecisionWorkflowState = {
        projectId,
        currentStatus: project.status || 'unknown',
        availableDecisions: [],
        requiresReason: false,
        canDefer: false,
        canShelve: false,
        priorityAlignment: this.calculateAlignment(project.council_priority_tier, project.faces_priority_tier),
        councilTier: project.council_priority_tier,
        facesTier: project.faces_priority_tier
      };

      // Determine available decisions based on current status
      switch (project.status) {
        case 'AWAITING_FACES_APPROVAL':
        case 'ELIGIBILITY_REVIEW_REQUESTED':
        case 'ELIGIBILITY_REVIEW_SUBMITTED':
          // Preliminary decisions
          state.availableDecisions = ['approved', 'rejected', 'deferred'];
          state.requiresReason = true;
          state.canDefer = true;
          state.canShelve = false; // Too early to shelve
          break;

        case 'SURVEY_REQUESTED':
        case 'SURVEY_COMPLETED':
        case 'POSITIONING_COMPLETED':
        case 'ARCHITECT_ENGAGED':
        case 'PLANNING_APPLICATION_SUBMITTED':
        case 'PLANNING_DECISION_REQUESTED':
        case 'PLANNING_DECISION_RECEIVED':
        case 'DECISION_NOTICE_UPLOADED':
        case 'DNO_SUBMITTED':
        case 'DNO_APPROVED':
        case 'CIVIL_WORKS_IN_PROGRESS':
        case 'CIVIL_WORKS_DONE':
        case 'CERTIFIED':
        case 'INSTALL_SCHEDULED':
          // Technical/implementation phase decisions
          state.availableDecisions = ['approved', 'rejected', 'deferred', 'shelved'];
          state.requiresReason = true;
          state.canDefer = true;
          state.canShelve = true;
          break;

        case 'INSTALLED':
        case 'COMPLETE':
          // Already completed - no decisions available
          state.availableDecisions = [];
          break;

        case 'FACES_REJECTED':
        case 'CANCELLED':
          // Already terminated - no decisions available
          state.availableDecisions = [];
          break;

        default:
          // Default to full set of decisions
          state.availableDecisions = ['approved', 'rejected', 'deferred', 'shelved'];
          state.requiresReason = true;
          state.canDefer = true;
          state.canShelve = true;
      }

      // Special logic for low priority sites - encourage shelving
      if (state.facesTier && state.facesTier >= 8) {
        // High encouragement to shelve low commercial value sites
        state.canShelve = true;
      }

      return state;

    } catch (error) {
      console.error(`Error getting available decisions for project ${projectId}:`, error);
      throw error;
    }
  }

  /**
   * Validate a decision request
   */
  private static async validateDecision(request: DecisionRequest): Promise<{ valid: boolean; error?: string }> {
    // Check if project exists and is in a valid state
    const project = await this.getProjectState(request.projectId);
    if (!project) {
      return { valid: false, error: 'Project not found' };
    }

    // Check if decision is allowed for current status
    const workflowState = await this.getAvailableDecisions(request.projectId);
    if (!workflowState.availableDecisions.includes(request.decision)) {
      return {
        valid: false,
        error: `Decision '${request.decision}' is not available for project in status '${workflowState.currentStatus}'`
      };
    }

    // Validate deferral date if deferring
    if (request.decision === 'deferred' && !request.deferralUntil) {
      return { valid: false, error: 'Deferral date is required when deferring a project' };
    }

    if (request.decision === 'deferred' && request.deferralUntil) {
      const deferralDate = new Date(request.deferralUntil);
      const now = new Date();
      if (deferralDate <= now) {
        return { valid: false, error: 'Deferral date must be in the future' };
      }
    }

    // Validate reason for certain decisions
    if (['rejected', 'deferred', 'shelved'].includes(request.decision) && !request.reason?.trim()) {
      return { valid: false, error: `Reason is required for ${request.decision} decisions` };
    }

    return { valid: true };
  }

  /**
   * Process the actual decision
   */
  private static async processDecision(
    request: DecisionRequest,
    currentProject: ProjectWithTrafficPriority
  ): Promise<DecisionResult> {
    const result: DecisionResult = {
      success: true,
      projectId: request.projectId,
      oldStatus: currentProject.status,
      decision: request.decision
    };

    // Update project status and decision fields
    const updateData: any = {
      faces_decision: request.decision,
      faces_decision_reason: request.reason,
      faces_decision_at: request.decisionAt || new Date().toISOString(),
      faces_decision_by: request.decisionBy
    };

    // Set status based on decision
    switch (request.decision) {
      case 'approved':
        // Keep current status - approval doesn't change workflow status
        break;

      case 'rejected':
        updateData.status = 'FACES_REJECTED';
        result.newStatus = 'FACES_REJECTED';
        break;

      case 'deferred':
        updateData.deferral_until = request.deferralUntil;
        // Status remains the same, but deferral_until is set
        break;

      case 'shelved':
        updateData.status = 'SHELVED';
        result.newStatus = 'SHELVED';

        // Create shelved project record
        const shelvedData: CreateShelvedProject = {
          project_id: request.projectId,
          council_priority_tier: currentProject.council_priority_tier,
          faces_priority_tier: currentProject.faces_priority_tier,
          shelved_reason: request.reason,
        };

        const shelvedProject = await shelvedProjectsRepository.create(shelvedData);
        result.shelvedProjectId = shelvedProject.id;
        break;
    }

    // Update the project
    const { error } = await supabase
      .from('projects')
      .update(updateData)
      .eq('id', request.projectId);

    if (error) throw error;

    return result;
  }

  /**
   * Log the decision for audit purposes
   */
  private static async logDecision(request: DecisionRequest, result: DecisionResult): Promise<void> {
    try {
      await supabase
        .from('activity_log')
        .insert({
          user_id: request.decisionBy,
          action: 'faces_decision_made',
          resource_type: 'project',
          resource_id: request.projectId,
          details: {
            decision: request.decision,
            reason: request.reason,
            old_status: result.oldStatus,
            new_status: result.newStatus,
            priority_alignment: await this.getPriorityAlignment(request.projectId),
            deferral_until: request.deferralUntil,
            shelved_project_id: result.shelvedProjectId
          },
          created_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Failed to log decision:', error);
      // Don't throw - logging failure shouldn't break the decision
    }
  }

  /**
   * Send notifications to relevant parties
   */
  private static async sendNotifications(request: DecisionRequest, result: DecisionResult): Promise<void> {
    try {
      // Get project and tenant info for notification
      const { data: project } = await supabase
        .from('projects')
        .select(`
          id,
          bus_stop_id,
          tenant:tenant_id(id, name, type),
          potential_site:potential_site_id(site_name)
        `)
        .eq('id', request.projectId)
        .single();

      if (!project) return;

      // Send notification to council (if not approved)
      if (request.decision !== 'approved' && project.tenant?.type === 'LocalCouncil') {
        await this.sendCouncilNotification(project, request, result);
      }

      // Send internal Faces notification
      await this.sendFacesNotification(project, request, result);

    } catch (error) {
      console.error('Failed to send notifications:', error);
      // Don't throw - notification failure shouldn't break the decision
    }
  }

  /**
   * Get project current state
   */
  private static async getProjectState(projectId: string): Promise<ProjectWithTrafficPriority | null> {
    const { data, error } = await supabase
      .from('projects')
      .select(`
        *,
        potential_site:potential_site_id(*),
        tenant:tenants!tenant_id(id, name, type)
      `)
      .eq('id', projectId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  /**
   * Calculate priority alignment
   */
  private static calculateAlignment(councilTier?: number, facesTier?: number): 'aligned' | 'council_higher' | 'faces_higher' | undefined {
    if (!councilTier || !facesTier) return undefined;

    const difference = councilTier - facesTier;
    if (Math.abs(difference) <= 1) return 'aligned';
    return difference > 1 ? 'council_higher' : 'faces_higher';
  }

  /**
   * Get priority alignment for logging
   */
  private static async getPriorityAlignment(projectId: string): Promise<string | undefined> {
    const project = await this.getProjectState(projectId);
    if (!project) return undefined;

    return this.calculateAlignment(project.council_priority_tier, project.faces_priority_tier) || undefined;
  }

  /**
   * Send notification to council
   */
  private static async sendCouncilNotification(
    project: any,
    request: DecisionRequest,
    result: DecisionResult
  ): Promise<void> {
    // Implementation for council notifications
    // This would integrate with your notification system
    console.log(`Sending ${request.decision} notification to council for project ${request.projectId}`);
  }

  /**
   * Send internal Faces notification
   */
  private static async sendFacesNotification(
    project: any,
    request: DecisionRequest,
    result: DecisionResult
  ): Promise<void> {
    // Implementation for Faces internal notifications
    console.log(`Sending ${request.decision} internal notification for project ${request.projectId}`);
  }

  /**
   * Bulk decision processing for multiple projects
   */
  static async executeBulkDecisions(requests: DecisionRequest[]): Promise<DecisionResult[]> {
    const results: DecisionResult[] = [];

    for (const request of requests) {
      try {
        const result = await this.executeDecision(request);
        results.push(result);

        // Small delay to avoid overwhelming the database
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        results.push({
          success: false,
          projectId: request.projectId,
          decision: request.decision,
          error: error instanceof Error ? error.message : 'Bulk decision failed'
        });
      }
    }

    return results;
  }

  /**
   * Get decision statistics for dashboard
   */
  static async getDecisionStats(): Promise<{
    totalDecisions: number;
    approved: number;
    rejected: number;
    deferred: number;
    shelved: number;
    recentDecisions: any[];
  }> {
    try {
      // Get decision counts
      const { data: stats } = await supabase
        .from('projects')
        .select('faces_decision')
        .not('faces_decision', 'is', null);

      const decisionCounts = {
        totalDecisions: stats?.length || 0,
        approved: 0,
        rejected: 0,
        deferred: 0,
        shelved: 0
      };

      stats?.forEach((project: any) => {
        switch (project.faces_decision) {
          case 'approved': decisionCounts.approved++; break;
          case 'rejected': decisionCounts.rejected++; break;
          case 'deferred': decisionCounts.deferred++; break;
          case 'shelved': decisionCounts.shelved++; break;
        }
      });

      // Get recent decisions
      const { data: recentDecisions } = await supabase
        .from('projects')
        .select(`
          id,
          bus_stop_id,
          faces_decision,
          faces_decision_reason,
          faces_decision_at,
          faces_decision_by,
          status,
          tenant:tenant_id(name)
        `)
        .not('faces_decision', 'is', null)
        .order('faces_decision_at', { ascending: false })
        .limit(10);

      return {
        ...decisionCounts,
        recentDecisions: recentDecisions || []
      };

    } catch (error) {
      console.error('Failed to get decision stats:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const facesDecisionService = new FacesDecisionService();
