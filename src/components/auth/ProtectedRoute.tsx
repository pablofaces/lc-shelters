import * as React from "react"
import { Navigate } from "react-router-dom"
import { useAuth } from "@/hooks/useAuth"
import { useTenant } from "@/hooks/useTenant"
import { LoadingSpinner } from "@/components/ui/loading-spinner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { TenantSelector } from "./TenantSelector"

interface ProtectedRouteProps {
  children: React.ReactNode
  adminOnly?: boolean
}

export function ProtectedRoute({ children, adminOnly = false }: ProtectedRouteProps) {
  const { user, loading: authLoading } = useAuth()
  const { currentTenant, loading: tenantLoading, availableTenants } = useTenant()

  // Show loading spinner while checking auth
  if (authLoading || tenantLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  // Redirect to login if not authenticated
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Show tenant selector modal if no tenant selected but tenants available
  if (!currentTenant && availableTenants.length > 0) {
    return (
      <Dialog open={true}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Select Tenant</DialogTitle>
            <DialogDescription>
              Please select a tenant to continue.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <TenantSelector />
          </div>
        </DialogContent>
      </Dialog>
    )
  }
  // if (!currentTenant && availableTenants.length === 0 && window.location.pathname !== '/no-access') {
  //   return <Navigate to="/no-access" replace />
  // }

  // Allow access to no-access page without tenant
  if (window.location.pathname === '/no-access') {
    return <>{children}</>
  }

  // Debug: Log route access
  console.log('🔐 ProtectedRoute:', {
    pathname: window.location.pathname,
    currentTenant: currentTenant?.tenant_name,
    tenantType: currentTenant?.tenant_type,
    role: currentTenant?.role,
    adminOnly
  })

  // Check admin role if required
  if (adminOnly && currentTenant?.role !== 'Admin' && currentTenant?.role !== 'Owner') {
    console.log('❌ ProtectedRoute: Admin access denied, redirecting to /app/projects')
    return <Navigate to="/app/projects" replace />
  }

  console.log('✅ ProtectedRoute: Access granted')

  // Render protected content
  return <>{children}</>
}
