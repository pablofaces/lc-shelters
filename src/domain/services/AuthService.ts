import { supabase } from '@/integrations/supabase/client';
import { Result } from '../entities';

export class AuthService {
  static async signInWithMagicLink(email: string): Promise<Result<void>> {
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/accept`,
        },
      });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async signInWithPassword(email: string, password: string): Promise<Result<void>> {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async signOut(): Promise<Result<void>> {
    try {
      // First try to get the current session
      const { data: { session } } = await supabase.auth.getSession();
      
      // If no session exists, just clear local storage and return success
      if (!session) {
        await supabase.auth.signOut({ scope: 'local' });
        return { success: true, data: undefined };
      }
      
      // Session exists, do a proper global sign out
      const { error } = await supabase.auth.signOut();
      
      // Ignore session-related errors - user is already logged out
      if (error) {
        const errorMessage = error.message.toLowerCase();
        if (errorMessage.includes('session not found') || 
            errorMessage.includes('session missing') ||
            errorMessage.includes('auth session missing')) {
          // Session already gone, treat as successful logout
          await supabase.auth.signOut({ scope: 'local' });
          return { success: true, data: undefined };
        }
        throw error;
      }
      return { success: true, data: undefined };
    } catch (error) {
      const errorMessage = (error as Error).message.toLowerCase();
      // Also catch session errors in the catch block
      if (errorMessage.includes('session not found') || 
          errorMessage.includes('session missing') ||
          errorMessage.includes('auth session missing')) {
        // Clear local session as fallback
        await supabase.auth.signOut({ scope: 'local' });
        return { success: true, data: undefined };
      }
      return { success: false, error: error as Error };
    }
  }

  static async getCurrentUser() {
    try {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error) throw error;
      return { success: true, data: user };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async getUserTenants(userId: string): Promise<Result<Array<{ tenant_id: string; role: string; tenant_name: string; tenant_type: string }>>> {
    try {
      const { data, error } = await supabase
        .from('tenant_members')
        .select(`
          tenant_id,
          role,
          tenants!inner(name, type)
        `)
        .eq('user_id', userId)
        .eq('active', true);

      if (error) throw error;

      const tenants = data.map(item => ({
        tenant_id: item.tenant_id,
        role: item.role,
        tenant_name: (item.tenants as any).name,
        tenant_type: (item.tenants as any).type,
      }));

      return { success: true, data: tenants };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async switchTenant(tenantId: string): Promise<Result<void>> {
    // In a real implementation, this might set a session variable or cookie
    // For now, just validate the user has access
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('tenant_members')
        .select('role')
        .eq('user_id', user.id)
        .eq('tenant_id', tenantId)
        .eq('active', true)
        .single();

      if (error || !data) throw new Error('No access to this tenant');

      // Store current tenant in localStorage
      localStorage.setItem('currentTenantId', tenantId);
      localStorage.setItem('currentTenantRole', data.role);

      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async resetPassword(email: string): Promise<Result<void>> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static async updatePassword(newPassword: string): Promise<Result<void>> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
      return { success: true, data: undefined };
    } catch (error) {
      return { success: false, error: error as Error };
    }
  }

  static getCurrentTenant() {
    const tenantId = localStorage.getItem('currentTenantId');
    const role = localStorage.getItem('currentTenantRole');
    return tenantId && role ? { tenantId, role } : null;
  }
}
