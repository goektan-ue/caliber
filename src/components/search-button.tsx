"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";

export function SearchButton() {
  const [shortcutKey, setShortcutKey] = useState("⌘");

  useEffect(() => {
    if (typeof navigator !== "undefined" && /Win|Linux/.test(navigator.platform)) {
      setShortcutKey("Ctrl");
    }
  }, []);

  function openPalette() {
    // Trigger the same Cmd+K listener inside CommandPalette via a synthetic
    // keyboard event. Cleanest cross-component handle without a context.
    const event = new KeyboardEvent("keydown", { key: "k", metaKey: true });
    window.dispatchEvent(event);
  }

  return (
    <button
      type="button"
      onClick={openPalette}
      className="border-sidebar-border bg-sidebar-accent/30 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground flex w-full items-center gap-2 rounded-md border px-3 py-1.5 text-sm transition-colors"
    >
      <Search className="size-3.5" />
      <span className="flex-1 text-left">Search</span>
      <kbd className="bg-sidebar text-sidebar-foreground/60 rounded px-1 text-[10px]">
        {shortcutKey}K
      </kbd>
    </button>
  );
}
