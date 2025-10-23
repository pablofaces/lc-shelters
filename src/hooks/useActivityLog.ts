import { useQuery } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"

export function useProjectActivityLog(projectId: string | undefined) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["activity-log", "project", projectId, currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user || !projectId) {
        throw new Error("No tenant, user, or project ID")
      }

      const { data, error } = await supabase
        .from("activity_log")
        .select("*")
        .eq("project_id", projectId)
        .eq("tenant_id", currentTenant.tenant_id)
        .order("created_at", { ascending: false })
        .limit(100)

      if (error) throw error
      return data
    },
    enabled: !!currentTenant && !!user && !!projectId,
  })
}
