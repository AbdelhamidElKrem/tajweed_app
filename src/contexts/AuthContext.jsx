import { createContext, useContext, useEffect, useState } from 'react';
import { getSiteRedirectUrl, isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadProfile(userId) {
    if (!supabase || !userId) {
      setProfile(null);
      return;
    }

    let { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, halqa_id, is_suspended, created_at')
      .eq('id', userId)
      .single();

    // احتياطي آمن إذا لم يُنفَّذ ترحيل عمود is_suspended بعد في Supabase
    if (
      error &&
      (error.code === '42703' || error.message?.includes('is_suspended'))
    ) {
      const fallback = await supabase
        .from('profiles')
        .select('id, full_name, role, halqa_id, created_at')
        .eq('id', userId)
        .single();
      data = fallback.data ? { ...fallback.data, is_suspended: false } : null;
      error = fallback.error;
    }

    if (!error && data) {
      setProfile(data);
    } else {
      setProfile(null);
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data: { session: activeSession } }) => {
      if (!mounted) return;
      setSession(activeSession);
      if (activeSession?.user) {
        await loadProfile(activeSession.user.id);
      }
      if (mounted) setLoading(false);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange(async (_event, newSession) => {
      setSession(newSession);
      if (newSession?.user) {
        await loadProfile(newSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signIn(email, password) {
    if (!supabase) throw new Error('Supabase غير مهيأ بعد');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async function signUp({ email, password, fullName }) {
    if (!supabase) throw new Error('Supabase غير مهيأ بعد');
    const siteUrl = getSiteRedirectUrl();
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: siteUrl
      }
    });
    if (error) throw error;
  }

  async function resetPassword(email) {
    if (!supabase) throw new Error('Supabase غير مهيأ بعد');
    const siteUrl = getSiteRedirectUrl();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: siteUrl
    });
    if (error) throw error;
  }

  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    role: profile?.role ?? 'student',
    isStaff: profile?.role === 'teacher' || profile?.role === 'admin',
    isSuspended: profile?.role === 'student' && Boolean(profile?.is_suspended),
    refreshProfile: () =>
      session?.user ? loadProfile(session.user.id) : Promise.resolve(),
    loading,
    isSupabaseConfigured,
    signIn,
    signUp,
    resetPassword,
    signOut
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
