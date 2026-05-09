import { createClient } from "@/lib/supabase/server";

export type Role = "admin" | "member";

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
 * Returns null when the user isn't authenticated or hasn't joined an org yet.
 * Layouts handle the redirect — this helper just reports what's in the DB.
 */
export async function getCurrentMembership(): Promise<CurrentMembership | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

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
}
