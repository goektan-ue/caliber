export const PRIORITIES = [
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
] as const;
export type Priority = (typeof PRIORITIES)[number]["value"];
export const PRIORITY_VALUES = PRIORITIES.map((p) => p.value) as Priority[];

export const SOURCE_TYPES = [
  { value: "inbound_email", label: "Inbound email" },
  { value: "cold_outreach", label: "Cold outreach" },
  { value: "conference", label: "Conference" },
  { value: "network", label: "Network" },
  { value: "referral", label: "Referral" },
  { value: "partner", label: "Partner introduction" },
  { value: "other", label: "Other" },
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number]["value"];
export const SOURCE_TYPE_VALUES = SOURCE_TYPES.map((s) => s.value) as SourceType[];
export const SOURCE_LABEL: Record<SourceType, string> = SOURCE_TYPES.reduce(
  (acc, s) => {
    acc[s.value] = s.label;
    return acc;
  },
  {} as Record<SourceType, string>,
);

export const NDA_STATUSES = [
  { value: "not_required", label: "Not required" },
  { value: "pending", label: "Pending" },
  { value: "signed", label: "Signed" },
] as const;
export type NdaStatus = (typeof NDA_STATUSES)[number]["value"];
export const NDA_STATUS_VALUES = NDA_STATUSES.map((n) => n.value) as NdaStatus[];

export const CONTACT_ROLES = [
  { value: "founder", label: "Founder" },
  { value: "ceo", label: "CEO" },
  { value: "cto", label: "CTO" },
  { value: "management", label: "Management" },
  { value: "advisor", label: "Advisor" },
  { value: "investor", label: "Investor" },
  { value: "other", label: "Other" },
] as const;
export type ContactRole = (typeof CONTACT_ROLES)[number]["value"];
export const CONTACT_ROLE_VALUES = CONTACT_ROLES.map((r) => r.value) as ContactRole[];
export const CONTACT_ROLE_LABEL: Record<ContactRole, string> = CONTACT_ROLES.reduce(
  (acc, r) => {
    acc[r.value] = r.label;
    return acc;
  },
  {} as Record<ContactRole, string>,
);
