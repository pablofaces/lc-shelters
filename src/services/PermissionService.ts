import { supabase } from '@/integrations/supabase/client'
import type { Role } from '@/domain/entities/types'

// =====================================================
// PERMISSION SERVICE
// Database-driven permission management
// =====================================================

/**
 * Cache for role permissions
 * Key: role name
 * Value: Set of permission keys
 */
const rolePermissionCache = new Map<string, {
  permissions: Set<string>
  timestamp: number
}>()

/**
 * Cache for user-specific permission overrides
 * Key: tenant_member_id
 * Value: Map of permission_key -> granted
 */
const userOverrideCache = new Map<string, {
  overrides: Map<string, boolean>
  timestamp: number
}>()

const CACHE_TTL = 5 * 60 * 1000 // 5 minutes

export interface Permission {
  id: string
  permission_key: string
  display_name: string
  category: string
  description?: string
  is_active: boolean
}

export interface RolePermission {
  role_id: string
  permission_key: string
  granted: boolean
}

export interface UserPermissionOverride {
  id: string
  tenant_member_id: string
  permission_key: string
  granted: boolean
  granted_by: string
  granted_at: string
  reason?: string
}

export class PermissionService {
  /**
   * Get all permissions for a role (with caching)
   */
  static async getPermissionsForRole(role: Role): Promise<Set<string>> {
    // Check cache
    const cached = rolePermissionCache.get(role)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.permissions
    }

    try {
      // Query database using the helper function
      const { data, error } = await supabase.rpc('get_role_permissions', {
        role_name: role
      })

      if (error) {
        console.error('Error fetching role permissions:', error)
        return new Set()
      }

      const permissions = new Set(
        (data as Array<{ permission_key: string; granted: boolean }>)
          ?.filter(p => p.granted)
          .map(p => p.permission_key) || []
      )

      // Cache the result
      rolePermissionCache.set(role, {
        permissions,
        timestamp: Date.now()
      })

      return permissions
    } catch (error) {
      console.error('Error in getPermissionsForRole:', error)
      return new Set()
    }
  }

  /**
   * Get user-specific permission overrides
   */
  static async getUserOverrides(tenantMemberId: string): Promise<Map<string, boolean>> {
    // Check cache
    const cached = userOverrideCache.get(tenantMemberId)
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.overrides
    }

    try {
      const { data, error } = await supabase
        .from('user_permission_overrides')
        .select('permission_key, granted')
        .eq('tenant_member_id', tenantMemberId)

      if (error) {
        console.error('Error fetching user overrides:', error)
        return new Map()
      }

      const overrides = new Map(
        (data || []).map(o => [o.permission_key, o.granted])
      )

      // Cache the result
      userOverrideCache.set(tenantMemberId, {
        overrides,
        timestamp: Date.now()
      })

      return overrides
    } catch (error) {
      console.error('Error in getUserOverrides:', error)
      return new Map()
    }
  }

  /**
   * Check if a user has a specific permission
   * Checks user overrides first, then role permissions
   */
  static async hasPermission(
    tenantMemberId: string,
    role: Role,
    permissionKey: string
  ): Promise<boolean> {
    try {
      // 1. Check user-specific override first
      const overrides = await this.getUserOverrides(tenantMemberId)
      if (overrides.has(permissionKey)) {
        return overrides.get(permissionKey)!
      }

      // 2. Check role permissions
      const rolePermissions = await this.getPermissionsForRole(role)
      return rolePermissions.has(permissionKey)
    } catch (error) {
      console.error('Error checking permission:', error)
      return false
    }
  }

  /**
   * Use database function for permission check (alternative method)
   */
  static async hasPermissionViaRPC(
    tenantMemberId: string,
    permissionKey: string
  ): Promise<boolean> {
    try {
      const { data, error } = await supabase.rpc('user_has_permission', {
        p_tenant_member_id: tenantMemberId,
        p_permission_key: permissionKey
      })

      if (error) {
        console.error('Error checking permission via RPC:', error)
        return false
      }

      return data === true
    } catch (error) {
      console.error('Error in hasPermissionViaRPC:', error)
      return false
    }
  }

  /**
   * Grant or revoke a specific permission for a user
   * (Executive Secretary or Owner only)
   */
  static async setUserPermission(
    tenantMemberId: string,
    permissionKey: string,
    granted: boolean,
    grantedBy: string,
    reason?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_permission_overrides')
        .upsert({
          tenant_member_id: tenantMemberId,
          permission_key: permissionKey,
          granted,
          granted_by: grantedBy,
          granted_at: new Date().toISOString(),
          reason
        })

      if (error) {
        console.error('Error setting user permission:', error)
        return { success: false, error: error.message }
      }

      // Clear cache for this user
      userOverrideCache.delete(tenantMemberId)

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * Remove a user permission override
   */
  static async removeUserPermission(
    tenantMemberId: string,
    permissionKey: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('user_permission_overrides')
        .delete()
        .eq('tenant_member_id', tenantMemberId)
        .eq('permission_key', permissionKey)

      if (error) {
        return { success: false, error: error.message }
      }

      // Clear cache for this user
      userOverrideCache.delete(tenantMemberId)

      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  }

  /**
   * Get all permissions in the system
   */
  static async getAllPermissions(): Promise<Permission[]> {
    try {
      const { data, error } = await supabase
        .from('permissions')
        .select('*')
        .eq('is_active', true)
        .order('category', { ascending: true })
        .order('display_name', { ascending: true })

      if (error) {
        console.error('Error fetching permissions:', error)
        return []
      }

      return data || []
    } catch (error) {
      console.error('Error in getAllPermissions:', error)
      return []
    }
  }

  /**
   * Get permissions grouped by category
   */
  static async getPermissionsByCategory(): Promise<Record<string, Permission[]>> {
    const permissions = await this.getAllPermissions()
    
    return permissions.reduce((acc, perm) => {
      if (!acc[perm.category]) {
        acc[perm.category] = []
      }
      acc[perm.category].push(perm)
      return acc
    }, {} as Record<string, Permission[]>)
  }

  /**
   * Clear all caches (useful for testing or after permission changes)
   */
  static clearCache(): void {
    rolePermissionCache.clear()
    userOverrideCache.clear()
  }

  /**
   * Invalidate cache for specific role
   */
  static invalidateRoleCache(role: Role): void {
    rolePermissionCache.delete(role)
  }

  /**
   * Invalidate cache for specific user
   */
  static invalidateUserCache(tenantMemberId: string): void {
    userOverrideCache.delete(tenantMemberId)
  }
}

// =====================================================
// CONVENIENCE HELPERS FOR COMMON PERMISSIONS
// =====================================================

export async function canSubmitApplication(
  tenantMemberId: string,
  role: Role
): Promise<boolean> {
  return PermissionService.hasPermission(
    tenantMemberId,
    role,
    'can_submit_application'
  )
}

export async function canAuthorizeApplication(
  tenantMemberId: string,
  role: Role
): Promise<boolean> {
  return PermissionService.hasPermission(
    tenantMemberId,
    role,
    'can_authorize_application'
  )
}

export async function canManageUsers(
  tenantMemberId: string,
  role: Role
): Promise<boolean> {
  return PermissionService.hasPermission(
    tenantMemberId,
    role,
    'can_manage_users'
  )
}

export async function canInviteUsers(
  tenantMemberId: string,
  role: Role
): Promise<boolean> {
  return PermissionService.hasPermission(
    tenantMemberId,
    role,
    'can_invite_users'
  )
}

export async function canDeleteDocuments(
  tenantMemberId: string,
  role: Role
): Promise<boolean> {
  return PermissionService.hasPermission(
    tenantMemberId,
    role,
    'can_delete_documents'
  )
}
