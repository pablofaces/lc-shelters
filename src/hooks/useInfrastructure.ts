import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { InfrastructureRepository } from "@/infra/repositories/InfrastructureRepository";
import { StopInfrastructure, InfrastructureScoreBreakdown } from "@/domain/entities";

const repo = new InfrastructureRepository();

export function useInfrastructure(stopId: string | undefined) {
  return useQuery({
    queryKey: ["infrastructure", stopId],
    queryFn: async () => {
      if (!stopId) {
        throw new Error("No stop ID provided");
      }

      const result = await repo.getByStopId(stopId);
      if (!result.success) {
        throw new Error(result.error?.message || "Failed to fetch infrastructure data");
      }
      return result.data;
    },
    enabled: !!stopId,
  });
}

export function useInfrastructureScore(stopId: string | undefined) {
  return useQuery({
    queryKey: ["infrastructure-score", stopId],
    queryFn: async () => {
      if (!stopId) {
        throw new Error("No stop ID provided");
      }

      const result = await repo.calculateScore(stopId);
      if (!result.success) {
        throw new Error(result.error?.message || "Failed to calculate infrastructure score");
      }
      return result.data;
    },
    enabled: !!stopId,
  });
}

export function useInfrastructureCompleteness(stopId: string | undefined) {
  return useQuery({
    queryKey: ["infrastructure-completeness", stopId],
    queryFn: async () => {
      if (!stopId) {
        throw new Error("No stop ID provided");
      }

      const result = await repo.getCompletenessScore(stopId);
      if (!result.success) {
        throw new Error(result.error?.message || "Failed to calculate completeness score");
      }
      return result.data;
    },
    enabled: !!stopId,
  });
}

export function useInfrastructureScoreBreakdown(stopId: string | undefined) {
  return useQuery({
    queryKey: ["infrastructure-breakdown", stopId],
    queryFn: async () => {
      if (!stopId) {
        throw new Error("No stop ID provided");
      }

      // This method doesn't exist on the interface, it's a helper method
      // We'll implement it directly here or add it to the repository
      const result = await repo.getByStopId(stopId);
      if (!result.success || !result.data) {
        return null;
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

      return breakdown;
    },
    enabled: !!stopId,
  });
}

// Mutations for creating/updating infrastructure data
export function useCreateInfrastructure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<StopInfrastructure, 'id' | 'created_at' | 'updated_at'>) => {
      const result = await repo.create(data);
      if (!result.success) {
        throw new Error(result.error?.message || "Failed to create infrastructure data");
      }
      return result.data;
    },
    onSuccess: (data) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["infrastructure", data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-score", data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-completeness", data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-breakdown", data.stop_id] });
    },
  });
}

export function useUpdateInfrastructure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ stopId, updates }: { stopId: string; updates: Partial<StopInfrastructure> }) => {
      const result = await repo.update(stopId, updates);
      if (!result.success) {
        throw new Error(result.error?.message || "Failed to update infrastructure data");
      }
      return result.data;
    },
    onSuccess: (data) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["infrastructure", data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-score", data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-completeness", data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-breakdown", data.stop_id] });
    },
  });
}

export function useDeleteInfrastructure() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (stopId: string) => {
      const result = await repo.delete(stopId);
      if (!result.success) {
        throw new Error(result.error?.message || "Failed to delete infrastructure data");
      }
      return stopId;
    },
    onSuccess: (stopId) => {
      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["infrastructure", stopId] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-score", stopId] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-completeness", stopId] });
      queryClient.invalidateQueries({ queryKey: ["infrastructure-breakdown", stopId] });
    },
  });
}
