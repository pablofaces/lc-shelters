import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'

interface AnalyticsFilters {
  dateFrom?: Date
  dateTo?: Date
  council?: string
}

export const useAnalyticsData = (filters: AnalyticsFilters = {}) => {
  return useQuery({
    queryKey: ['analytics', filters],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('get-analytics-data', {
        body: filters
      })

      if (error) throw error
      return data
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  })
}

export const useProjectAnalytics = (projectId: string) => {
  return useQuery({
    queryKey: ['project-analytics', projectId],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('get-project-analytics', {
        body: { projectId }
      })

      if (error) throw error
      return data
    },
    enabled: !!projectId,
  })
}

export const useCouncilAnalytics = (councilId?: string) => {
  return useQuery({
    queryKey: ['council-analytics', councilId],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke('get-council-analytics', {
        body: { councilId }
      })

      if (error) throw error
      return data
    },
    enabled: !!councilId,
  })
}
