import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthService } from '../../domain/services/AuthService';

interface Tenant {
  tenant_id: string;
  role: string;
  tenant_name: string;
  tenant_type: string;
}

interface TenantContextType {
  currentTenant: Tenant | null;
  availableTenants: Tenant[];
  switchTenant: (tenantId: string) => Promise<void>;
  loading: boolean;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export const useTenant = () => {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
};

interface TenantProviderProps {
  children: ReactNode;
}

export const TenantProvider: React.FC<TenantProviderProps> = ({ children }) => {
  const [currentTenant, setCurrentTenant] = useState<Tenant | null>(null);
  const [availableTenants, setAvailableTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserTenants();
  }, []);

  const loadUserTenants = async () => {
    try {
      const userResult = await AuthService.getCurrentUser();
      if (!userResult.success || !userResult.data) {
        setLoading(false);
        return;
      }

      const tenantsResult = await AuthService.getUserTenants(userResult.data.id);
      if (tenantsResult.success) {
        setAvailableTenants(tenantsResult.data);

        // Try to restore current tenant from localStorage
        const stored = AuthService.getCurrentTenant();
        if (stored) {
          const tenant = tenantsResult.data.find(t => t.tenant_id === stored.tenantId);
          if (tenant) {
            setCurrentTenant(tenant);
          } else {
            // If stored tenant not available, select first one
            setCurrentTenant(tenantsResult.data[0] || null);
          }
        } else {
          // No stored tenant, select first one
          setCurrentTenant(tenantsResult.data[0] || null);
        }
      }
    } catch (error) {
      console.error('Failed to load tenants:', error);
    } finally {
      setLoading(false);
    }
  };

  const switchTenant = async (tenantId: string) => {
    const result = await AuthService.switchTenant(tenantId);
    if (!result.success) {
      throw new Error(result.success === false ? result.error.message : 'Switch tenant failed');
    }
    const tenant = availableTenants.find(t => t.tenant_id === tenantId);
    if (tenant) {
      setCurrentTenant(tenant);
    }
  };

  const value: TenantContextType = {
    currentTenant,
    availableTenants,
    switchTenant,
    loading,
  };

  return (
    <TenantContext.Provider value={value}>
      {children}
    </TenantContext.Provider>
  );
};
