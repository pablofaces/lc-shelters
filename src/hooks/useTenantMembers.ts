import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"

export function useTenantMembers() {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["tenant-members", currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const { data, error } = await supabase
        .from("tenant_members")
        .select(`
          *,
          user:users!tenant_members_user_id_fkey(id, email)
        `)
        .eq("tenant_id", currentTenant.tenant_id)
        .eq("active", true)
        .order("joined_at", { ascending: false })

      if (error) throw error
      return data
    },
    enabled: !!currentTenant && !!user,
  })
}

export function useUpdateMemberRole() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()

  return useMutation({
    mutationFn: async ({ memberId, role }: { memberId: string; role: string }) => {
      if (!currentTenant) {
        throw new Error("No tenant context")
      }

      const { data, error } = await supabase
        .from("tenant_members")
        .update({ role })
        .eq("id", memberId)
        .eq("tenant_id", currentTenant.tenant_id)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant-members"] })
    },
  })
}

export function useDeactivateMember() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()

  return useMutation({
    mutationFn: async (memberId: string) => {
      if (!currentTenant) {
        throw new Error("No tenant context")
      }

      const { data, error } = await supabase
        .from("tenant_members")
        .update({ active: false })
        .eq("id", memberId)
        .eq("tenant_id", currentTenant.tenant_id)
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant-members"] })
    },
  })
}
