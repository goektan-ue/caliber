"use server";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";

import type { ActivityEvent } from "./activity-feed";

export async function fetchActivity(actorId: string | null): Promise<ActivityEvent[]> {
  const membership = await getCurrentMembership();
  if (!membership) return [];

  const supabase = await createClient();
  const { data } = await supabase.rpc("activity_feed", {
    p_org_id: membership.org.id,
    p_limit: 100,
    p_offset: 0,
    p_actor_id: actorId,
  });
  return (data ?? []) as ActivityEvent[];
}
