/**
 * Default heuristics that auto-map Sevanta-flavoured column names to Caliber
 * fields. The wizard pre-fills the mapping dropdowns based on these; users
 * can override per column.
 */

import { STAGE_VALUES, type Stage } from "@/lib/constants/stages";
import { PRIORITY_VALUES, type Priority } from "@/lib/constants/deal-fields";

export type DealField =
  | "name"
  | "description"
  | "stage"
  | "priority"
  | "country"
  | "website"
  | "sector"
  | "round"
  | "deal_size_usd"
  | "source_type"
  | "source_notes"
  | "owner_email";

export type ContactField = "name" | "email" | "title" | "linkedin_url" | "role" | "country";

// Hints are ordered: first match wins. Sevanta exact column names come first
// so a direct match takes precedence over fuzzy variants.
const DEAL_FIELD_HINTS: Record<DealField, string[]> = {
  name: ["deal name", "company", "entity"],
  description: ["description", "summary", "about"],
  stage: ["stage", "phase"],
  priority: ["priority", "rank"],
  country: ["country", "geography"],
  website: ["website", "url"],
  sector: ["industry", "sector", "vertical"],
  round: ["round", "series"],
  deal_size_usd: ["deal size", "size", "amount", "raise", "ticket"],
  source_type: ["sourcetype", "source type", "channel"],
  source_notes: ["source notes", "intro", "referred by"],
  owner_email: ["owner", "lead partner", "responsible"],
};

const CONTACT_FIELD_HINTS: Record<ContactField, string[]> = {
  name: ["name", "contact", "full name", "founder"],
  email: ["email", "e-mail", "mail"],
  title: ["title", "position", "role title"],
  linkedin_url: ["linkedin", "linkedin url"],
  role: ["role", "relationship", "type"],
  country: ["country", "location"],
};

function fuzzyMatch(header: string, hints: string[]): boolean {
  const h = header
    .toLowerCase()
    .replace(/[_\-\s]+/g, " ")
    .trim();
  return hints.some((hint) => h === hint || h.includes(hint));
}

export function guessDealMapping(headers: string[]): Partial<Record<DealField, string>> {
  const out: Partial<Record<DealField, string>> = {};
  for (const [field, hints] of Object.entries(DEAL_FIELD_HINTS) as [DealField, string[]][]) {
    const match = headers.find((h) => fuzzyMatch(h, hints));
    if (match) out[field] = match;
  }
  return out;
}

export function guessContactMapping(headers: string[]): Partial<Record<ContactField, string>> {
  const out: Partial<Record<ContactField, string>> = {};
  for (const [field, hints] of Object.entries(CONTACT_FIELD_HINTS) as [ContactField, string[]][]) {
    const match = headers.find((h) => fuzzyMatch(h, hints));
    if (match) out[field] = match;
  }
  return out;
}

const STAGE_ALIASES: Record<string, Stage> = {
  // Sevanta short letters
  l: "lead",
  q: "qualified",
  d: "due_diligence",
  n: "negotiating",
  p: "portfolio",
  pa: "passed",
  // Verbose
  lead: "lead",
  qualified: "qualified",
  "due diligence": "due_diligence",
  "due-diligence": "due_diligence",
  dd: "due_diligence",
  negotiating: "negotiating",
  negotiation: "negotiating",
  portfolio: "portfolio",
  passed: "passed",
  rejected: "passed",
  pass: "passed",
};

export function normaliseStage(raw: string): Stage | null {
  const k = raw.toLowerCase().trim();
  if (STAGE_VALUES.includes(k as Stage)) return k as Stage;
  return STAGE_ALIASES[k] ?? null;
}

const PRIORITY_ALIASES: Record<string, Priority> = {
  high: "high",
  h: "high",
  hot: "high",
  medium: "medium",
  m: "medium",
  med: "medium",
  low: "low",
  l: "low",
  cold: "low",
};

export function normalisePriority(raw: string): Priority | null {
  const k = raw.toLowerCase().trim();
  if (PRIORITY_VALUES.includes(k as Priority)) return k as Priority;
  return PRIORITY_ALIASES[k] ?? null;
}

/**
 * Parse "$4.5M", "4500000", "4.5 million", "EUR 2M" into a USD number.
 * Heuristic only — non-USD currencies aren't converted; caller should re-check.
 */
export function parseDealSize(raw: string): number | null {
  if (!raw) return null;
  const cleaned = raw
    .toLowerCase()
    .replace(/[$€£¥]/g, "")
    .replace(/(eur|usd|gbp|chf|jpy)/g, "")
    .replace(/,/g, "")
    .trim();

  const hasMillion = /m(?!.*k)|million/.test(cleaned);
  const hasThousand = /k(?!.*m)|thousand/.test(cleaned);
  const numeric = parseFloat(cleaned.replace(/[a-z]/g, ""));
  if (Number.isNaN(numeric)) return null;

  if (hasMillion) return Math.round(numeric * 1_000_000);
  if (hasThousand) return Math.round(numeric * 1_000);
  return Math.round(numeric);
}
