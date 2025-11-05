/**
 * Intelligence Hooks
 * 
 * React hooks for fetching and managing location intelligence data
 */

import { useQuery } from '@tanstack/react-query';
import { intelligenceService } from '@/services/LocationIntelligenceService';
import { SiteLocationIntelligence } from '@/domain/entities/osm-enrichment';

/**
 * Get intelligence for a specific site
 */
export function useSiteIntelligence(siteId?: string) {
  return useQuery({
    queryKey: ['intelligence', siteId],
    queryFn: async () => {
      if (!siteId) return null;
      return await intelligenceService.getSiteIntelligence(siteId);
    },
    enabled: !!siteId,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
}

/**
 * Get top performing sites
 */
export function useTopSites(limit: number = 10) {
  return useQuery({
    queryKey: ['intelligence', 'top', limit],
    queryFn: async () => {
      return await intelligenceService.getTopSites(limit);
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Get intelligence statistics
 */
export function useIntelligenceStatistics() {
  return useQuery({
    queryKey: ['intelligence', 'statistics'],
    queryFn: async () => {
      return await intelligenceService.getStatistics();
    },
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Get sites by tier
 */
export function useSitesByTier(minTier: number) {
  return useQuery({
    queryKey: ['intelligence', 'tier', minTier],
    queryFn: async () => {
      return await intelligenceService.getSitesByTier(minTier);
    },
    enabled: minTier > 0,
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Get sites by zone
 */
export function useSitesByZone(zoneType: string) {
  return useQuery({
    queryKey: ['intelligence', 'zone', zoneType],
    queryFn: async () => {
      return await intelligenceService.getSitesByZone(zoneType);
    },
    enabled: !!zoneType,
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Get sites by audience
 */
export function useSitesByAudience(audienceProfile: string) {
  return useQuery({
    queryKey: ['intelligence', 'audience', audienceProfile],
    queryFn: async () => {
      return await intelligenceService.getSitesByAudience(audienceProfile);
    },
    enabled: !!audienceProfile,
    staleTime: 1000 * 60 * 5,
  });
}

/**
 * Search sites by tags
 */
export function useSitesByTags(tags: string[]) {
  return useQuery({
    queryKey: ['intelligence', 'tags', ...tags],
    queryFn: async () => {
      return await intelligenceService.searchByTags(tags);
    },
    enabled: tags.length > 0,
    staleTime: 1000 * 60 * 5,
  });
}
