import { useQuery } from "@tanstack/react-query"
import { BusStopRepository } from "@/infra/repositories/BusStopRepository"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"

export function useBusStops() {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["bus-stops", currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new BusStopRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getByTenant()
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch bus stops")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user,
  })
}

export function useBusStop(id: string | undefined) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["bus-stop", id, currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user || !id) {
        throw new Error("No tenant, user, or bus stop ID")
      }

      const repo = new BusStopRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getById(id)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch bus stop")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user && !!id,
  })
}
