import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { PermissionService } from '@/services/PermissionService'
import { useTenant } from './useTenant'
import type { Role } from '@/domain/entities/types'

/**
 * Hook to check a single permission for the current user
 */
export function usePermission(permissionKey: string) {
  const { currentTenant } = useTenant()
  const [hasPermission, setHasPermission] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    async function checkPermission() {
      if (!currentTenant) {
        setHasPermission(false)
        setIsLoading(false)
        return
      }

      setIsLoading(true)
      const result = await PermissionService.hasPermission(
        currentTenant.id, // tenant_member_id
        currentTenant.role as Role,
        permissionKey
      )
      setHasPermission(result)
      setIsLoading(false)
    }

    checkPermission()
  }, [currentTenant, permissionKey])

  return { hasPermission, isLoading }
}

/**
 * Hook to get all permissions for the current user's role
 */
export function useRolePermissions() {
  const { currentTenant } = useTenant()

  return useQuery({
    queryKey: ['permissions', 'role', currentTenant?.role],
    queryFn: async () => {
      if (!currentTenant) {
        throw new Error('No current tenant')
      }
      return PermissionService.getPermissionsForRole(currentTenant.role as Role)
    },
    enabled: !!currentTenant,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to get user-specific permission overrides
 */
export function useUserOverrides() {
  const { currentTenant } = useTenant()

  return useQuery({
    queryKey: ['permissions', 'overrides', currentTenant?.id],
    queryFn: async () => {
      if (!currentTenant) {
        throw new Error('No current tenant')
      }
      return PermissionService.getUserOverrides(currentTenant.id)
    },
    enabled: !!currentTenant,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}

/**
 * Hook to get all available permissions in the system
 */
export function useAllPermissions() {
  return useQuery({
    queryKey: ['permissions', 'all'],
    queryFn: () => PermissionService.getAllPermissions(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

/**
 * Hook to get permissions grouped by category
 */
export function usePermissionsByCategory() {
  return useQuery({
    queryKey: ['permissions', 'by-category'],
    queryFn: () => PermissionService.getPermissionsByCategory(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}

/**
 * Convenience hooks for common permissions
 */
export function useCanSubmitApplication() {
  return usePermission('can_submit_application')
}

export function useCanAuthorizeApplication() {
  return usePermission('can_authorize_application')
}

export function useCanManageUsers() {
  return usePermission('can_manage_users')
}

export function useCanInviteUsers() {
  return usePermission('can_invite_users')
}

export function useCanDeleteDocuments() {
  return usePermission('can_delete_documents')
}

export function useCanManageTenantSettings() {
  return usePermission('can_manage_tenant_settings')
}

export function useCanViewAuditLogs() {
  return usePermission('can_view_audit_logs')
}

export function useCanApprovePayments() {
  return usePermission('can_approve_payments')
}
