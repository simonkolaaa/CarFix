import { useCallback, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function getUserDisplayName(user: User | null): string {
  if (!user) return '';
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const candidates = [
    meta.display_name,
    meta.full_name,
    meta.name,
    meta.user_name,
    user.email,
  ];
  for (const val of candidates) {
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return 'Utente CarFix';
}

export function getUserHandle(user: User | null): string {
  const name = getUserDisplayName(user);
  if (!name) return '@driver';
  const clean = name
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 22);
  return `@${clean || 'driver'}`;
}

export function useAuthStore() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session ?? null);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setLoading(false);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const user = session?.user ?? null;

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase non configurato: app in modalità Local-First.' };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { error: error ? error.message : null };
  }, []);

  const signUpWithEmail = useCallback(
    async (email: string, password: string, displayName?: string) => {
      if (!supabase) {
        return { error: 'Supabase non configurato: app in modalità Local-First.', needsConfirmation: false };
      }
      const redirectTo = window.location.origin + window.location.pathname;
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: redirectTo,
          data: displayName?.trim() ? { display_name: displayName.trim() } : undefined,
        },
      });
      return {
        error: error ? error.message : null,
        needsConfirmation: Boolean(!error && data.user && !data.session),
      };
    },
    [],
  );

  const signInWithOAuth = useCallback(async (provider: 'google' | 'github') => {
    if (!supabase) {
      return { error: 'Supabase non configurato: app in modalità Local-First.' };
    }
    const redirectTo = window.location.origin + window.location.pathname;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    return { error: error ? error.message : null };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
  }, []);

  const deleteMyAccount = useCallback(async () => {
    if (!supabase) {
      return { error: 'Supabase non configurato.' };
    }
    const { error } = await supabase.rpc('delete_my_account');
    if (error) {
      return { error: error.message };
    }
    await supabase.auth.signOut();
    setSession(null);
    return { error: null };
  }, []);

  return {
    session,
    user,
    displayName: getUserDisplayName(user),
    userHandle: getUserHandle(user),
    loading,
    isSupabaseConfigured,
    signInWithEmail,
    signUpWithEmail,
    signInWithOAuth,
    signOut,
    deleteMyAccount,
  };
}
