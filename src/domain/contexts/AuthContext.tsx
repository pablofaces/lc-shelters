import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AuthService } from '../../domain/services/AuthService';
import type { User, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password?: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const redirectedRef = useRef(false);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Debug auth events
      try { console.debug('[Auth] event:', event, 'path:', window.location.pathname); } catch {}
      // Only synchronous state updates here to avoid deadlock
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      // Defer any navigation/async operations with setTimeout to prevent deadlock
      if (event === 'SIGNED_IN' && session) {
        setTimeout(() => {
          if (redirectedRef.current) return;
          
          // Don't redirect if user is on a public page (survey, architect portal, etc.)
          const publicPaths = ['/survey/', '/architect/', '/faqs', '/downloads', '/privacy', '/reset-password', '/recover-password'];
          const isPublicPath = publicPaths.some(path => window.location.pathname.startsWith(path));
          
          if (isPublicPath) return;
          
          // Don't redirect if user is already on an app route (preserve current page on refresh)
          if (window.location.pathname.startsWith('/app/')) return;
          
          const urlParams = new URLSearchParams(window.location.search);
          const next = urlParams.get('next');
          const target = next || '/app/dashboard';
          if (window.location.pathname !== target) {
            redirectedRef.current = true;
            window.location.href = target;
          }
        }, 0);
      }

      if (event === 'SIGNED_OUT') {
        setTimeout(() => {
          // Clear tenant context
          localStorage.removeItem('currentTenantId');
          localStorage.removeItem('currentTenantRole');
          
          // Don't redirect to login if user is on reset-password or recover-password page
          // (they might be trying to reset their password)
          if (window.location.pathname === '/reset-password' || window.location.pathname === '/recover-password') return;
          
          window.location.href = '/login';
        }, 0);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password?: string) => {
    if (password) {
      const result = await AuthService.signInWithPassword(email, password);
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : 'Sign in failed');
      }
    } else {
      const result = await AuthService.signInWithMagicLink(email);
      if (!result.success) {
        throw new Error(result.success === false ? result.error.message : 'Magic link failed');
      }
    }
  };

  const signOut = async () => {
    const result = await AuthService.signOut();
    if (!result.success) {
      throw new Error(result.success === false ? result.error.message : 'Sign out failed');
    }
  };

  const resetPassword = async (email: string) => {
    const result = await AuthService.resetPassword(email);
    if (!result.success) {
      throw new Error(result.success === false ? result.error.message : 'Password reset failed');
    }
  };

  const updatePassword = async (newPassword: string) => {
    const result = await AuthService.updatePassword(newPassword);
    if (!result.success) {
      throw new Error(result.success === false ? result.error.message : 'Password update failed');
    }
  };

  const value: AuthContextType = {
    user,
    session,
    loading,
    signIn,
    signOut,
    resetPassword,
    updatePassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
