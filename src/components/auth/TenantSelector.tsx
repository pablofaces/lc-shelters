import * as React from "react"
import { useTenant } from "@/hooks/useTenant"
import { Select } from "@/components/ui/select"

export function TenantSelector() {
  const { currentTenant, availableTenants, switchTenant } = useTenant()

  // Hidden if user only has 1 tenant
  if (availableTenants.length <= 1) {
    return null
  }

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

  return (
    <Select
      value={currentTenant?.tenant_id || ''}
      onChange={handleTenantChange}
      options={options}
      className="w-full"
    />
  )
}
