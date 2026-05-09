"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";

import { addTagToDeal, removeTagFromDeal } from "@/lib/actions/tags";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

interface Tag {
  id: string;
  name: string;
}

interface Props {
  dealId: string;
  tags: Tag[];
}

export function TagsSection({ dealId, tags }: Props) {
  const [name, setName] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) return;
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("name", name);
    startTransition(async () => {
      await addTagToDeal(fd);
      setName("");
    });
  }

  function handleRemove(tagId: string) {
    const fd = new FormData();
    fd.set("deal_id", dealId);
    fd.set("tag_id", tagId);
    startTransition(async () => {
      await removeTagFromDeal(fd);
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <Badge key={t.id} variant="muted" className="gap-1 pr-1">
            {t.name}
            <button
              type="button"
              onClick={() => handleRemove(t.id)}
              className="hover:bg-foreground/10 rounded p-0.5"
              aria-label={`Remove ${t.name}`}
              disabled={isPending}
            >
              <X className="size-3" />
            </button>
          </Badge>
        ))}
        {tags.length === 0 && <p className="text-muted-foreground text-xs">No tags yet.</p>}
      </div>
      <form onSubmit={handleAdd}>
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a tag…"
          disabled={isPending}
          className="h-8 text-xs"
        />
      </form>
    </div>
  );
}
