import { createClient } from "@/lib/supabase/server";

export type AuditAction =
  | "created"
  | "updated"
  | "deleted"
  | "restored"
  | "archived"
  | "stage_changed"
  | "status_changed"
  | "assigned"
  | "uploaded"
  | "removed_file"
  | "tagged"
  | "untagged"
  | "commented"
  | "invited"
  | "joined"
  | "left"
  | "role_changed";

export type AuditEntity =
  | "deal"
  | "contact"
  | "comment"
  | "fund"
  | "tag"
  | "file"
  | "member"
  | "invite"
  | "org"
  | "saved_view"
  | "custom_field";

interface LogAuditOpts {
  orgId: string;
  action: AuditAction;
  entityType: AuditEntity;
  entityId?: string | null;
  changes?: Record<string, unknown>;
}

/**
 * Best-effort audit logger. Never throws — audit failures must never break the
 * underlying server action. Reads the current user from the request session.
 */
export async function logAudit({
  orgId,
  action,
  entityType,
  entityId,
  changes,
}: LogAuditOpts): Promise<void> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase.from("audit_log").insert({
      org_id: orgId,
      actor_id: user?.id ?? null,
      action,
      entity_type: entityType,
      entity_id: entityId ?? null,
      changes: changes ?? null,
    });
  } catch {
    // Swallow audit errors. The underlying action already succeeded by the
    // time we get here — losing an audit row is preferable to a 500.
  }
}
