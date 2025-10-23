import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../../infra/supabase/client';
import { AuthService } from '../../domain/services/AuthService';
import type { User, Session } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signIn: (email: string, password?: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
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
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      // Handle redirects after auth
      if (event === 'SIGNED_IN' && session) {
        const urlParams = new URLSearchParams(window.location.search);
        const next = urlParams.get('next');
        if (next) {
          window.location.href = next;
        } else {
          window.location.href = '/app/dashboard';
        }
      }

      if (event === 'SIGNED_OUT') {
        // Clear tenant context
        localStorage.removeItem('currentTenantId');
        localStorage.removeItem('currentTenantRole');
        window.location.href = '/login';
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

  const value: AuthContextType = {
    user,
    session,
    loading,
    signIn,
    signOut,
    resetPassword,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
