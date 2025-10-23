import { useQuery } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"

export function useNotifications() {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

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
    refetchInterval: 30000, // Refetch every 30 seconds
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
