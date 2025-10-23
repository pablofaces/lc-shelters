import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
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

      const { data, error } = await supabase
        .from("project_comments")
        .select("*")
        .eq("project_id", projectId)
        .eq("tenant_id", currentTenant.tenant_id)
        .order("created_at", { ascending: false })

      if (error) throw error
      return data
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
      isInternal = false,
    }: {
      projectId: string
      commentText: string
      isInternal?: boolean
    }) => {
      if (!currentTenant || !user) {
        throw new Error("No tenant or user context")
      }

      const { data, error } = await supabase
        .from("project_comments")
        .insert({
          project_id: projectId,
          tenant_id: currentTenant.tenant_id,
          user_id: user.id,
          comment_text: commentText,
          is_internal: isInternal,
        })
        .select()
        .single()

      if (error) throw error
      return data
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["comments", "project", variables.projectId] })
    },
  })
}
