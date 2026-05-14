import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { getCurrentMembership } from "@/lib/data/membership";
import { createClient } from "@/lib/supabase/server";
import { type Stage } from "@/lib/constants/stages";
import { type ContactRole } from "@/lib/constants/deal-fields";

import { CommentsSection } from "./comments-section";
import { ContactsSection } from "./contacts-section";
import { DealHeader } from "./deal-header";
import { DealSidebar } from "./deal-sidebar";
import { DeleteDealButton } from "./delete-deal-button";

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
  priority: string | null;
  sector: string | null;
  round: string | null;
  deal_size_usd: number | null;
  nda_status: string | null;
  source_type: string | null;
  source_notes: string | null;
  created_at: string;
  last_activity_at: string;
  thesis_fit_score: number | null;
  thesis_fit_explanation: string | null;
  thesis_scored_at: string | null;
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

interface ContactRow {
  id: string;
  name: string;
  email: string | null;
  title: string | null;
  linkedin_url: string | null;
  role: string | null;
}

export default async function DealDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const membership = await getCurrentMembership();
  if (!membership) notFound();

  const supabase = await createClient();

  const { data: deal } = await supabase
    .from("deals")
    .select(
      "id, org_id, name, description, website, country, stage, status, owner_id, priority, sector, round, deal_size_usd, nda_status, source_type, source_notes, created_at, last_activity_at, thesis_fit_score, thesis_fit_explanation, thesis_scored_at",
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle<DealRow>();

  if (!deal || deal.org_id !== membership.org.id) {
    notFound();
  }

  const [
    { data: rawComments },
    { data: rawFiles },
    { data: rawTagLinks },
    { data: rawContacts },
    { data: rawMembers },
    { data: rawHistory },
    { data: rawFundLinks },
    { data: rawAvailableFunds },
  ] = await Promise.all([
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
    supabase
      .from("contacts")
      .select("id, name, email, title, linkedin_url, role")
      .eq("deal_id", id)
      .order("created_at", { ascending: true }),
    supabase.rpc("list_org_members", { p_org_id: membership.org.id }),
    supabase
      .from("deal_history")
      .select("id, event_type, from_value, to_value, actor_id, created_at")
      .eq("deal_id", id)
      .order("created_at", { ascending: true }),
    supabase.from("deal_funds").select("fund_id, funds!inner(id, name)").eq("deal_id", id),
    supabase
      .from("funds")
      .select("id, name")
      .eq("org_id", membership.org.id)
      .order("name", { ascending: true }),
  ]);

  const comments = (rawComments ?? []) as CommentRow[];
  const files = (rawFiles ?? []) as FileRow[];
  const tags = ((rawTagLinks ?? []) as Array<{ tag_id: string; tags: TagRow | TagRow[] }>).map(
    (row) => (Array.isArray(row.tags) ? row.tags[0] : row.tags),
  );
  const contacts = ((rawContacts ?? []) as ContactRow[]).map((c) => ({
    ...c,
    role: c.role as ContactRole | null,
  }));
  const history = (rawHistory ?? []) as Array<{
    id: string;
    event_type: string;
    from_value: string | null;
    to_value: string | null;
    actor_id: string | null;
    created_at: string;
  }>;

  type FundRow = { id: string; name: string };
  const dealFunds = (
    (rawFundLinks ?? []) as Array<{ fund_id: string; funds: FundRow | FundRow[] }>
  ).map((row) => (Array.isArray(row.funds) ? row.funds[0] : row.funds));
  const availableFunds = (rawAvailableFunds ?? []) as FundRow[];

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

  const owner = deal.owner_id ? userLookup[deal.owner_id] : null;
  const originatorName = owner ? (owner.displayName ?? owner.email) : null;

  return (
    <div className="container mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-10">
      <div className="flex items-start justify-between">
        <Link
          href="/deals"
          className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
        >
          <ArrowLeft className="size-3.5" />
          Back to deals
        </Link>
        <DeleteDealButton dealId={deal.id} dealName={deal.name} />
      </div>

      <DealHeader
        dealId={deal.id}
        name={deal.name}
        description={deal.description}
        stage={deal.stage}
        ownerId={deal.owner_id}
        priority={deal.priority}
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
            sector: deal.sector,
            round: deal.round,
            dealSizeUsd: deal.deal_size_usd,
            ndaStatus: deal.nda_status,
            sourceType: deal.source_type,
            sourceNotes: deal.source_notes,
          }}
          dealFunds={dealFunds}
          availableFunds={availableFunds}
          files={files}
          tags={tags}
          originatorName={originatorName}
          thesisFitScore={deal.thesis_fit_score}
          thesisFitExplanation={deal.thesis_fit_explanation}
          thesisScoredAt={deal.thesis_scored_at}
        />

        <div className="space-y-12">
          <ContactsSection dealId={deal.id} contacts={contacts} />
          <CommentsSection
            dealId={deal.id}
            comments={comments}
            history={history}
            userLookup={userLookup}
            currentUserId={membership.user.id}
          />
        </div>
      </div>
    </div>
  );
}
