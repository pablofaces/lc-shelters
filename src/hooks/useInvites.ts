import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"

export function useInvites() {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["invites", currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const { data, error } = await supabase
        .from("invites")
        .select("*")
        .eq("tenant_id", currentTenant.tenant_id)
        .order("created_at", { ascending: false })

      if (error) throw error
      return data
    },
    enabled: !!currentTenant && !!user,
  })
}

export function useCreateInvite() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()

  return useMutation({
    mutationFn: async ({ email, role }: { email: string; role: string }) => {
      if (!currentTenant) {
        throw new Error("No tenant context")
      }

      const { data, error } = await supabase.rpc("create_invite", {
        p_email: email,
        p_tenant_id: currentTenant.tenant_id,
        p_role: role,
      })

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invites"] })
    },
  })
}
