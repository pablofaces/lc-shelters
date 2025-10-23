import { useQuery } from "@tanstack/react-query"
import { DocumentRepository } from "@/infra/repositories/DocumentRepository"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"
import { DocumentCategory } from "@/domain/entities/types"

export function useProjectDocuments(projectId: string | undefined, category?: DocumentCategory) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["documents", "project", projectId, category, currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user || !projectId) {
        throw new Error("No tenant, user, or project ID")
      }

      const repo = new DocumentRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getByProject(projectId, category)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch documents")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user && !!projectId,
  })
}

export function useAllDocuments() {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["documents", "all", currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      // Get all documents for the tenant
      const { data, error } = await import("@/integrations/supabase/client").then(m => m.supabase
        .from("documents")
        .select(`
          *,
          projects!inner(
            id,
            bus_stop_id,
            bus_stop_refs!inner(
              tm_ref,
              locality,
              street_name
            )
          )
        `)
        .eq("tenant_id", currentTenant.tenant_id)
        .order("created_at", { ascending: false })
      )

      if (error) throw error
      return data
    },
    enabled: !!currentTenant && !!user,
  })
}
