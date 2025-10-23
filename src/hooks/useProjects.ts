import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ProjectRepository } from "@/infra/repositories/ProjectRepository"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"
import { ProjectStatus } from "@/domain/entities/types"

export function useProjects(filters?: { status?: ProjectStatus; busStopId?: string }) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["projects", currentTenant?.tenant_id, filters],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getByTenant(filters)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch projects")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user,
  })
}

export function useProject(id: string | undefined) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["project", id, currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user || !id) {
        throw new Error("No tenant, user, or project ID")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getById(id)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch project")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user && !!id,
  })
}

export function useProjectTimeline(id: string | undefined) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["project-timeline", id, currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user || !id) {
        throw new Error("No tenant, user, or project ID")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getTimeline(id)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch timeline")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user && !!id,
  })
}

export function useTransitionProjectStatus() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, newStatus, notes }: { projectId: string; newStatus: ProjectStatus; notes?: string }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.transitionStatus(projectId, newStatus, notes)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to transition status")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      queryClient.invalidateQueries({ queryKey: ["project-timeline", variables.projectId] })
    },
  })
}
