import { createClient, SupabaseClient } from "@supabase/supabase-js";

/**
 * lib/db/supabase.ts
 *
 * Returns NEW Supabase client instances each time they are called (lazy, not singletons).
 * This avoids "accessing cookies/headers outside of request scope" errors in Next.js 14.
 *
 * - supabase()      → anon key (safe for browser / Server Components reading public data)
 * - supabaseAdmin() → service role key (server-only: API routes, webhooks, server actions)
 *
 * NEVER import supabaseAdmin() in client components.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/** Anon client — safe for read-only public queries */
export function supabase(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

/** Service-role client — full access, server-only */
export function supabaseAdmin(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("supabaseAdmin() must only be called on the server.");
  }
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
