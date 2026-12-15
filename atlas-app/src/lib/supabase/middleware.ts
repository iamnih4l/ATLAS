import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseConfig } from './config';

const AUTH_CHECK_TIMEOUT_MS = 5000;

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const { url: supabaseUrl, key: supabaseKey, isConfigured } = getSupabaseConfig();

  // In demo mode: Allow direct access to the app without blocking on auth
  if (!isConfigured) {
    if (request.nextUrl.pathname === '/') {
      const url = request.nextUrl.clone();
      url.pathname = '/globe';
      return NextResponse.redirect(url);
    }
    return supabaseResponse;
  }

  try {
    const supabase = createServerClient(
      supabaseUrl,
      supabaseKey,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value }) =>
              request.cookies.set(name, value)
            );
            supabaseResponse = NextResponse.next({
              request,
            });
            cookiesToSet.forEach(({ name, value, options }) =>
              supabaseResponse.cookies.set(name, value, options)
            );
          },
        },
      }
    );

    const redirectWithCookies = (pathname: string) => {
      const url = request.nextUrl.clone();
      url.pathname = pathname;
      const redirectResponse = NextResponse.redirect(url);
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie);
      });
      redirectResponse.headers.set('Cache-Control', 'private, no-store');
      return redirectResponse;
    };

    let user = null;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    try {
      const timeoutPromise = new Promise<null>((_, reject) => {
        timeoutId = setTimeout(() => reject(new Error('Supabase auth check timed out')), AUTH_CHECK_TIMEOUT_MS);
      });
      const result = await Promise.race([supabase.auth.getUser(), timeoutPromise]);
      user = result?.data?.user ?? null;
    } catch (err) {
      console.warn('Middleware auth check failed:', err);
      user = null;
    } finally {
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    }

    const isAuthRoute =
      request.nextUrl.pathname.startsWith('/login') ||
      request.nextUrl.pathname.startsWith('/register');
    const isVerificationRoute =
      request.nextUrl.pathname.startsWith('/auth') ||
      request.nextUrl.pathname.startsWith('/loading');
    const isApiRoute = request.nextUrl.pathname.startsWith('/api');
    const isPublicRoute = request.nextUrl.pathname === '/';

    const isGuest = request.cookies.get('atlas_guest_mode');

    if (!user && !isGuest && !isAuthRoute && !isVerificationRoute && !isApiRoute && !isPublicRoute) {
      return redirectWithCookies('/login');
    }

    if (user && isAuthRoute) {
      return redirectWithCookies('/globe');
    }

    if (user && isPublicRoute) {
      return redirectWithCookies('/globe');
    }
  } catch (err) {
    console.warn('Supabase middleware session check error:', err);
  }

  return supabaseResponse;
}
