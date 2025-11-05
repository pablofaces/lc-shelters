import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { CPMCalculationService } from '../services/CPMCalculationService';
import { CommercialViabilityRepository } from '../infra/repositories/CommercialViabilityRepository';
import {
  ImpressionCalculationParams,
  ImpressionResults,
  CPMCalculationParams,
  CPMResults,
  CommercialViabilityScore,
  CommercialViability,
  TrafficImpressionData,
  CommercialContextScores,
} from '../domain/entities';

const cpmService = new CPMCalculationService();
const repository = new CommercialViabilityRepository();

// Hook for calculating impressions
export function useImpressionCalculation(params: ImpressionCalculationParams | undefined) {
  return useQuery({
    queryKey: ['impression-calculation', params],
    queryFn: async () => {
      if (!params) throw new Error('No parameters provided');
      return cpmService.calculateImpressions(params);
    },
    enabled: !!params,
  });
}

// Hook for calculating CPM
export function useCPMCalculation(params: CPMCalculationParams | undefined) {
  return useQuery({
    queryKey: ['cpm-calculation', params],
    queryFn: async () => {
      if (!params) throw new Error('No parameters provided');
      return cpmService.calculateCPM(params);
    },
    enabled: !!params,
  });
}

// Hook for commercial viability score
export function useCommercialViabilityScore(
  impressionResults: ImpressionResults | undefined,
  cpmResults: CPMResults | undefined,
  additionalFactors: {
    planning_score: number;
    commercial_context_score: number;
    infrastructure_score: number;
    location_score: number;
  } | undefined
) {
  return useQuery({
    queryKey: ['commercial-viability-score', impressionResults, cpmResults, additionalFactors],
    queryFn: async () => {
      if (!impressionResults || !cpmResults || !additionalFactors) {
        throw new Error('Missing required parameters');
      }
      return cpmService.calculateCommercialViability(impressionResults, cpmResults, additionalFactors);
    },
    enabled: !!(impressionResults && cpmResults && additionalFactors),
  });
}

// Hook for commercial viability data
export function useCommercialViability(stopId: string | undefined) {
  return useQuery({
    queryKey: ['commercial-viability', stopId],
    queryFn: async () => {
      if (!stopId) throw new Error('No stop ID provided');
      const result = await repository.getByStopId(stopId);
      if (!result.success) throw result.error;
      return result.data;
    },
    enabled: !!stopId,
  });
}

// Hook for traffic impression data
export function useTrafficImpressionData(stopId: string | undefined) {
  return useQuery({
    queryKey: ['traffic-impression-data', stopId],
    queryFn: async () => {
      if (!stopId) throw new Error('No stop ID provided');
      const result = await repository.getTrafficData(stopId);
      if (!result.success) throw result.error;
      return result.data;
    },
    enabled: !!stopId,
  });
}

// Hook for commercial context scores
export function useCommercialContextScores(stopId: string | undefined) {
  return useQuery({
    queryKey: ['commercial-context-scores', stopId],
    queryFn: async () => {
      if (!stopId) throw new Error('No stop ID provided');
      const result = await repository.getCommercialContext(stopId);
      if (!result.success) throw result.error;
      return result.data;
    },
    enabled: !!stopId,
  });
}

// Hook for complete viability assessment
export function useCompleteViabilityAssessment(stopId: string | undefined) {
  return useQuery({
    queryKey: ['complete-viability-assessment', stopId],
    queryFn: async () => {
      if (!stopId) throw new Error('No stop ID provided');
      const result = await repository.getCompleteViabilityAssessment(stopId);
      if (!result.success) throw result.error;
      return result.data;
    },
    enabled: !!stopId,
  });
}

// Hook for viability statistics
export function useViabilityStatistics() {
  return useQuery({
    queryKey: ['viability-statistics'],
    queryFn: async () => {
      const result = await repository.getViabilityStatistics();
      if (!result.success) throw result.error;
      return result.data;
    },
  });
}

// Mutation for updating commercial viability
export function useUpdateCommercialViability() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ stopId, data }: { stopId: string; data: Partial<CommercialViability> }) => {
      const result = await repository.createOrUpdate({ ...data, stop_id: stopId });
      if (!result.success) throw result.error;
      return result.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['commercial-viability', data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ['complete-viability-assessment', data.stop_id] });
    },
  });
}

// Mutation for updating traffic impression data
export function useUpdateTrafficImpressionData() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ stopId, data }: { stopId: string; data: Partial<TrafficImpressionData> }) => {
      const result = await repository.createOrUpdateTrafficData({ ...data, stop_id: stopId });
      if (!result.success) throw result.error;
      return result.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['traffic-impression-data', data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ['complete-viability-assessment', data.stop_id] });
    },
  });
}

// Mutation for updating commercial context scores
export function useUpdateCommercialContextScores() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ stopId, data }: { stopId: string; data: Partial<CommercialContextScores> }) => {
      const result = await repository.createOrUpdateCommercialContext({ ...data, stop_id: stopId });
      if (!result.success) throw result.error;
      return result.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['commercial-context-scores', data.stop_id] });
      queryClient.invalidateQueries({ queryKey: ['complete-viability-assessment', data.stop_id] });
    },
  });
}

// Hook for industry benchmarks
export function useIndustryBenchmarks() {
  return useQuery({
    queryKey: ['industry-benchmarks'],
    queryFn: () => cpmService.getIndustryBenchmarks(),
    staleTime: 24 * 60 * 60 * 1000, // 24 hours
  });
}

// Hook for validating calculation inputs
export function useValidateCalculationInputs() {
  return {
    validateImpressionInputs: (params: ImpressionCalculationParams) =>
      cpmService.validateInputs(params),
    validateCPMInputs: (params: CPMCalculationParams) =>
      cpmService.validateInputs(params),
  };
}
