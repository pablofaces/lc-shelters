// Traffic Priority Scoring System - Decision History & Audit Service
// Phase 4: Decision Authority (Week 6)
// File: src/lib/decisions/decision-history-service.ts

import { supabase } from '@/integrations/supabase/client';

export interface DecisionHistoryEntry {
  id: string;
  projectId: string;
  decision: string;
  reason?: string;
  decisionBy: string;
  decisionByName?: string;
  decisionAt: string;
  oldStatus?: string;
  newStatus?: string;
  priorityAlignment?: string;
  councilTier?: number;
  facesTier?: number;
  deferralUntil?: string;
  shelvedProjectId?: string;
  metadata?: Record<string, any>;
}

export interface ProjectDecisionTimeline {
  projectId: string;
  projectTitle: string;
  currentStatus: string;
  decisionCount: number;
  decisions: DecisionHistoryEntry[];
  firstDecision?: DecisionHistoryEntry;
  latestDecision?: DecisionHistoryEntry;
  statusTransitions: Array<{
    from: string;
    to: string;
    at: string;
    by: string;
  }>;
}

/**
 * Decision History & Audit Service
 * Tracks all Faces decisions and provides audit trails
 */
export class DecisionHistoryService {
  /**
   * Get decision history for a specific project
   */
  static async getProjectDecisionHistory(projectId: string): Promise<ProjectDecisionTimeline> {
    try {
      // Get project basic info
      const { data: project } = await supabase
        .from('projects')
        .select(`
          id,
          bus_stop_id,
          status,
          faces_decision,
          faces_decision_at,
          bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality),
          faces_decision_by,
          tenant:tenant_id(name)
        `)
        .eq('id', projectId)
        .single();

      if (!project) {
        throw new Error('Project not found');
      }

      // Get decision history from activity log
      const { data: activities } = await supabase
        .from('activity_log')
        .select(`
          id,
          action,
          details,
          created_at,
          user:user_id(id, email, raw_user_meta_data)
        `)
        .eq('resource_type', 'project')
        .eq('resource_id', projectId)
        .in('action', ['faces_decision_made', 'project_status_changed', 'project_unshelved'])
        .order('created_at', { ascending: false });

      // Transform activities to decision history
      const decisions: DecisionHistoryEntry[] = [];
      const statusTransitions: Array<{
        from: string;
        to: string;
        at: string;
        by: string;
      }> = [];

      for (const activity of activities || []) {
        if (activity.action === 'faces_decision_made') {
          const details = activity.details || {};
          decisions.push({
            id: activity.id,
            projectId,
            decision: details.decision,
            reason: details.reason,
            decisionBy: activity.user?.id || 'unknown',
            decisionByName: activity.user?.raw_user_meta_data?.full_name || activity.user?.email || 'Unknown User',
            decisionAt: activity.created_at,
            oldStatus: details.old_status,
            newStatus: details.new_status,
            priorityAlignment: details.priority_alignment,
            councilTier: details.council_tier,
            facesTier: details.faces_tier,
            deferralUntil: details.deferral_until,
            shelvedProjectId: details.shelved_project_id,
            metadata: details
          });
        }

        // Track status transitions
        if (activity.details?.old_status && activity.details?.new_status) {
          statusTransitions.push({
            from: activity.details.old_status,
            to: activity.details.new_status,
            at: activity.created_at,
            by: activity.user?.raw_user_meta_data?.full_name || activity.user?.email || 'Unknown User'
          });
        }
      }

      // Sort decisions chronologically (oldest first)
      decisions.sort((a, b) => new Date(a.decisionAt).getTime() - new Date(b.decisionAt).getTime());

      const timeline: ProjectDecisionTimeline = {
        projectId,
        projectTitle: (project as any).bus_stop?.street_name || `Project ${projectId.slice(0, 8)}`,
        currentStatus: project.status,
        decisionCount: decisions.length,
        decisions,
        statusTransitions,
      };

      if (decisions.length > 0) {
        timeline.firstDecision = decisions[0];
        timeline.latestDecision = decisions[decisions.length - 1];
      }

      return timeline;

    } catch (error) {
      console.error(`Failed to get decision history for project ${projectId}:`, error);
      throw error;
    }
  }

  /**
   * Get decision history across multiple projects
   */
  static async getBulkDecisionHistory(options: {
    limit?: number;
    offset?: number;
    decisionType?: string;
    decisionBy?: string;
    dateFrom?: string;
    dateTo?: string;
    status?: string;
  } = {}): Promise<{
    decisions: DecisionHistoryEntry[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      const {
        limit = 50,
        offset = 0,
        decisionType,
        decisionBy,
        dateFrom,
        dateTo,
        status
      } = options;

      let query = supabase
        .from('activity_log')
        .select(`
          id,
          resource_id,
          action,
          details,
          created_at,
          user:user_id(id, email, raw_user_meta_data),
          project:projects!resource_id(
            bus_stop_id,
            status,
            tenant:tenants!tenant_id(name),
            bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality)
          )
        `, { count: 'exact' })
        .eq('resource_type', 'project')
        .eq('action', 'faces_decision_made')
        .order('created_at', { ascending: false });

      // Apply filters
      if (decisionType) {
        query = query.eq('details->>decision', decisionType);
      }

      if (decisionBy) {
        query = query.eq('user_id', decisionBy);
      }

      if (dateFrom) {
        query = query.gte('created_at', dateFrom);
      }

      if (dateTo) {
        query = query.lte('created_at', dateTo);
      }

      if (status) {
        // This would require a join with projects table
        // For simplicity, we'll filter in JavaScript after fetching
      }

      // Apply pagination
      query = query.range(offset, offset + limit - 1);

      const { data, error, count } = await query;

      if (error) throw error;

      // Transform to DecisionHistoryEntry format
      const decisions: DecisionHistoryEntry[] = (data || [])
        .filter(item => {
          // Apply status filter if specified
          if (status && item.project?.status !== status) {
            return false;
          }
          return true;
        })
        .map(item => ({
          id: item.id,
          projectId: item.resource_id,
          decision: item.details?.decision,
          reason: item.details?.reason,
          decisionBy: item.user?.id || 'unknown',
          decisionByName: item.user?.raw_user_meta_data?.full_name || item.user?.email || 'Unknown User',
          decisionAt: item.created_at,
          oldStatus: item.details?.old_status,
          newStatus: item.details?.new_status,
          priorityAlignment: item.details?.priority_alignment,
          councilTier: item.details?.council_tier,
          facesTier: item.details?.faces_tier,
          deferralUntil: item.details?.deferral_until,
          shelvedProjectId: item.details?.shelved_project_id,
          metadata: item.details
        }));

      return {
        decisions,
        total: count || 0,
        hasMore: (offset + limit) < (count || 0)
      };

    } catch (error) {
      console.error('Failed to get bulk decision history:', error);
      throw error;
    }
  }

  /**
   * Get decision statistics and analytics
   */
  static async getDecisionAnalytics(options: {
    dateFrom?: string;
    dateTo?: string;
    decisionBy?: string;
  } = {}): Promise<{
    totalDecisions: number;
    decisionsByType: Record<string, number>;
    decisionsByUser: Record<string, number>;
    decisionsByStatus: Record<string, number>;
    averageDecisionTime: number; // days from submission to decision
    decisionsOverTime: Array<{
      date: string;
      count: number;
      approved: number;
      rejected: number;
      deferred: number;
      shelved: number;
    }>;
  }> {
    try {
      const { dateFrom, dateTo, decisionBy } = options;

      // Get all decision activities
      let query = supabase
        .from('activity_log')
        .select(`
          action,
          details,
          created_at,
          user_id,
          project:resource_id(created_at, status)
        `)
        .eq('resource_type', 'project')
        .eq('action', 'faces_decision_made')
        .order('created_at');

      if (dateFrom) query = query.gte('created_at', dateFrom);
      if (dateTo) query = query.lte('created_at', dateTo);
      if (decisionBy) query = query.eq('user_id', decisionBy);

      const { data: activities, error } = await query;
      if (error) throw error;

      // Initialize analytics
      const analytics = {
        totalDecisions: activities?.length || 0,
        decisionsByType: {} as Record<string, number>,
        decisionsByUser: {} as Record<string, number>,
        decisionsByStatus: {} as Record<string, number>,
        averageDecisionTime: 0,
        decisionsOverTime: [] as Array<{
          date: string;
          count: number;
          approved: number;
          rejected: number;
          deferred: number;
          shelved: number;
        }>
      };

      // Process activities
      const decisionTimes: number[] = [];
      const dailyStats: Record<string, {
        count: number;
        approved: number;
        rejected: number;
        deferred: number;
        shelved: number;
      }> = {};

      for (const activity of activities || []) {
        const details = activity.details || {};
        const decision = details.decision;
        const userId = activity.user_id;
        const project = activity.project;

        // Count by decision type
        analytics.decisionsByType[decision] = (analytics.decisionsByType[decision] || 0) + 1;

        // Count by user
        analytics.decisionsByUser[userId] = (analytics.decisionsByUser[userId] || 0) + 1;

        // Count by resulting status
        const resultingStatus = details.new_status || project?.status || 'unknown';
        analytics.decisionsByStatus[resultingStatus] = (analytics.decisionsByStatus[resultingStatus] || 0) + 1;

        // Calculate decision time (from project creation to decision)
        if (project?.created_at) {
          const projectCreated = new Date(project.created_at).getTime();
          const decisionMade = new Date(activity.created_at).getTime();
          const decisionTimeDays = (decisionMade - projectCreated) / (1000 * 60 * 60 * 24);
          decisionTimes.push(decisionTimeDays);
        }

        // Daily statistics
        const date = activity.created_at.split('T')[0]; // YYYY-MM-DD
        if (!dailyStats[date]) {
          dailyStats[date] = { count: 0, approved: 0, rejected: 0, deferred: 0, shelved: 0 };
        }
        dailyStats[date].count++;
        switch (decision) {
          case 'approved': dailyStats[date].approved++; break;
          case 'rejected': dailyStats[date].rejected++; break;
          case 'deferred': dailyStats[date].deferred++; break;
          case 'shelved': dailyStats[date].shelved++; break;
        }
      }

      // Calculate average decision time
      if (decisionTimes.length > 0) {
        analytics.averageDecisionTime = decisionTimes.reduce((sum, time) => sum + time, 0) / decisionTimes.length;
      }

      // Convert daily stats to array
      analytics.decisionsOverTime = Object.entries(dailyStats)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, stats]) => ({
          date,
          ...stats
        }));

      return analytics;

    } catch (error) {
      console.error('Failed to get decision analytics:', error);
      throw error;
    }
  }

  /**
   * Export decision history to CSV
   */
  static async exportDecisionHistory(options: {
    dateFrom?: string;
    dateTo?: string;
    decisionType?: string;
    format?: 'csv' | 'json';
  } = {}): Promise<string> {
    try {
      const { data } = await this.getBulkDecisionHistory({
        limit: 10000, // Large limit for export
        ...options
      });

      if (options.format === 'json') {
        return JSON.stringify(data.decisions, null, 2);
      }

      // CSV format
      const headers = [
        'Project ID',
        'Project Title',
        'Decision',
        'Reason',
        'Decision By',
        'Decision Date',
        'Old Status',
        'New Status',
        'Priority Alignment',
        'Council Tier',
        'Faces Tier'
      ];

      const rows = data.decisions.map(decision => [
        decision.projectId,
        decision.projectId.slice(0, 8), // Shortened for readability
        decision.decision,
        decision.reason || '',
        decision.decisionByName || decision.decisionBy,
        new Date(decision.decisionAt).toLocaleDateString(),
        decision.oldStatus || '',
        decision.newStatus || '',
        decision.priorityAlignment || '',
        decision.councilTier?.toString() || '',
        decision.facesTier?.toString() || ''
      ]);

      return [headers, ...rows]
        .map(row => row.map(cell => `"${cell}"`).join(','))
        .join('\n');

    } catch (error) {
      console.error('Failed to export decision history:', error);
      throw error;
    }
  }

  /**
   * Get decisions requiring follow-up
   */
  static async getDecisionsRequiringFollowUp(): Promise<{
    deferredProjects: Array<{
      projectId: string;
      projectTitle: string;
      deferredUntil: string;
      daysUntilExpiry: number;
      decisionBy: string;
    }>;
    shelvedProjects: Array<{
      projectId: string;
      projectTitle: string;
      shelvedDays: number;
      cofundingCandidate: boolean;
      lastReviewedAt?: string;
    }>;
  }> {
    try {
      // Get deferred projects expiring soon
      const { data: deferred } = await supabase
        .from('projects')
        .select(`
          id,
          bus_stop_id,
          deferral_until,
          faces_decision_by,
          tenant:tenant_id(name),
          bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality)
        `)
        .not('deferral_until', 'is', null)
        .gte('deferral_until', new Date().toISOString().split('T')[0]) // From today
        .lte('deferral_until', new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]) // Next 30 days
        .order('deferral_until');

      // Get shelved projects needing review
      const { data: shelved } = await supabase
        .from('shelved_projects_registry')
        .select(`
          id,
          project_id,
          shelved_at,
          cofunding_candidate,
          last_reviewed_at,
          project:projects(bus_stop_id, bus_stop:bus_stop_refs!bus_stop_id(id, tm_ref, street_name, locality))
        `)
        .or('last_reviewed_at.is.null,last_reviewed_at.lt.' + new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString()) // Not reviewed in 90 days
        .order('shelved_at', { ascending: false })
        .limit(50);

      const now = Date.now();

      return {
        deferredProjects: (deferred || []).map(project => ({
          projectId: project.id,
          projectTitle: (project as any).bus_stop?.street_name || `Project ${project.id.slice(0, 8)}`,
          deferredUntil: project.deferral_until,
          daysUntilExpiry: Math.ceil((new Date(project.deferral_until).getTime() - now) / (1000 * 60 * 60 * 24)),
          decisionBy: project.faces_decision_by
        })),
        shelvedProjects: (shelved || []).map(item => ({
          projectId: item.project_id,
          projectTitle: (item.project as any)?.bus_stop?.street_name || `Project ${item.project_id.slice(0, 8)}`,
          shelvedDays: Math.floor((now - new Date(item.shelved_at).getTime()) / (1000 * 60 * 60 * 24)),
          cofundingCandidate: item.cofunding_candidate,
          lastReviewedAt: item.last_reviewed_at
        }))
      };

    } catch (error) {
      console.error('Failed to get decisions requiring follow-up:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const decisionHistoryService = new DecisionHistoryService();
