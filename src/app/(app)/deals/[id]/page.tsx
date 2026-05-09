import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { type Stage } from "@/lib/constants/stages";

import { DealHeader } from "./deal-header";
import { DealSidebar } from "./deal-sidebar";
import { CommentsSection } from "./comments-section";

interface DealRow {
  id: string;
  org_id: string;
  name: string;
  description: string | null;
  website: string | null;
  country: string | null;
  stage: Stage;
  status: string;
  owner_id: string | null;
  created_at: string;
  last_activity_at: string;
}

interface CommentRow {
  id: string;
  author_type: "user" | "ai";
  author_id: string | null;
  body_md: string;
  created_at: string;
}

interface FileRow {
  id: string;
  filename: string;
  storage_path: string;
  size_bytes: number | null;
  mime_type: string | null;
  uploaded_by: string | null;
  created_at: string;
}

interface TagRow {
  id: string;
  name: string;
}

export default async function DealDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const membership = await getCurrentMembership();
  if (!membership) notFound();

  const supabase = await createClient();

  const { data: deal } = await supabase
    .from("deals")
    .select(
      "id, org_id, name, description, website, country, stage, status, owner_id, created_at, last_activity_at",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle<DealRow>();

  if (!deal || deal.org_id !== membership.org.id) {
    notFound();
  }

  const [{ data: rawComments }, { data: rawFiles }, { data: rawTagLinks }, { data: rawMembers }] =
    await Promise.all([
      supabase
        .from("comments")
        .select("id, author_type, author_id, body_md, created_at")
        .eq("deal_id", id)
        .is("deleted_at", null)
        .order("created_at", { ascending: true }),
      supabase
        .from("files")
        .select("id, filename, storage_path, size_bytes, mime_type, uploaded_by, created_at")
        .eq("deal_id", id)
        .order("created_at", { ascending: false }),
      supabase.from("deal_tags").select("tag_id, tags!inner(id, name)").eq("deal_id", id),
      supabase.rpc("list_org_members", { p_org_id: membership.org.id }),
    ]);

  const comments = (rawComments ?? []) as CommentRow[];
  const files = (rawFiles ?? []) as FileRow[];
  const tags = ((rawTagLinks ?? []) as Array<{ tag_id: string; tags: TagRow | TagRow[] }>).map(
    (row) => (Array.isArray(row.tags) ? row.tags[0] : row.tags),
  );

  const memberRows = (rawMembers ?? []) as Array<{
    user_id: string;
    email: string;
    display_name: string | null;
  }>;

  const userLookup: Record<string, { displayName: string | null; email: string }> = {};
  for (const m of memberRows) {
    userLookup[m.user_id] = { displayName: m.display_name, email: m.email };
  }

  const orgUsers = memberRows.map((m) => ({
    userId: m.user_id,
    email: m.email,
    displayName: m.display_name,
  }));

  return (
    <div className="container mx-auto max-w-6xl px-8 py-10">
      <Link
        href="/deals"
        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-3.5" />
        Back to deals
      </Link>

      <DealHeader
        dealId={deal.id}
        name={deal.name}
        description={deal.description}
        stage={deal.stage}
        ownerId={deal.owner_id}
        orgUsers={orgUsers}
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[280px_1fr]">
        <DealSidebar
          deal={{
            id: deal.id,
            name: deal.name,
            description: deal.description,
            website: deal.website,
            country: deal.country,
            createdAt: deal.created_at,
          }}
          files={files}
          tags={tags}
        />

        <CommentsSection dealId={deal.id} comments={comments} userLookup={userLookup} />
      </div>
    </div>
  );
}
