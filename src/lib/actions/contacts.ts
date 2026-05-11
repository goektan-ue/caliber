"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { getCurrentMembership } from "@/lib/data/membership";
import { logAudit } from "@/lib/audit/log";
import { CONTACT_ROLE_VALUES, type ContactRole } from "@/lib/constants/deal-fields";

type Result<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string };

function parseRole(raw: string | null): ContactRole | null {
  if (!raw) return null;
  return CONTACT_ROLE_VALUES.includes(raw as ContactRole) ? (raw as ContactRole) : null;
}

export async function addContact(formData: FormData): Promise<Result<{ contactId: string }>> {
  const dealId = formData.get("deal_id") as string | null;
  const name = (formData.get("name") as string | null)?.trim();
  const email = (formData.get("email") as string | null)?.trim() || null;
  const title = (formData.get("title") as string | null)?.trim() || null;
  const linkedinUrl = (formData.get("linkedin_url") as string | null)?.trim() || null;
  const role = parseRole(formData.get("role") as string | null);

  if (!dealId || !name) return { ok: false, error: "Deal and name are required." };

  const membership = await getCurrentMembership();
  if (!membership) return { ok: false, error: "Not authenticated." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .insert({
      org_id: membership.org.id,
      deal_id: dealId,
      name,
      email,
      title,
      linkedin_url: linkedinUrl,
      role,
    })
    .select("id")
    .single();

  if (error || !data) return { ok: false, error: error?.message ?? "Could not add contact." };

  await logAudit({
    orgId: membership.org.id,
    action: "created",
    entityType: "contact",
    entityId: data.id,
    changes: { name, email, deal_id: dealId },
  });

  revalidatePath(`/deals/${dealId}`);
  return { ok: true, data: { contactId: data.id } };
}

export async function updateContact(formData: FormData): Promise<Result> {
  const contactId = formData.get("contact_id") as string | null;
  const dealId = formData.get("deal_id") as string | null;
  const name = (formData.get("name") as string | null)?.trim();
  const email = (formData.get("email") as string | null)?.trim() || null;
  const title = (formData.get("title") as string | null)?.trim() || null;
  const linkedinUrl = (formData.get("linkedin_url") as string | null)?.trim() || null;
  const role = parseRole(formData.get("role") as string | null);

  if (!contactId || !name) return { ok: false, error: "Contact and name required." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("contacts")
    .select("org_id")
    .eq("id", contactId)
    .maybeSingle();

  const { error } = await supabase
    .from("contacts")
    .update({ name, email, title, linkedin_url: linkedinUrl, role })
    .eq("id", contactId);

  if (error) return { ok: false, error: error.message };

  if (existing) {
    await logAudit({
      orgId: existing.org_id as string,
      action: "updated",
      entityType: "contact",
      entityId: contactId,
      changes: { name, email },
    });
  }

  if (dealId) revalidatePath(`/deals/${dealId}`);
  revalidatePath(`/contacts/${contactId}`);
  return { ok: true };
}

export async function removeContact(formData: FormData): Promise<Result> {
  const contactId = formData.get("contact_id") as string | null;
  const dealId = formData.get("deal_id") as string | null;
  if (!contactId) return { ok: false, error: "Missing contact id." };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("contacts")
    .select("org_id, name")
    .eq("id", contactId)
    .maybeSingle();

  const { error } = await supabase.from("contacts").delete().eq("id", contactId);
  if (error) return { ok: false, error: error.message };

  if (existing) {
    await logAudit({
      orgId: existing.org_id as string,
      action: "deleted",
      entityType: "contact",
      entityId: contactId,
      changes: { name: existing.name },
    });
  }

  if (dealId) revalidatePath(`/deals/${dealId}`);
  revalidatePath("/contacts");
  return { ok: true };
}
