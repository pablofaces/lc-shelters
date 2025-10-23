import { useQuery, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"
import { useEffect } from "react"

export function useNotifications() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  // Set up real-time subscription
  useEffect(() => {
    if (!currentTenant || !user) return

    const channel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notification_log',
          filter: `tenant_id=eq.${currentTenant.tenant_id}`
        },
        () => {
          // Invalidate query to refetch notifications
          queryClient.invalidateQueries({ queryKey: ["notifications", currentTenant.tenant_id, user.id] })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [currentTenant, user, queryClient])

  return useQuery({
    queryKey: ["notifications", currentTenant?.tenant_id, user?.id],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const { data, error } = await supabase
        .from("notification_log")
        .select("*")
        .eq("tenant_id", currentTenant.tenant_id)
        .order("sent_at", { ascending: false })
        .limit(50)

      if (error) throw error
      return data
    },
    enabled: !!currentTenant && !!user,
  })
}

export function useProjectNotifications(projectId: string | undefined) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["notifications", "project", projectId, currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user || !projectId) {
        throw new Error("No tenant, user, or project ID")
      }

      const { data, error } = await supabase
        .from("notification_log")
        .select("*")
        .eq("tenant_id", currentTenant.tenant_id)
        .eq("project_id", projectId)
        .order("sent_at", { ascending: false })
        .limit(20)

      if (error) throw error
      return data
    },
    enabled: !!currentTenant && !!user && !!projectId,
  })
}
