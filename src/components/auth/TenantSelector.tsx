import * as React from "react"
import { useTenant } from "@/hooks/useTenant"
import { Select } from "@/components/ui/select"

export function TenantSelector() {
  const { currentTenant, availableTenants, switchTenant, loading } = useTenant()

  // Show loading or wait until tenants are loaded
  if (loading) {
    return null // Or show a loading spinner
  }

  // Show selector if user has multiple tenants OR is a master admin (who gets access to all tenants)
  if (availableTenants.length <= 1) {
    console.log('❌ Tenant selector hidden - only 1 or fewer tenants');
    return null
  }

  console.log('✅ Tenant selector visible - multiple tenants available');

  const handleTenantChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    try {
      await switchTenant(e.target.value)
      // Reload to refresh context
      window.location.reload()
    } catch (error) {
      console.error('Failed to switch tenant:', error)
    }
  }

  const options = availableTenants.map((tenant) => ({
    value: tenant.tenant_id,
    label: `${tenant.tenant_name} (${tenant.tenant_type})`,
  }))

  // Check if this is a master admin (has access to all active tenants)
  const isMasterAdmin = availableTenants.length > 1; // Master admins will have access to all tenants

  return (
    <div className="flex items-center gap-2">
      {isMasterAdmin && (
        <span className="text-xs text-amber-600 font-medium bg-amber-50 px-2 py-1 rounded">
          Master Admin
        </span>
      )}
      <Select
        value={currentTenant?.tenant_id || ''}
        onChange={handleTenantChange}
        options={options}
        className="w-full"
      />
    </div>
  )
}
