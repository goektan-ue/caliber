export const STAGES = [
  { value: "lead", label: "Lead", short: "L" },
  { value: "qualified", label: "Qualified", short: "Q" },
  { value: "due_diligence", label: "Due Diligence", short: "DD" },
  { value: "negotiating", label: "Negotiating", short: "N" },
  { value: "portfolio", label: "Portfolio", short: "P" },
  { value: "passed", label: "Passed", short: "X" },
] as const;

export type Stage = (typeof STAGES)[number]["value"];

export const STAGE_VALUES = STAGES.map((s) => s.value) as Stage[];

export const STAGE_LABEL: Record<Stage, string> = STAGES.reduce(
  (acc, s) => {
    acc[s.value] = s.label;
    return acc;
  },
  {} as Record<Stage, string>,
);
