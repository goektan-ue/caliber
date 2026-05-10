import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import { STAGE_LABEL, type Stage } from "@/lib/constants/stages";

const HEADERS = [
  "id",
  "name",
  "description",
  "website",
  "country",
  "stage",
  "status",
  "priority",
  "sector",
  "round",
  "deal_size_usd",
  "nda_status",
  "source_type",
  "source_notes",
  "created_at",
  "last_activity_at",
];

function escape(value: unknown): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  const membership = await getCurrentMembership();
  if (!membership) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = await createClient();
  const { data: deals } = await supabase
    .from("deals")
    .select(HEADERS.join(","))
    .eq("org_id", membership.org.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  const lines = [HEADERS.join(",")];
  for (const d of (deals ?? []) as unknown as Array<Record<string, unknown>>) {
    const row = HEADERS.map((h) => {
      const v = d[h];
      if (h === "stage") return escape(STAGE_LABEL[v as Stage] ?? v);
      return escape(v);
    });
    lines.push(row.join(","));
  }

  const csv = lines.join("\n");
  const filename = `caliber-deals-${new Date().toISOString().slice(0, 10)}.csv`;

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
