import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AuthService } from '../../domain/services/AuthService';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '../../hooks/useAuth';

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
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      loadUserTenants();
    } else {
      // Clear tenant data when user logs out
      setCurrentTenant(null);
      setAvailableTenants([]);
      setLoading(false);
    }
  }, [user]);

  const loadUserTenants = async () => {
    try {
      // Use the user from AuthContext instead of making another API call
      if (!user) {
        console.log('❌ No user found, aborting loadUserTenants');
        setLoading(false);
        return;
      }

      console.log('👤 Loading tenants for user:', user.email, user.id);

      // First, get all active tenants to check for master admin status
      const { data: allTenants, error: allTenantsError } = await supabase
        .from('tenants')
        .select('id, name, type, region, contact_email, contact_phone, active')
        .eq('active', true);

      if (allTenantsError) {
        console.error('❌ Error fetching all tenants:', allTenantsError);
        throw allTenantsError;
      }

      // Get user's tenant memberships
      const tenantsResult = await AuthService.getUserTenants(user.id);
      if (tenantsResult.success) {
        const userTenants = tenantsResult.data;
        const activeTenants = (allTenants || []).map(t => ({
          tenant_id: t.id,
          tenant_name: t.name,
          tenant_type: t.type,
          role: 'Owner' // Master admin has Owner role on all tenants
        }));

        // Check if user is master admin (Owner of all active tenants)
        const ownerMemberships = userTenants.filter(t => t.role === 'Owner');
        const isMasterAdmin = ownerMemberships.length === activeTenants.length && activeTenants.length > 0;

        console.log('🔍 Tenant Context Debug:');
        console.log('- User:', user.email);
        console.log('- User Tenants:', userTenants);
        console.log('- Active Tenants:', activeTenants);
        console.log('- Owner Memberships:', ownerMemberships.length);
        console.log('- Is Master Admin:', isMasterAdmin);

        if (isMasterAdmin) {
          // Master admin gets access to all tenants
          console.log('✅ Setting available tenants for MASTER ADMIN:', activeTenants);
          setAvailableTenants(activeTenants);
        } else {
          // Regular user gets access to their assigned tenants only
          console.log('👤 Setting available tenants for REGULAR USER:', userTenants);
          setAvailableTenants(userTenants);
        }

        // Try to restore current tenant from localStorage
        const stored = AuthService.getCurrentTenant();
        if (stored) {
          const tenantPool = isMasterAdmin ? activeTenants : userTenants;
          const tenant = tenantPool.find(t => t.tenant_id === stored.tenantId);
          if (tenant) {
            setCurrentTenant(tenant);
          } else {
            // If stored tenant not available, select first tenant with bus stops, or first tenant
            const tenantWithBusStops = tenantPool.find(t => t.tenant_name === 'Valletta Local Council');
            setCurrentTenant(tenantWithBusStops || tenantPool[0] || null);
          }
        } else {
          // No stored tenant, select first tenant with bus stops, or first tenant
          const tenantPool = isMasterAdmin ? activeTenants : userTenants;
          const tenantWithBusStops = tenantPool.find(t => t.tenant_name === 'Valletta Local Council');
          setCurrentTenant(tenantWithBusStops || tenantPool[0] || null);
        }
      }
    } catch (error) {
      console.error('💥 CRITICAL ERROR in loadUserTenants:', error);
      console.error('Error details:', JSON.stringify(error, null, 2));
    } finally {
      console.log('🏁 loadUserTenants FINISHED, setting loading to false');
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
