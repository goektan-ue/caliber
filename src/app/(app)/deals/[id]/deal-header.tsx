"use client";

import { useTransition } from "react";

import { setDealOwner, updateDealPriority, updateDealStage } from "@/lib/actions/deals";
import { STAGES, STAGE_LABEL, type Stage } from "@/lib/constants/stages";
import { PRIORITIES } from "@/lib/constants/deal-fields";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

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
    fd.set("owner_id", newOwner === "__unassigned__" ? "" : newOwner);
    startTransition(() => void setDealOwner(fd));
  }

  function handlePriorityChange(newPriority: string) {
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("priority", newPriority === "__none__" ? "" : newPriority);
    startTransition(() => void updateDealPriority(fd));
  }

  return (
    <div className="mt-3 flex flex-col gap-4">
      <h1 className="text-3xl font-semibold tracking-tight">{name}</h1>
      {description && <p className="text-muted-foreground">{description}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <PillSelect
          label="Stage"
          value={stage}
          onChange={handleStageChange}
          options={STAGES.map((s) => ({ value: s.value, label: STAGE_LABEL[s.value] }))}
        />
        <PillSelect
          label="Owner"
          value={ownerId ?? "__unassigned__"}
          onChange={handleOwnerChange}
          options={[
            { value: "__unassigned__", label: "Unassigned" },
            ...orgUsers.map((u) => ({
              value: u.userId,
              label: u.displayName ?? u.email,
            })),
          ]}
        />
        <PillSelect
          label="Priority"
          value={priority ?? "__none__"}
          onChange={handlePriorityChange}
          options={[{ value: "__none__", label: "—" }, ...PRIORITIES]}
        />
      </div>
    </div>
  );
}

function PillSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<{ value: string; label: string }>;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="bg-card h-9 w-auto gap-3">
        <span className="text-muted-foreground text-xs tracking-wide uppercase">{label}</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
