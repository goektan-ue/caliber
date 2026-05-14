"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { Checkbox } from "@/components/ui/checkbox";
import { StageBadge } from "@/components/ui/stage-badge";
import { type Stage } from "@/lib/constants/stages";
import { relativeTime } from "@/lib/utils/date";

import { BulkActionBar } from "./bulk-action-bar";

interface Deal {
  id: string;
  name: string;
  description: string | null;
  stage: Stage;
  owner_id: string | null;
  last_activity_at: string;
}

interface Props {
  deals: Deal[];
  userLookup: Record<string, { displayName: string | null; email: string }>;
}

export function DealsTable({ deals, userLookup }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === deals.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(deals.map((d) => d.id)));
    }
  }

  const allSelected = selected.size > 0 && selected.size === deals.length;
  const someSelected = selected.size > 0 && selected.size < deals.length;

  return (
    <>
      <div className="overflow-hidden rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-muted/40">
            <tr className="text-muted-foreground text-left text-xs tracking-wider uppercase">
              <th className="w-10 px-4 py-3">
                <Checkbox
                  checked={allSelected ? true : someSelected ? "indeterminate" : false}
                  onCheckedChange={toggleAll}
                />
              </th>
              <th className="px-4 py-3 font-medium">Deal</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">Owner</th>
              <th className="px-4 py-3 font-medium">Last activity</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {deals.map((deal) => {
              const owner = deal.owner_id ? userLookup[deal.owner_id] : null;
              const isSelected = selected.has(deal.id);
              return (
                <tr
                  key={deal.id}
                  onClick={(e) => {
                    // Don't navigate if the user clicked the checkbox column.
                    const target = e.target as HTMLElement;
                    if (target.closest("[data-row-checkbox]")) return;
                    router.push(`/deals/${deal.id}`);
                  }}
                  className={
                    "cursor-pointer " +
                    (isSelected ? "bg-muted/30" : "hover:bg-muted/30 transition-colors")
                  }
                >
                  <td className="px-4 py-3" data-row-checkbox>
                    <Checkbox checked={isSelected} onCheckedChange={() => toggle(deal.id)} />
                  </td>
                  <td className="px-4 py-3">
                    <span className="hover:text-foreground font-medium">{deal.name}</span>
                    {deal.description && (
                      <div className="text-muted-foreground line-clamp-1 text-xs">
                        {deal.description}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StageBadge stage={deal.stage} />
                  </td>
                  <td className="text-muted-foreground px-4 py-3 text-xs">
                    {owner ? (owner.displayName ?? owner.email) : "—"}
                  </td>
                  <td className="text-muted-foreground px-4 py-3 text-xs">
                    {relativeTime(deal.last_activity_at)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <BulkActionBar selectedIds={Array.from(selected)} onClear={() => setSelected(new Set())} />
    </>
  );
}
