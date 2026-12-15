import { createServerClient, parseCookieHeader, type CookieOptions } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AstroCookies } from 'astro';

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

/**
 * Indica si las variables de entorno de Supabase están configuradas.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('tu-proyecto.supabase.co')
  );
}

/**
 * Cliente público de solo lectura para build-time (SSG) sin cookies.
 * Devuelve null si Supabase no está configurado, activando el fallback local.
 */
export function createPublicSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

/**
 * Cliente SSR con manejo seguro de cookies HttpOnly para /admin y /api/*.
 */
export function createSupabaseServerClient(
  request: Request,
  cookies: AstroCookies
): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;

  const isProd = import.meta.env.PROD;

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(request.headers.get('Cookie') ?? '').map((c) => ({
          name: c.name,
          value: c.value ?? '',
        }));
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, {
            ...options,
            httpOnly: true,
            secure: isProd,
            sameSite: 'lax',
            path: '/',
          });
        });
      },
    },
  });
}
