import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { SurveyorInvitation } from "@/domain/entities/surveyor"
import { ProjectRepository } from "@/infra/repositories/ProjectRepository"
import { supabase } from "@/integrations/supabase/client"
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

// Hook for Faces to view all projects across tenants (for submittal management)
export function useAllProjectsForFaces() {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["all-projects-faces"],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      // Only allow Faces tenant to use this hook
      if (currentTenant.tenant_type !== 'Faces') {
        throw new Error("Unauthorized: Only Faces can view all projects")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getAllProjects()
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch all projects")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user && currentTenant.tenant_type === 'Faces',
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
    retry: false,
    refetchOnMount: false,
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

export function useDeleteProject() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async (projectId: string) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.delete(projectId)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to delete project")
      }
      return result.data
    },
    onSuccess: () => {
      // Invalidate all project-related queries
      queryClient.invalidateQueries({ queryKey: ["projects"] })
      queryClient.invalidateQueries({ queryKey: ["all-projects-faces"] })
    },
  })
}

// Complex Workflow Hooks - Phase 1: Preliminary Review
export function useRequestEligibilityReview() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, notes }: { projectId: string; notes: string }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.requestEligibilityReview(projectId, notes)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to request eligibility review")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

export function useSubmitEligibilityReview() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, documents }: { projectId: string; documents: File[] }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.submitEligibilityReview(projectId, documents)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to submit eligibility review")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

// Phase 2: Survey & Positioning
export function useRequestSurvey() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, surveyorDetails }: { projectId: string; surveyorDetails: any }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.requestSurvey(projectId, surveyorDetails)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to request survey")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

export function useCompleteSurvey() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, cadFile, pdfFile }: { projectId: string; cadFile: File; pdfFile: File }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.completeSurvey(projectId, cadFile, pdfFile)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to complete survey")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

export function useCompletePositioning() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, drawings, documentation }: { projectId: string; drawings: File[]; documentation: File[] }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.completePositioning(projectId, drawings, documentation)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to complete positioning")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

// Phase 3: Planning Application
export function useAssignArchitect() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, architectId }: { projectId: string; architectId: string }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.assignArchitect(projectId, architectId)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to assign architect")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

export function useSubmitPlanningApplication() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, documents, paReference }: { projectId: string; documents: File[]; paReference: string }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.submitPlanningApplication(projectId, documents, paReference)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to submit planning application")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

export function useUploadDecisionNotice() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({ projectId, notice, paReference }: { projectId: string; notice: File; paReference: string }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new ProjectRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.uploadDecisionNotice(projectId, notice, paReference)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to upload decision notice")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["project", variables.projectId] })
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
  })
}

// =====================================================
// SURVEYOR INVITATION HOOKS
// =====================================================

/**
 * Hook to fetch surveyor invitation data for a project
 * Includes email tracking information from Resend integration
 */
export function useSurveyorInvitation(projectId: string | undefined) {
  const { data, error, isLoading } = useQuery({
    queryKey: ['surveyor-invitation', projectId],
    queryFn: async () => {
      if (!projectId) return null
      
      const { data, error } = await supabase
        .from('surveyor_invitations')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      
      if (error) throw error
      return data as SurveyorInvitation | null
    },
    enabled: !!projectId,
    staleTime: 30000,
    refetchInterval: 60000,
  })

  return { data, error, isLoading }
}

/**
 * Hook to check email delivery status
 */
export function useEmailDeliveryStatus(projectId: string | undefined) {
  const { data: invitation } = useSurveyorInvitation(projectId)
  
  return {
    isPending: invitation?.email_status === 'pending',
    isSent: invitation?.email_status === 'sent',
    isDelivered: invitation?.email_status === 'delivered',
    isFailed: invitation?.email_status === 'failed',
    isBounced: invitation?.email_status === 'bounced',
    isComplained: invitation?.email_status === 'complained',
    wasOpened: !!invitation?.email_opened_at,
    wasClicked: !!invitation?.email_clicked_at,
    error: invitation?.email_error,
    resendEmailId: invitation?.resend_email_id,
  }
}
