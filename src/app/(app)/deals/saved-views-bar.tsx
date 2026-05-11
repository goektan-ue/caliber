"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Check, Globe, Lock, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSavedView, deleteSavedView } from "@/lib/actions/saved-views";
import { cn } from "@/lib/utils";

export interface SavedView {
  id: string;
  name: string;
  is_shared: boolean;
  filter: Record<string, unknown>;
  user_id: string | null;
}

interface Props {
  savedViews: SavedView[];
  currentUserId: string;
  currentFilter: Record<string, string>;
  basePath: string;
}

export function SavedViewsBar({ savedViews, currentUserId, currentFilter, basePath }: Props) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [isShared, setIsShared] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const hasActiveFilter = Object.keys(currentFilter).length > 0;

  function urlForFilter(filter: Record<string, unknown>): string {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(filter)) {
      if (v !== null && v !== undefined && v !== "") sp.set(k, String(v));
    }
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  function handleSave() {
    if (!name.trim()) {
      setError("Name required.");
      return;
    }
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("path", basePath);
    fd.set("filter", JSON.stringify(currentFilter));
    fd.set("is_shared", isShared ? "true" : "false");
    startTransition(async () => {
      setError(null);
      const result = await createSavedView(fd);
      if (!result.ok) {
        setError(result.error);
      } else {
        setName("");
        setShowForm(false);
        router.refresh();
      }
    });
  }

  function handleDelete(viewId: string) {
    const fd = new FormData();
    fd.set("view_id", viewId);
    fd.set("path", basePath);
    startTransition(async () => {
      await deleteSavedView(fd);
      router.refresh();
    });
  }

  if (savedViews.length === 0 && !hasActiveFilter) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground flex items-center gap-1 text-xs">
        <Bookmark className="size-3" />
        Views:
      </span>

      {savedViews.length === 0 && (
        <span className="text-muted-foreground/60 text-xs italic">none saved</span>
      )}

      {savedViews.map((view) => {
        const isOwn = view.user_id === currentUserId;
        return (
          <span
            key={view.id}
            className="group bg-muted/50 hover:bg-muted text-foreground inline-flex items-center gap-1 rounded-full pr-1 pl-3 text-xs transition-colors"
          >
            <Link href={urlForFilter(view.filter)} className="py-1">
              <span className="inline-flex items-center gap-1">
                {view.is_shared ? (
                  <Globe className="text-muted-foreground size-2.5" />
                ) : (
                  <Lock className="text-muted-foreground size-2.5" />
                )}
                {view.name}
              </span>
            </Link>
            {isOwn && (
              <button
                type="button"
                onClick={() => handleDelete(view.id)}
                className="hover:bg-foreground/10 rounded-full p-0.5 opacity-0 transition-opacity group-hover:opacity-100"
                aria-label={`Delete view ${view.name}`}
              >
                <X className="size-2.5" />
              </button>
            )}
          </span>
        );
      })}

      {hasActiveFilter && !showForm && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={() => setShowForm(true)}
        >
          <Plus className="size-3" />
          Save current filter
        </Button>
      )}

      {showForm && (
        <div className="bg-card flex items-center gap-1.5 rounded-md border p-1.5">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="View name"
            className="h-7 w-32 text-xs"
            autoFocus
          />
          <button
            type="button"
            onClick={() => setIsShared(!isShared)}
            className={cn(
              "hover:bg-muted inline-flex items-center gap-1 rounded px-2 py-1 text-xs transition-colors",
              isShared && "bg-muted",
            )}
            title={isShared ? "Shared with org" : "Private to you"}
          >
            {isShared ? <Globe className="size-3" /> : <Lock className="size-3" />}
            {isShared ? "Shared" : "Private"}
          </button>
          <Button size="sm" onClick={handleSave} disabled={isPending} className="h-7 px-2 text-xs">
            <Check className="size-3" />
            Save
          </Button>
          <button
            type="button"
            onClick={() => {
              setShowForm(false);
              setName("");
              setError(null);
            }}
            className="hover:bg-muted rounded p-1"
          >
            <X className="size-3" />
          </button>
        </div>
      )}

      {error && <span className="text-destructive text-xs">{error}</span>}
    </div>
  );
}
