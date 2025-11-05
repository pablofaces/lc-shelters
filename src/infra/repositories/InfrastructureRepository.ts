import { supabase } from '@/integrations/supabase/client';
import { Result } from '../../domain/entities/types';
import { IInfrastructureRepository } from '../../domain/interfaces/IInfrastructureRepository';
import { StopInfrastructure, InfrastructureScoreBreakdown, InfrastructureCompletenessScore } from '../../domain/entities';

export class InfrastructureRepository implements IInfrastructureRepository {
  async getByStopId(stopId: string): Promise<Result<StopInfrastructure>> {
    try {
      const { data, error } = await supabase
        .from('stop_infrastructure')
        .select('*')
        .eq('stop_id', stopId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') { // No rows returned
          return { success: true, data: null };
        }
        throw error;
      }
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getByTenant(tenantId: string): Promise<Result<StopInfrastructure[]>> {
    try {
      const { data, error } = await supabase
        .from('stop_infrastructure')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      return { success: true, data: data || [] };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async create(infrastructure: Omit<StopInfrastructure, 'id' | 'created_at' | 'updated_at'>): Promise<Result<StopInfrastructure>> {
    try {
      const { data, error } = await supabase
        .from('stop_infrastructure')
        .insert(infrastructure)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async update(stopId: string, updates: Partial<StopInfrastructure>): Promise<Result<StopInfrastructure>> {
    try {
      const { data, error } = await supabase
        .from('stop_infrastructure')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('stop_id', stopId)
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async delete(stopId: string): Promise<Result<void>> {
    try {
      const { error } = await supabase
        .from('stop_infrastructure')
        .delete()
        .eq('stop_id', stopId);

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async calculateScore(stopId: string): Promise<Result<number>> {
    try {
      // Use the PostgreSQL function we created in the migration
      const { data, error } = await supabase.rpc('calculate_infrastructure_score', {
        p_stop_id: stopId
      });

      if (error) throw error;
      return { success: true, data: data || 0 };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getCompletenessScore(stopId: string): Promise<Result<number>> {
    try {
      const result = await this.getByStopId(stopId);
      if (!result.success || !result.data) {
        return { success: true, data: 0 };
      }

      const infra = result.data;
      const fields = [
        infra.road_type,
        infra.pavement_exists,
        infra.pavement_width_m,
        infra.has_lighting,
        infra.surface_quality,
        infra.planning_likelihood_score,
        infra.shelter_type,
        infra.utility_conflict_risk,
      ];

      const completedFields = fields.filter(field =>
        field !== null && field !== undefined && field !== ''
      ).length;

      const completenessScore = completedFields / fields.length;
      return { success: true, data: Math.round(completenessScore * 100) / 100 };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  // Helper method to get detailed score breakdown
  async getScoreBreakdown(stopId: string): Promise<Result<InfrastructureScoreBreakdown>> {
    try {
      const result = await this.getByStopId(stopId);
      if (!result.success || !result.data) {
        return { success: true, data: null };
      }

      const infra = result.data;
      let breakdown: InfrastructureScoreBreakdown = {
        pavement_score: 0,
        road_type_score: 0,
        lighting_score: 0,
        surface_score: 0,
        planning_score: 0,
        shelter_score: 0,
        utility_penalty: 0,
        total_score: 0,
      };

      // Pavement width (0-30 points)
      if (infra.pavement_exists && infra.pavement_width_m) {
        breakdown.pavement_score = Math.min(30, infra.pavement_width_m * 10);
      }

      // Road type (0-20 points)
      const roadScores = { primary: 20, secondary: 15, residential: 10, service: 5 };
      breakdown.road_type_score = roadScores[infra.road_type] || 0;

      // Lighting (0-10 points)
      if (infra.has_lighting) {
        breakdown.lighting_score = 10;
      }

      // Surface quality (0-10 points)
      const surfaceScores = { excellent: 10, good: 7, fair: 4, poor: 2 };
      breakdown.surface_score = surfaceScores[infra.surface_quality] || 0;

      // Planning likelihood (0-20 points)
      if (infra.planning_likelihood_score) {
        breakdown.planning_score = Math.round(infra.planning_likelihood_score / 5);
      }

      // Shelter (0-10 points)
      const shelterScores = { full_shelter: 10, partial_shelter: 7, pole_only: 4, no_shelter: 1 };
      breakdown.shelter_score = shelterScores[infra.shelter_type] || 0;

      // Utility risk penalty (0 to -10 points)
      const utilityPenalties = { low: 0, medium: -3, high: -6, critical: -10 };
      breakdown.utility_penalty = utilityPenalties[infra.utility_conflict_risk] || 0;

      // Total score
      breakdown.total_score = Math.max(0, Math.min(100,
        breakdown.pavement_score +
        breakdown.road_type_score +
        breakdown.lighting_score +
        breakdown.surface_score +
        breakdown.planning_score +
        breakdown.shelter_score +
        breakdown.utility_penalty
      ));

      return { success: true, data: breakdown };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  // Helper method for validation
  async validateInfrastructure(stopId: string): Promise<Result<{
    is_valid: boolean;
    errors: string[];
    warnings: string[];
  }>> {
    try {
      const result = await this.getByStopId(stopId);
      if (!result.success || !result.data) {
        return { success: true, data: { is_valid: false, errors: ['No infrastructure data found'], warnings: [] } };
      }

      const infra = result.data;
      const errors: string[] = [];
      const warnings: string[] = [];

      // Validation rules
      if (infra.pavement_exists && (!infra.pavement_width_m || infra.pavement_width_m <= 0)) {
        errors.push('Pavement exists but width is not specified or invalid');
      }

      if (!infra.pavement_exists && infra.pavement_width_m && infra.pavement_width_m > 0) {
        errors.push('Pavement width specified but pavement_exists is false');
      }

      if (infra.pavement_width_m && infra.pavement_width_m > 10) {
        warnings.push('Pavement width seems unusually large (>10m)');
      }

      if (infra.sight_distance_m && infra.sight_distance_m > 500) {
        warnings.push('Sight distance seems unusually large (>500m)');
      }

      return {
        success: true,
        data: {
          is_valid: errors.length === 0,
          errors,
          warnings,
        }
      };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
