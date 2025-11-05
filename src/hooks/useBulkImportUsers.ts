import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useTenant } from '@/hooks/useTenant';

export interface BulkImportUser {
  id: string;
  email: string;
  title: string;
  firstName: string;
  lastName: string;
  councilName: string;
  designation: string;
  role: string;
  invitationStatus: 'pending' | 'invited' | 'accepted' | 'expired' | 'cancelled';
  invitationSentAt?: string;
  invitationExpiresAt?: string;
  registrationCompletedAt?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface UseBulkImportUsersReturn {
  data: BulkImportUser[] | undefined;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useBulkImportUsers(viewAllTenants: boolean = false): UseBulkImportUsersReturn {
  const { currentTenant } = useTenant();
  
  // Faces admins can view all tenants, others see only their tenant
  const isFaces = currentTenant?.type === 'Faces';
  const showAllTenants = viewAllTenants && isFaces;
  
  const query = useQuery({
    queryKey: ['bulk-import-users', currentTenant?.tenant_id, showAllTenants],
    queryFn: async (): Promise<BulkImportUser[]> => {
      if (!currentTenant?.tenant_id && !showAllTenants) {
        console.log('⚠️ No current tenant, returning empty array');
        return [];
      }
      
      if (showAllTenants) {
        console.log('🔍 Fetching ALL users across ALL tenants (Faces admin view)');
      } else {
        console.log('🔍 Fetching bulk import users for tenant:', currentTenant.tenant_id);
      }
      
      let query = supabase
        .from('tenant_members')
        .select(`
          *,
          tenant:tenants!tenant_members_tenant_id_fkey(name, type)
        `);
      
      // Only filter by tenant if not viewing all tenants
      if (!showAllTenants && currentTenant?.tenant_id) {
        query = query.eq('tenant_id', currentTenant.tenant_id);
      }
      
      const { data, error } = await query.order('joined_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching bulk import users:', error);
        throw error;
      }
      
      console.log('✅ Fetched bulk import users:', data?.length || 0, 'records');

      // Transform the data to match our interface
      // Using 'any' to handle fields that may not exist yet (before migration is run)
      return (data || []).map((member: any) => ({
        id: member.id,
        email: member.email || '',
        title: member.title || '',
        firstName: member.first_name || '',
        lastName: member.last_name || '',
        councilName: member.tenant?.name || 'Unknown Council',
        designation: member.function_title || member.role || 'User',
        role: member.role || 'User',
        invitationStatus: (member.invitation_status || 'pending') as BulkImportUser['invitationStatus'],
        invitationSentAt: member.invitation_sent_at || undefined,
        invitationExpiresAt: member.invitation_expires_at || undefined,
        registrationCompletedAt: member.registration_completed_at || undefined,
        active: member.active ?? false,
        created_at: member.created_at || member.joined_at || new Date().toISOString(),
        updated_at: member.updated_at || member.joined_at || new Date().toISOString(),
      }));
    },
    staleTime: 30000, // Data stays fresh for 30 seconds
    refetchInterval: 60000, // Refetch every minute to show registration progress
  });

  return {
    data: query.data,
    isLoading: query.isLoading,
    error: query.error as Error | null,
    refetch: query.refetch,
  };
}
