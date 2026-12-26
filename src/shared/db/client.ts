import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Static environment variable access (required for Next.js / Vercel bundler inlining).
 * Never read env vars dynamically via process.env[name].
 */
const NEXT_URL =
  typeof process !== 'undefined' && process.env ? process.env.NEXT_PUBLIC_SUPABASE_URL : undefined;
const NEXT_ANON_KEY =
  typeof process !== 'undefined' && process.env
    ? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    : undefined;

const VITE_URL =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_URL
    : undefined;
const VITE_ANON_KEY =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_ANON_KEY
    : undefined;

const SUPABASE_URL = NEXT_URL || VITE_URL || '';
const SUPABASE_ANON_KEY = NEXT_ANON_KEY || VITE_ANON_KEY || '';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    SUPABASE_URL &&
      SUPABASE_ANON_KEY &&
      SUPABASE_URL.startsWith('http') &&
      !SUPABASE_URL.includes('your-project-ref')
  );
}

let browserClient: SupabaseClient | null = null;

/**
 * Singleton browser client for client components & real-time subscriptions.
 */
export function createBrowserSupabaseClient(): SupabaseClient {
  if (browserClient) return browserClient;

  const url = NEXT_URL || VITE_URL || '';
  const anonKey = NEXT_ANON_KEY || VITE_ANON_KEY || '';

  if (!url || !anonKey) {
    throw new Error(
      'Missing Supabase environment variables. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.'
    );
  }

  browserClient = createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return browserClient;
}

/**
 * Server-only privileged client for route handlers / server actions.
 * Never call from browser client components.
 */
export function createServiceSupabaseClient(): SupabaseClient {
  const url =
    typeof process !== 'undefined' && process.env
      ? process.env.NEXT_PUBLIC_SUPABASE_URL
      : undefined;
  const serviceRoleKey =
    typeof process !== 'undefined' && process.env
      ? process.env.SUPABASE_SERVICE_ROLE_KEY
      : undefined;

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Missing Supabase server environment variables. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.'
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
