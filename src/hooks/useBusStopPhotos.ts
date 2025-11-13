/**
 * Hook to fetch bus stop photos from centralized photos table
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface BusStopPhoto {
  id: string;
  bus_stop_id: string;
  source_type: string;
  storage_type: string;
  storage_path: string;
  attribution?: string;
  is_primary: boolean;
  is_public: boolean;
  caption?: string;
  direction?: string;
  uploaded_at: string;
}

export function useBusStopPhotos(busStopId: string | undefined) {
  return useQuery({
    queryKey: ['bus-stop-photos', busStopId],
    queryFn: async () => {
      if (!busStopId) return null;

      const { data, error } = await supabase
        .from('photos')
        .select('*')
        .eq('bus_stop_id', busStopId)
        .eq('status', 'active')
        .eq('is_public', true)
        .order('is_primary', { ascending: false })
        .order('uploaded_at', { ascending: false });

      if (error) {
        console.error('[useBusStopPhotos] Error fetching photos:', error);
        throw error;
      }

      return data as BusStopPhoto[];
    },
    enabled: !!busStopId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function usePrimaryPhoto(busStopId: string | undefined) {
  return useQuery({
    queryKey: ['bus-stop-primary-photo', busStopId],
    queryFn: async () => {
      if (!busStopId) return null;

      const { data, error } = await supabase
        .from('photos')
        .select('*')
        .eq('bus_stop_id', busStopId)
        .eq('status', 'active')
        .eq('is_public', true)
        .eq('is_primary', true)
        .maybeSingle();

      if (error) {
        console.error('[usePrimaryPhoto] Error fetching primary photo:', error);
        throw error;
      }

      return data as BusStopPhoto | null;
    },
    enabled: !!busStopId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
