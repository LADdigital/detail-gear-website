import { supabase } from '../lib/supabase';

const ADMIN_SESSION_KEY = 'admin_session';

export interface AdminSession {
  userId: string;
  email: string;
  role: 'admin';
  sessionToken: string;
  expiresAt: number;
}

export async function adminSignIn(email: string, password: string): Promise<AdminSession> {
  if (!email || !password) {
    throw new Error('Email and password are required');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    throw new Error(error.message || 'Admin login failed');
  }

  if (!data.user || !data.session) {
    throw new Error('Login failed - invalid credentials');
  }

  const { data: userProfile, error: profileError } = await supabase
    .from('users')
    .select('role')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileError) {
    await supabase.auth.signOut();
    throw new Error(`Failed to verify admin status: ${profileError.message}`);
  }

  if (!userProfile) {
    await supabase.auth.signOut();
    throw new Error('User profile not found');
  }

  if (userProfile.role !== 'admin') {
    await supabase.auth.signOut();
    throw new Error('Admin access denied');
  }

  const adminSession: AdminSession = {
    userId: data.user.id,
    email: data.user.email || email,
    role: 'admin',
    sessionToken: data.session.access_token,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  };

  setAdminSession(adminSession);
  return adminSession;
}

export async function adminSignOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  clearAdminSession();
}

export function setAdminSession(session: AdminSession): void {
  sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
}

export function getAdminSession(): AdminSession | null {
  const stored = sessionStorage.getItem(ADMIN_SESSION_KEY);
  if (!stored) return null;

  try {
    const session = JSON.parse(stored) as AdminSession;
    if (session.expiresAt < Date.now()) {
      clearAdminSession();
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

export function isAdminSessionValid(): boolean {
  const session = getAdminSession();
  return !!session;
}
