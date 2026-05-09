import { createClient } from "@supabase/supabase-js";

/**
 * Supabase client with the service role key. Bypasses RLS — only use in
 * trusted server contexts (webhooks, background jobs, system migrations).
 *
 * Never import this from a Server Component or Server Action that runs in a
 * user's request context. The service role can read and write anything.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing Supabase server credentials (NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY).",
    );
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
