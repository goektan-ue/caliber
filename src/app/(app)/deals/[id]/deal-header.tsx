"use client";

import { useTransition } from "react";

import { setDealOwner, updateDealPriority, updateDealStage } from "@/lib/actions/deals";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import { PRIORITIES } from "@/lib/constants/deal-fields";

interface OrgUser {
  userId: string;
  email: string;
  displayName: string | null;
}

interface Props {
  dealId: string;
  name: string;
  description: string | null;
  stage: Stage;
  ownerId: string | null;
  priority: string | null;
  orgUsers: OrgUser[];
}

export function DealHeader({
  dealId,
  name,
  description,
  stage,
  ownerId,
  priority,
  orgUsers,
}: Props) {
  const [, startTransition] = useTransition();

  function handleStageChange(newStage: string) {
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("stage", newStage);
    startTransition(() => void updateDealStage(fd));
  }

  function handleOwnerChange(newOwner: string) {
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("owner_id", newOwner);
    startTransition(() => void setDealOwner(fd));
  }

  function handlePriorityChange(newPriority: string) {
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("priority", newPriority);
    startTransition(() => void updateDealPriority(fd));
  }

  return (
    <div className="mt-3 flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
      {description && <p className="text-muted-foreground">{description}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <SelectControl
          label="Stage"
          value={stage}
          options={STAGES.map((s) => ({ value: s.value, label: STAGE_LABEL[s.value] }))}
          onChange={handleStageChange}
        />
        <SelectControl
          label="Owner"
          value={ownerId ?? ""}
          options={[
            { value: "", label: "Unassigned" },
            ...orgUsers.map((u) => ({
              value: u.userId,
              label: u.displayName ?? u.email,
            })),
          ]}
          onChange={handleOwnerChange}
        />
        <SelectControl
          label="Priority"
          value={priority ?? ""}
          options={[{ value: "", label: "—" }, ...PRIORITIES]}
          onChange={handlePriorityChange}
        />
      </div>
    </div>
  );
}

function SelectControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (v: string) => void;
}) {
  return (
    <label className="bg-card flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm">
      <span className="text-muted-foreground text-xs tracking-wide uppercase">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="bg-transparent text-sm font-medium focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
