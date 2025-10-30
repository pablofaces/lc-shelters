import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { CommentRepository } from "@/infra/repositories/CommentRepository"
import { supabase } from "@/integrations/supabase/client"
import { useTenant } from "./useTenant"
import { useAuth } from "./useAuth"
import { useEffect } from "react"

export function useProjectComments(projectId: string | undefined) {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  // Set up real-time subscription for comments
  useEffect(() => {
    if (!currentTenant || !user || !projectId) return

    const channel = supabase
      .channel(`comments-${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'project_comments',
          filter: `project_id=eq.${projectId}`
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["comments", "project", projectId] })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [currentTenant, user, projectId, queryClient])

  return useQuery({
    queryKey: ["comments", "project", projectId, currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user || !projectId) {
        throw new Error("No tenant, user, or project ID")
      }

      const repo = new CommentRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getByProject(projectId)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch comments")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user && !!projectId,
  })
}

export function useAddComment() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({
      projectId,
      commentText,
      commentType,
      visibility = 'internal',
      requiresResponse = false,
      isTask = false,
      assignedToTenantId,
      dueDate,
      parentCommentId,
      contextReferenceId,
      contextReferenceType = 'standalone',
    }: {
      projectId: string
      commentText: string
      commentType?: string
      visibility?: 'internal' | 'external'
      requiresResponse?: boolean
      isTask?: boolean
      assignedToTenantId?: string
      dueDate?: string
      parentCommentId?: string
      contextReferenceId?: string
      contextReferenceType?: 'status_change' | 'activity' | 'document' | 'standalone'
    }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new CommentRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.create({
        project_id: projectId,
        tenant_id: currentTenant.tenant_id,
        user_id: user.id,
        comment_text: commentText,
        comment_type: commentType as any,
        visibility,
        requires_response: requiresResponse,
        is_task: isTask,
        task_status: isTask ? 'pending' : undefined,
        assigned_to_tenant_id: assignedToTenantId,
        due_date: dueDate,
        parent_comment_id: parentCommentId,
        context_reference_id: contextReferenceId,
        context_reference_type: contextReferenceType,
        priority: 'normal',
        resolved: false,
        edited: false,
      } as any)

      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to create comment")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["comments", "project", variables.projectId] })
    },
  })
}

export function useUpdateTaskStatus() {
  const queryClient = useQueryClient()
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useMutation({
    mutationFn: async ({
      commentId,
      projectId,
      status,
    }: {
      commentId: string
      projectId: string
      status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
    }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new CommentRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.updateTaskStatus(commentId, status)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to update task")
      }
      return result.data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["comments", "project", variables.projectId] })
    },
  })
}

export function usePendingTasks(tenantId?: string) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["tasks", "pending", tenantId || currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new CommentRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      const result = await repo.getPendingTasks(tenantId || currentTenant.tenant_id)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch tasks")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user,
  })
}

export function useAllTasks(tenantId?: string) {
  const { currentTenant } = useTenant()
  const { user } = useAuth()

  return useQuery({
    queryKey: ["tasks", "all", tenantId || currentTenant?.tenant_id],
    queryFn: async () => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const repo = new CommentRepository({
        userId: user.id,
        tenantId: currentTenant.tenant_id,
        role: currentTenant.role as any,
      })

      // Get all tasks assigned to this tenant across all projects
      const result = await repo.getAllTasksForTenant(tenantId || currentTenant.tenant_id)
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : "Failed to fetch tasks")
      }
      return result.data
    },
    enabled: !!currentTenant && !!user,
  })
}
