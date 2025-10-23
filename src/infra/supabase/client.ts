import { createClient } from '@supabase/supabase-js';

// Environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL!;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

// Browser client (anon key) - for client-side operations
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

// Type definitions for database
export type Database = {
  // Add generated types here when available
  // This would be generated from: supabase gen types typescript --local > types/supabase.ts
};

// Helper function to get user context
export async function getUserContext() {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error('User not authenticated');
  }

  // Get user's tenant membership
  const { data: membership, error: membershipError } = await supabase
    .from('tenant_members')
    .select('tenant_id, role')
    .eq('user_id', user.id)
    .eq('active', true)
    .single();

  if (membershipError || !membership) {
    throw new Error('User has no active tenant membership');
  }

  return {
    userId: user.id,
    tenantId: membership.tenant_id,
    role: membership.role,
  };
}
