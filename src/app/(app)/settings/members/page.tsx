import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { MembersView } from "./members-view";

interface RawMember {
  id: string;
  user_id: string;
  email: string;
  display_name: string | null;
  role: string;
  created_at: string;
}

interface RawInvite {
  id: string;
  email: string;
  role: string;
  created_at: string;
  expires_at: string;
  accepted_at: string | null;
}

export default async function MembersPage() {
  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();

  const [{ data: rawMembers }, { data: rawInvites }] = await Promise.all([
    supabase.rpc("list_org_members", { p_org_id: membership.org.id }),
    supabase
      .from("pending_invites")
      .select("id, email, role, created_at, expires_at, accepted_at")
      .eq("org_id", membership.org.id)
      .is("accepted_at", null)
      .order("created_at", { ascending: false }),
  ]);

  const members = ((rawMembers as RawMember[] | null) ?? []).map((m) => ({
    id: m.id,
    userId: m.user_id,
    email: m.email,
    displayName: m.display_name,
    role: m.role as "admin" | "member",
    createdAt: m.created_at,
  }));

  const invites = ((rawInvites as RawInvite[] | null) ?? []).map((i) => ({
    id: i.id,
    email: i.email,
    role: i.role as "admin" | "member",
    createdAt: i.created_at,
    expiresAt: i.expires_at,
  }));

  return (
    <MembersView
      orgId={membership.org.id}
      currentUserId={membership.user.id}
      isAdmin={membership.role === "admin"}
      members={members}
      invites={invites}
    />
  );
}
