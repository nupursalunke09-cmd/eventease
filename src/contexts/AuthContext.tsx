import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { api } from '../services/api';
import type { Profile } from '../types';

interface AuthContextValue {
  user: Profile | null;
  loading: boolean;
  isLiveSupabase: boolean;
  refreshProfile: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<Profile>;
  signUp: (params: { fullName: string; email: string; password: string; phone: string; city?: string }) => Promise<Profile>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Profile>) => Promise<Profile>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await api.getCurrentProfile();
      setUser(profile);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(() => {
        refreshProfile();
      });
      return () => {
        listener.subscription.unsubscribe();
      };
    }
  }, [refreshProfile]);

  const signIn = async (email: string, password: string) => {
    const profile = await api.signIn(email, password);
    setUser(profile);
    return profile;
  };

  const signUp = async (params: { fullName: string; email: string; password: string; phone: string; city?: string }) => {
    const profile = await api.signUp(params);
    setUser(profile);
    return profile;
  };

  const signOut = async () => {
    await api.signOut();
    setUser(null);
  };

  const updateProfile = async (patch: Partial<Profile>) => {
    if (!user) throw new Error('Not signed in');
    const updated = await api.updateProfile(user.id, patch);
    setUser(updated);
    return updated;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isLiveSupabase: isSupabaseConfigured,
        refreshProfile,
        signIn,
        signUp,
        signOut,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
