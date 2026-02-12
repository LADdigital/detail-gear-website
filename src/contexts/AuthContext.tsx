import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, UserProfile } from '../lib/supabase';
import type { AccountDiscount } from '../services/discountService';

interface BusinessAccountStatus {
  hasApprovedAccount: boolean;
  hasPendingApplication: boolean;
  discounts?: {
    chemicals: number;
    tools: number;
    polishers: number;
  };
}

interface SignUpMetadata {
  firstName?: string;
  lastName?: string;
  phone?: string;
}

interface AuthContextType {
  user: UserProfile | null;
  session: Session | null;
  loading: boolean;
  isAdmin: boolean;
  isBusiness: boolean;
  businessStatus: BusinessAccountStatus;
  accountDiscounts: AccountDiscount[];
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  signUp: (email: string, password: string, metadata?: SignUpMetadata) => Promise<void>;
  refreshBusinessStatus: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEFAULT_BUSINESS_STATUS: BusinessAccountStatus = {
  hasApprovedAccount: false,
  hasPendingApplication: false,
};

async function loadProfile(userId: string): Promise<UserProfile | null> {
  const [usersResult, profileResult] = await Promise.all([
    supabase.from('users').select('*').eq('id', userId).maybeSingle(),
    supabase.from('user_profiles').select('first_name, last_name').eq('id', userId).maybeSingle(),
  ]);

  if (!usersResult.data) return null;

  return {
    ...usersResult.data,
    first_name: profileResult.data?.first_name,
    last_name: profileResult.data?.last_name,
  } as UserProfile;
}

async function loadBusinessStatus(userId: string, email: string): Promise<BusinessAccountStatus> {
  try {
    const { data: businessAccount } = await supabase
      .from('business_accounts')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    const { data: pendingApp } = await supabase
      .from('business_applications')
      .select('status')
      .eq('email', email)
      .eq('status', 'pending')
      .maybeSingle();

    return {
      hasApprovedAccount: !!businessAccount,
      hasPendingApplication: !!pendingApp,
      discounts: businessAccount
        ? {
            chemicals: businessAccount.discount_chemicals,
            tools: businessAccount.discount_tools,
            polishers: businessAccount.discount_polishers,
          }
        : undefined,
    };
  } catch {
    return DEFAULT_BUSINESS_STATUS;
  }
}

async function loadAccountDiscounts(userId: string): Promise<AccountDiscount[]> {
  try {
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from('account_discounts')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`expires_at.is.null,expires_at.gte.${now}`)
      .order('created_at', { ascending: false });

    if (error) return [];
    return (data || []) as AccountDiscount[];
  } catch {
    return [];
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [businessStatus, setBusinessStatus] = useState<BusinessAccountStatus>(DEFAULT_BUSINESS_STATUS);
  const [accountDiscounts, setAccountDiscounts] = useState<AccountDiscount[]>([]);
  const hydratedUserIdRef = useRef<string | null>(null);

  const hydrateUser = useCallback(async (currentSession: Session | null) => {
    if (!currentSession?.user) {
      hydratedUserIdRef.current = null;
      setUser(null);
      setSession(null);
      setBusinessStatus(DEFAULT_BUSINESS_STATUS);
      setAccountDiscounts([]);
      return;
    }

    if (hydratedUserIdRef.current === currentSession.user.id) {
      setSession(currentSession);
      return;
    }

    hydratedUserIdRef.current = currentSession.user.id;
    setSession(currentSession);
    const profile = await loadProfile(currentSession.user.id);

    if (profile) {
      setUser(profile);
      const [bStatus, discounts] = await Promise.all([
        loadBusinessStatus(currentSession.user.id, profile.email),
        loadAccountDiscounts(currentSession.user.id),
      ]);
      setBusinessStatus(bStatus);
      setAccountDiscounts(discounts);
    } else {
      setUser(null);
      setBusinessStatus(DEFAULT_BUSINESS_STATUS);
      setAccountDiscounts([]);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    hydratedUserIdRef.current = null;
    const { data: { session: s } } = await supabase.auth.getSession();
    await hydrateUser(s);
  }, [hydrateUser]);

  const refreshBusinessStatus = useCallback(async () => {
    if (user?.id && user?.email) {
      const bStatus = await loadBusinessStatus(user.id, user.email);
      setBusinessStatus(bStatus);
    }
  }, [user]);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      (async () => {
        await hydrateUser(newSession);
        setLoading(false);
      })();
    });

    return () => {
      subscription?.unsubscribe();
    };
  }, [hydrateUser]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    hydratedUserIdRef.current = null;
    setUser(null);
    setSession(null);
    setBusinessStatus(DEFAULT_BUSINESS_STATUS);
    setAccountDiscounts([]);
  };

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  };

  const signUp = async (email: string, password: string, metadata?: SignUpMetadata) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata ? {
          first_name: metadata.firstName || '',
          last_name: metadata.lastName || '',
          phone: metadata.phone || '',
        } : undefined,
        emailRedirectTo: `${window.location.origin}/confirm-email`,
      },
    });
    if (error) throw error;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAdmin: user?.role === 'admin',
        isBusiness: user?.role === 'business',
        businessStatus,
        accountDiscounts,
        signIn,
        signOut,
        resetPassword,
        signUp,
        refreshBusinessStatus,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
