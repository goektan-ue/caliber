import { Activity } from "lucide-react";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";

import { ActivityFeed, type ActivityEvent, type UserLookup } from "./activity-feed";

export const dynamic = "force-dynamic";

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ actor?: string }>;
}) {
  const params = await searchParams;
  const membership = await getCurrentMembership();
  if (!membership) return null;

  const supabase = await createClient();

  const { data: rawEvents } = await supabase.rpc("activity_feed", {
    p_org_id: membership.org.id,
    p_limit: 100,
    p_offset: 0,
    p_actor_id: params.actor ?? null,
  });
  const events = (rawEvents ?? []) as ActivityEvent[];

  // Resolve actor display names for everyone who appears in the feed.
  const { data: rawMembers } = await supabase.rpc("list_org_members", {
    p_org_id: membership.org.id,
  });
  const userLookup: UserLookup = {};
  for (const m of (rawMembers ?? []) as Array<{
    user_id: string;
    email: string;
    display_name: string | null;
  }>) {
    userLookup[m.user_id] = { displayName: m.display_name, email: m.email };
  }

  const members = (rawMembers ?? []) as Array<{
    user_id: string;
    email: string;
    display_name: string | null;
  }>;

  return (
    <div className="container mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-semibold tracking-tight">
            <Activity className="size-7" />
            Activity
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Stage transitions, comments, inbound emails, uploads — auto-refreshed every 30 seconds.
          </p>
        </div>
      </header>

      <ActivityFeed
        initialEvents={events}
        userLookup={userLookup}
        members={members}
        orgId={membership.org.id}
        selectedActor={params.actor ?? null}
      />
    </div>
  );
}
