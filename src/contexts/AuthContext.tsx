import { createContext, useCallback, useContext, useState, useEffect, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isNetworkError, getFriendlyErrorMessage } from '@/lib/supabase';
import type { Profile, UserRole } from '@/lib/types';

interface AuthContextValue {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileError: string | null;
  isAuthed: boolean;
  role: UserRole | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, fullName: string, phone: string, role: UserRole) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const NETWORK_ERROR = 'عذراً، حدث خطأ في الاتصال بالخادم، يرجى المحاولة لاحقاً.';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfile = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        setProfileError('تعذر العثور على بيانات الحساب');
        return;
      }
      setProfile(data as Profile);
      setProfileError(null);
    } catch (err) {
      console.error('profile load failed', err);
      setProfileError(isNetworkError(err) ? NETWORK_ERROR : 'تعذر تحميل بيانات الحساب، حاول مرة أخرى');
    }
  }, []);

  useEffect(() => {
    if (!import.meta.env.VITE_SUPABASE_URL) {
      setLoading(false);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      if (data.session) {
        loadProfile(data.session.user.id).finally(() => setLoading(false));
      } else {
        setLoading(false);
      }
    }).catch(() => setLoading(false));

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      if (newSession) {
        (async () => { await loadProfile(newSession.user.id); })();
      } else {
        setProfile(null);
      }
    });

    return () => { authListener.subscription.unsubscribe(); };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: getFriendlyErrorMessage(error) };
      return { error: null };
    } catch (err) {
      return { error: isNetworkError(err) ? NETWORK_ERROR : getFriendlyErrorMessage(err) };
    }
  };

  const signUp = async (email: string, password: string, fullName: string, phone: string, role: UserRole) => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, phone, role } },
      });
      if (error) return { error: getFriendlyErrorMessage(error) };
      return { error: null };
    } catch (err) {
      return { error: isNetworkError(err) ? NETWORK_ERROR : getFriendlyErrorMessage(err) };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch { /* ignore */ }
    setProfile(null);
    setProfileError(null);
    setSession(null);
  };

  const userId = session?.user.id;
  const refreshProfile = useCallback(async () => {
    if (userId) await loadProfile(userId);
  }, [userId, loadProfile]);

  return (
    <AuthContext.Provider value={{
      session, profile, loading, profileError,
      isAuthed: !!session,
      role: profile?.role ?? null,
      signIn, signUp, signOut, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
