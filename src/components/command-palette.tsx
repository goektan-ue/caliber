"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Inbox, MessageSquare, Search, User } from "lucide-react";

import { searchOrg, type SearchResult } from "@/lib/actions/search";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const ICONS = {
  deal: Inbox,
  contact: User,
  comment: MessageSquare,
} as const;

const LABELS = {
  deal: "Deal",
  contact: "Contact",
  comment: "Comment",
} as const;

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isPending, startTransition] = useTransition();
  const [activeIndex, setActiveIndex] = useState(0);

  // Global Cmd+K / Ctrl+K shortcut.
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // Debounced search.
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      startTransition(async () => {
        const r = await searchOrg(query);
        setResults(r);
        setActiveIndex(0);
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [query]);

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const r = results[activeIndex];
      if (r) navigate(r);
    }
  }

  function navigate(r: SearchResult) {
    setOpen(false);
    setQuery("");
    setResults([]);
    router.push(r.href);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl gap-0 overflow-hidden p-0" hideClose>
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">
          Search deals, contacts, and comments across your firm.
        </DialogDescription>
        <div className="flex items-center gap-3 border-b px-4 py-3">
          <Search className="text-muted-foreground size-4" />
          <input
            type="text"
            autoFocus
            placeholder="Search deals, contacts, comments…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKey}
            className="placeholder:text-muted-foreground flex-1 bg-transparent text-sm outline-none"
          />
          <kbd className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] font-medium">
            ESC
          </kbd>
        </div>
        <div className="max-h-[400px] overflow-auto p-2">
          {!query.trim() ? (
            <p className="text-muted-foreground p-6 text-center text-sm">
              Type to search across your pipeline.
            </p>
          ) : isPending ? (
            <p className="text-muted-foreground p-6 text-center text-sm">Searching…</p>
          ) : results.length === 0 ? (
            <p className="text-muted-foreground p-6 text-center text-sm">
              No matches for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {results.map((r, i) => {
                const Icon = ICONS[r.type];
                return (
                  <li key={`${r.type}-${r.id}`}>
                    <button
                      type="button"
                      onClick={() => navigate(r)}
                      onMouseEnter={() => setActiveIndex(i)}
                      className={cn(
                        "flex w-full items-start gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors",
                        i === activeIndex && "bg-accent text-accent-foreground",
                      )}
                    >
                      <Icon className="text-muted-foreground mt-0.5 size-4 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{r.primary}</div>
                        {r.secondary && (
                          <div className="text-muted-foreground truncate text-xs">
                            {r.secondary}
                          </div>
                        )}
                      </div>
                      <span className="text-muted-foreground shrink-0 text-xs">
                        {LABELS[r.type]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
