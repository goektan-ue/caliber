import { cn } from "@/lib/utils";
import { STAGE_LABEL, type Stage } from "@/lib/constants/stages";

const STAGE_COLORS: Record<Stage, string> = {
  lead: "bg-amber-100 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-500/30",
  qualified:
    "bg-indigo-100 text-indigo-800 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:ring-indigo-500/30",
  due_diligence:
    "bg-orange-100 text-orange-800 ring-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:ring-orange-500/30",
  negotiating:
    "bg-purple-100 text-purple-800 ring-purple-200 dark:bg-purple-500/15 dark:text-purple-300 dark:ring-purple-500/30",
  portfolio:
    "bg-sky-100 text-sky-800 ring-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-500/30",
  passed:
    "bg-stone-100 text-stone-600 ring-stone-200 dark:bg-stone-500/10 dark:text-stone-400 dark:ring-stone-500/20",
};

interface Props {
  stage: Stage;
  className?: string;
}

/**
 * Color-coded stage pill. Each stage maps to a consistent hue so a glance at
 * the pipeline column / table tells you where you are without reading labels.
 */
export function StageBadge({ stage, className }: Props) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        STAGE_COLORS[stage],
        className,
      )}
    >
      {STAGE_LABEL[stage]}
    </span>
  );
}
