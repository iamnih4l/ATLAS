'use client';

import { create } from 'zustand';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAtlasStore } from '@/lib/store';
import { getAuthRedirectUrl } from '@/lib/site-url';

const UNCONFIGURED_AUTH_MESSAGE =
  'Authentication is not configured for this environment. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY or use Explore as Guest.';

function formatAuthNetworkError(err: unknown, fallback: string): string {
  const errObj =
    typeof err === 'object' && err !== null
      ? (err as { message?: unknown; name?: unknown; status?: unknown })
      : null;
  const message =
    err instanceof Error
      ? err.message
      : errObj && 'message' in errObj
        ? String(errObj.message ?? '')
        : '';
  const name = errObj && 'name' in errObj ? String(errObj.name ?? '') : '';
  const status = errObj && 'status' in errObj ? Number(errObj.status) : undefined;
  const lower = message.toLowerCase();
  if (
    (name === 'AuthRetryableFetchError' && (status === 0 || Number.isNaN(status))) ||
    lower.includes('failed to fetch') ||
    lower.includes('load failed') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('err_name_not_resolved')
  ) {
    return 'Cannot reach the authentication server. Verify that your Supabase project is active and reachable from your network, or continue as Guest.';
  }
  return message || fallback;
}

function setGuestCookieSafe(enabled: boolean): void {
  if (typeof document === 'undefined') return;
  try {
    document.cookie = enabled
      ? 'atlas_guest_mode=true; path=/; max-age=2592000; SameSite=Lax'
      : 'atlas_guest_mode=; path=/; max-age=0; SameSite=Lax';
  } catch {
    // Ignore cookie write failures in restricted browser modes
  }
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  isGuest?: boolean;
}

export interface AuthResponse {
  success: boolean;
  error?: string;
  needsEmailVerification?: boolean;
  message?: string;
}

interface AuthState {
  user: AuthUser | null;
  session: any | null;
  isLoading: boolean;
  isInitialized: boolean;
  authError: string | null;

  signIn: (email: string, pass: string) => Promise<AuthResponse>;
  signUp: (email: string, pass: string, name: string) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
  continueAsGuest: () => AuthResponse;
  resendVerification: (email: string) => Promise<AuthResponse>;
  resetPassword: (email: string) => Promise<AuthResponse>;
  initAuth: () => Promise<void>;
  updateUser: (updates: Partial<AuthUser>) => void;
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  isLoading: false,
  isInitialized: false,
  authError: null,
  updateUser: (updates) =>
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    })),

  signIn: async (email: string, pass: string): Promise<AuthResponse> => {
    set({ isLoading: true, authError: null });

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !pass) {
      set({ isLoading: false, authError: 'Please enter both email and password.' });
      return { success: false, error: 'Please enter both email and password.' };
    }

    if (!isSupabaseConfigured()) {
      set({ isLoading: false, authError: UNCONFIGURED_AUTH_MESSAGE });
      return { success: false, error: UNCONFIGURED_AUTH_MESSAGE };
    }

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: pass,
      });

      if (error) {
        let userMessage = formatAuthNetworkError(error, error.message);

        if (
          error.message.toLowerCase().includes('email not confirmed') ||
          error.message.toLowerCase().includes('not confirmed')
        ) {
          userMessage =
            'Your email address has not been confirmed yet. Please check your inbox or spam folder for the verification link.';
          set({ isLoading: false, authError: userMessage });
          return { success: false, error: userMessage, needsEmailVerification: true };
        }

        if (error.message.toLowerCase().includes('invalid login credentials')) {
          userMessage = 'Incorrect email or password. Please try again.';
        }

        set({ isLoading: false, authError: userMessage });
        return { success: false, error: userMessage };
      }

      if (data?.session && data?.user) {
        // Clear any leftover guest cookie since user is now signed in
        setGuestCookieSafe(false);

        const fullName =
          data.user.user_metadata?.full_name ||
          data.user.user_metadata?.name ||
          cleanEmail.split('@')[0];

        set({
          user: {
            id: data.user.id,
            email: data.user.email || cleanEmail,
            fullName,
            avatarUrl: data.user.user_metadata?.avatar_url || null,
            isGuest: false,
          },
          session: data.session,
          isLoading: false,
          authError: null,
        });

        return { success: true };
      }

      set({ isLoading: false, authError: 'Could not establish session.' });
      return { success: false, error: 'Could not establish session. Please try again.' };
    } catch (err: unknown) {
      const msg = formatAuthNetworkError(
        err,
        'Authentication failed. Please check your connection.'
      );
      set({ isLoading: false, authError: msg });
      return { success: false, error: msg };
    }
  },

  signUp: async (email: string, pass: string, name: string): Promise<AuthResponse> => {
    set({ isLoading: true, authError: null });

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanEmail || !pass || !cleanName) {
      set({ isLoading: false, authError: 'All fields are required.' });
      return { success: false, error: 'All fields are required.' };
    }

    if (pass.length < 6) {
      set({ isLoading: false, authError: 'Password must be at least 6 characters.' });
      return { success: false, error: 'Password must be at least 6 characters.' };
    }

    if (!isSupabaseConfigured()) {
      set({ isLoading: false, authError: UNCONFIGURED_AUTH_MESSAGE });
      return { success: false, error: UNCONFIGURED_AUTH_MESSAGE };
    }

    try {
      const supabase = createClient();
      const redirectUrl = getAuthRedirectUrl('/auth/callback');

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password: pass,
        options: {
          data: {
            full_name: cleanName,
          },
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        let msg = formatAuthNetworkError(error, error.message);
        if (error.message.toLowerCase().includes('user already registered')) {
          msg = 'An account with this email already exists. Please sign in instead.';
        }
        set({ isLoading: false, authError: msg });
        return { success: false, error: msg };
      }

      // Check if email confirmation is required (data.user exists, but data.session is null)
      if (data?.user && !data?.session) {
        set({ isLoading: false, authError: null });
        return {
          success: true,
          needsEmailVerification: true,
          message:
            'Account created! We have sent a verification link to your email. Please verify your address to sign in.',
        };
      }

      if (data?.session && data?.user) {
        setGuestCookieSafe(false);

        set({
          user: {
            id: data.user.id,
            email: data.user.email || cleanEmail,
            fullName: cleanName,
            isGuest: false,
          },
          session: data.session,
          isLoading: false,
          authError: null,
        });

        return { success: true };
      }

      set({ isLoading: false });
      return { success: true };
    } catch (err: unknown) {
      const msg = formatAuthNetworkError(
        err,
        'Registration failed. Please check your connection.'
      );
      set({ isLoading: false, authError: msg });
      return { success: false, error: msg };
    }
  },

  continueAsGuest: (): AuthResponse => {
    setGuestCookieSafe(true);

    set({
      user: {
        id: 'guest-explorer',
        email: 'guest@atlas.journal',
        fullName: 'Guest Explorer',
        isGuest: true,
      },
      session: null,
      isLoading: false,
      authError: null,
    });

    return { success: true };
  },

  resendVerification: async (email: string): Promise<AuthResponse> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'Email address is required.' };
    }
    if (!isSupabaseConfigured()) {
      return { success: false, error: UNCONFIGURED_AUTH_MESSAGE };
    }

    try {
      const supabase = createClient();
      const redirectUrl = getAuthRedirectUrl('/auth/callback');
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) {
        return {
          success: false,
          error: formatAuthNetworkError(error, error.message),
        };
      }

      return {
        success: true,
        message: 'A fresh confirmation email has been dispatched. Please check your inbox.',
      };
    } catch (err: unknown) {
      return {
        success: false,
        error: formatAuthNetworkError(err, 'Failed to resend confirmation.'),
      };
    }
  },

  resetPassword: async (email: string): Promise<AuthResponse> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return { success: false, error: 'Please enter your email address.' };
    }
    if (!isSupabaseConfigured()) {
      return { success: false, error: UNCONFIGURED_AUTH_MESSAGE };
    }

    try {
      const supabase = createClient();
      const redirectUrl = getAuthRedirectUrl('/login?reset=true');

      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: redirectUrl,
      });

      if (error) {
        return {
          success: false,
          error: formatAuthNetworkError(error, error.message),
        };
      }

      return {
        success: true,
        message: 'Password reset link sent! Please check your email inbox.',
      };
    } catch (err: unknown) {
      return {
        success: false,
        error: formatAuthNetworkError(err, 'Failed to send password reset.'),
      };
    }
  },

  signOut: async () => {
    try {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('Sign out warning:', err);
    } finally {
      setGuestCookieSafe(false);
      try {
        useAtlasStore.getState().resetStore();
      } catch (e) {
        console.warn('Store reset error:', e);
      }
      set({ user: null, session: null, isLoading: false, authError: null });
    }
  },

  initAuth: async () => {
    if (get().isInitialized) return;

    try {
      // 1. Check guest cookie safely
      let isGuestCookie = false;
      try {
        isGuestCookie =
          typeof document !== 'undefined' &&
          document.cookie.includes('atlas_guest_mode=true');
      } catch {
        isGuestCookie = false;
      }

      if (!isSupabaseConfigured()) {
        if (isGuestCookie) {
          set({
            user: {
              id: 'guest-explorer',
              email: 'guest@atlas.journal',
              fullName: 'Guest Explorer',
              isGuest: true,
            },
            session: null,
            isInitialized: true,
            isLoading: false,
          });
        } else {
          set({
            user: null,
            session: null,
            isInitialized: true,
            isLoading: false,
          });
        }
        return;
      }

      const supabase = createClient();
      const { data } = await supabase.auth.getSession();

      if (data?.session?.user) {
        const u = data.session.user;
        const fullName =
          u.user_metadata?.full_name ||
          u.user_metadata?.name ||
          u.email?.split('@')[0] ||
          'Explorer';

        set({
          user: {
            id: u.id,
            email: u.email || '',
            fullName,
            avatarUrl: u.user_metadata?.avatar_url || null,
            isGuest: false,
          },
          session: data.session,
          isInitialized: true,
          isLoading: false,
        });
      } else if (isGuestCookie) {
        set({
          user: {
            id: 'guest-explorer',
            email: 'guest@atlas.journal',
            fullName: 'Guest Explorer',
            isGuest: true,
          },
          session: null,
          isInitialized: true,
          isLoading: false,
        });
      } else {
        set({
          user: null,
          session: null,
          isInitialized: true,
          isLoading: false,
        });
      }

      // 2. Set up listener for auth state changes
      supabase.auth.onAuthStateChange((event: any, session: any) => {
        if (session?.user) {
          const u = session.user;
          const fullName =
            u.user_metadata?.full_name ||
            u.user_metadata?.name ||
            u.email?.split('@')[0] ||
            'Explorer';

          set({
            user: {
              id: u.id,
              email: u.email || '',
              fullName,
              avatarUrl: u.user_metadata?.avatar_url || null,
              isGuest: false,
            },
            session,
            isInitialized: true,
            isLoading: false,
          });
        } else if (
          typeof document !== 'undefined' &&
          document.cookie.includes('atlas_guest_mode=true')
        ) {
          set({
            user: {
              id: 'guest-explorer',
              email: 'guest@atlas.journal',
              fullName: 'Guest Explorer',
              isGuest: true,
            },
            session: null,
            isInitialized: true,
            isLoading: false,
          });
        } else {
          set({
            user: null,
            session: null,
            isInitialized: true,
            isLoading: false,
          });
        }
      });
    } catch (err) {
      console.warn('initAuth caught error:', err);
      set({ isInitialized: true, isLoading: false });
    }
  },
}));
