import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "member";

/**
 * Per-request cached `auth.getUser()`. Calling this from middleware, layout,
 * and page in the same request hits Supabase Auth exactly once.
 */
export const getServerUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export interface CurrentMembership {
  user: {
    id: string;
    email: string;
    displayName: string | null;
  };
  org: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    thesis: string | null;
  };
  role: Role;
  memberId: string;
  displayName: string | null;
}

/**
 * Load the calling user, their primary org, and their role in that org.
 *
 * Wrapped in React `cache()` so that within a single server request, repeated
 * calls (from middleware, layout, and page) all share one result. This used to
 * trigger 3-4 round-trips to Supabase Auth per navigation; now it's exactly 1.
 *
 * Returns null when the user isn't authenticated or hasn't joined an org.
 */
export const getCurrentMembership = cache(async (): Promise<CurrentMembership | null> => {
  const user = await getServerUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("org_members")
    .select(
      `
      id,
      role,
      display_name,
      orgs!inner (
        id,
        name,
        slug,
        description,
        thesis
      )
    `,
    )
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  // Supabase types nested joins as an array even when it's a single row.
  // We use !inner above so it should always be defined — but normalize.
  const orgRaw = Array.isArray(data.orgs) ? data.orgs[0] : data.orgs;
  if (!orgRaw) return null;

  return {
    user: {
      id: user.id,
      email: user.email ?? "",
      displayName: (user.user_metadata?.display_name as string | undefined) ?? null,
    },
    org: {
      id: orgRaw.id,
      name: orgRaw.name,
      slug: orgRaw.slug,
      description: orgRaw.description,
      thesis: orgRaw.thesis,
    },
    role: data.role as Role,
    memberId: data.id,
    displayName: data.display_name,
  };
});

/**
 * Per-request cached list of org members. Used by /deals, /activity, and
 * deal-detail pages — caching it dedupes the RPC call across server components.
 */
export const getOrgMembers = cache(
  async (
    orgId: string,
  ): Promise<Array<{ user_id: string; email: string; display_name: string | null }>> => {
    const supabase = await createClient();
    const { data } = await supabase.rpc("list_org_members", { p_org_id: orgId });
    return (data ?? []) as Array<{
      user_id: string;
      email: string;
      display_name: string | null;
    }>;
  },
);
