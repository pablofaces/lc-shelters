import { supabase } from '@/integrations/supabase/client';
import { Result } from '../../domain/entities/types';
import { ICommercialViabilityRepository } from '../../domain/interfaces/ICommercialViabilityRepository';
import {
  CommercialViability,
  TrafficImpressionData,
  CommercialContextScores
} from '../../domain/entities';

export interface ICommercialViabilityRepository {
  // Commercial viability operations
  getByStopId(stopId: string): Promise<Result<CommercialViability>>;
  createOrUpdate(viability: Partial<CommercialViability>): Promise<Result<CommercialViability>>;
  calculateViability(stopId: string): Promise<Result<number>>;

  // Traffic impression data operations
  getTrafficData(stopId: string): Promise<Result<TrafficImpressionData>>;
  createOrUpdateTrafficData(data: Partial<TrafficImpressionData>): Promise<Result<TrafficImpressionData>>;

  // Commercial context operations
  getCommercialContext(stopId: string): Promise<Result<CommercialContextScores>>;
  createOrUpdateCommercialContext(data: Partial<CommercialContextScores>): Promise<Result<CommercialContextScores>>;
}

export class CommercialViabilityRepository implements ICommercialViabilityRepository {
  async getByStopId(stopId: string): Promise<Result<CommercialViability>> {
    try {
      const { data, error } = await supabase
        .from('commercial_viability')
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

  async createOrUpdate(viability: Partial<CommercialViability>): Promise<Result<CommercialViability>> {
    try {
      const { data, error } = await supabase
        .from('commercial_viability')
        .upsert({
          ...viability,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return { success: true, data };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async calculateViability(stopId: string): Promise<Result<number>> {
    try {
      // Use the PostgreSQL function we created
      const { data, error } = await supabase.rpc('calculate_commercial_viability', {
        p_stop_id: stopId
      });

      if (error) throw error;
      return { success: true, data: data || 0 };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getTrafficData(stopId: string): Promise<Result<TrafficImpressionData>> {
    try {
      const { data, error } = await supabase
        .from('traffic_impression_data')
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

  async createOrUpdateTrafficData(data: Partial<TrafficImpressionData>): Promise<Result<TrafficImpressionData>> {
    try {
      const { data: result, error } = await supabase
        .from('traffic_impression_data')
        .upsert({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  async getCommercialContext(stopId: string): Promise<Result<CommercialContextScores>> {
    try {
      const { data, error } = await supabase
        .from('commercial_context_scores')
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

  async createOrUpdateCommercialContext(data: Partial<CommercialContextScores>): Promise<Result<CommercialContextScores>> {
    try {
      const { data: result, error } = await supabase
        .from('commercial_context_scores')
        .upsert({
          ...data,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;
      return { success: true, data: result };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  // Helper method to get complete viability assessment
  async getCompleteViabilityAssessment(stopId: string): Promise<Result<{
    viability: CommercialViability;
    traffic: TrafficImpressionData;
    context: CommercialContextScores;
  }>> {
    try {
      const [viabilityResult, trafficResult, contextResult] = await Promise.all([
        this.getByStopId(stopId),
        this.getTrafficData(stopId),
        this.getCommercialContext(stopId),
      ]);

      if (!viabilityResult.success) throw viabilityResult.error;
      if (!trafficResult.success) throw trafficResult.error;
      if (!contextResult.success) throw contextResult.error;

      return {
        success: true,
        data: {
          viability: viabilityResult.data,
          traffic: trafficResult.data,
          context: contextResult.data,
        },
      };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  // Helper method to check if data exists for a stop
  async hasData(stopId: string): Promise<boolean> {
    try {
      const results = await Promise.all([
        this.getByStopId(stopId),
        this.getTrafficData(stopId),
        this.getCommercialContext(stopId),
      ]);

      return results.some(result => result.success && result.data !== null);
    } catch (error) {
      return false;
    }
  }

  // Method to get viability statistics across all stops
  async getViabilityStatistics(): Promise<Result<{
    total_stops: number;
    stops_with_data: number;
    average_score: number;
    high_potential_stops: number; // score >= 75
    medium_potential_stops: number; // score 50-74
    low_potential_stops: number; // score < 50
    average_cpm: number;
    total_monthly_impressions: number;
  }>> {
    try {
      // Get statistics from the database
      const { data, error } = await supabase
        .from('commercial_viability')
        .select(`
          overall_viability_score,
          final_cpm,
          total_monthly_impressions
        `);

      if (error) throw error;

      if (!data || data.length === 0) {
        return {
          success: true,
          data: {
            total_stops: 0,
            stops_with_data: 0,
            average_score: 0,
            high_potential_stops: 0,
            medium_potential_stops: 0,
            low_potential_stops: 0,
            average_cpm: 0,
            total_monthly_impressions: 0,
          },
        };
      }

      const scores = data.map(item => item.overall_viability_score || 0);
      const cpms = data.map(item => item.final_cpm || 0).filter(cpm => cpm > 0);
      const impressions = data.map(item => item.total_monthly_impressions || 0);

      const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length;
      const averageCpm = cpms.length > 0 ? cpms.reduce((a, b) => a + b, 0) / cpms.length : 0;
      const totalImpressions = impressions.reduce((a, b) => a + b, 0);

      const highPotential = scores.filter(score => score >= 75).length;
      const mediumPotential = scores.filter(score => score >= 50 && score < 75).length;
      const lowPotential = scores.filter(score => score < 50).length;

      return {
        success: true,
        data: {
          total_stops: data.length,
          stops_with_data: data.length,
          average_score: Math.round(averageScore),
          high_potential_stops: highPotential,
          medium_potential_stops: mediumPotential,
          low_potential_stops: lowPotential,
          average_cpm: Math.round(averageCpm * 100) / 100,
          total_monthly_impressions: totalImpressions,
        },
      };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }
}
