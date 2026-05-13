"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, CheckCircle2, Loader2, Send, Wrench, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TextMessage = { kind: "text"; role: "user" | "assistant"; content: string };
type ToolCallMessage = {
  kind: "tool";
  id: string;
  name: string;
  input: Record<string, unknown>;
  state: "running" | "done";
};

type Message = TextMessage | ToolCallMessage;

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;

    const userText = input.trim();
    setMessages((prev) => [...prev, { kind: "text", role: "user", content: userText }]);
    setInput("");
    setIsStreaming(true);
    setError(null);

    // For the server, we collapse our richer Message[] back to the simple
    // {role, content} shape that the API expects.
    const apiMessages = [
      ...messages
        .filter((m): m is TextMessage => m.kind === "text")
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user" as const, content: userText },
    ];

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages }),
      });

      if (!response.ok) {
        const text = await response.text();
        setError(text || `HTTP ${response.status}`);
        setIsStreaming(false);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        setError("Streaming not supported.");
        setIsStreaming(false);
        return;
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let activeAssistantIndex: number | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let nl: number;
        while ((nl = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, nl).trim();
          buffer = buffer.slice(nl + 1);
          if (!line) continue;
          let event: Record<string, unknown>;
          try {
            event = JSON.parse(line);
          } catch {
            continue;
          }

          if (event.type === "text") {
            const chunk = String(event.content ?? "");
            setMessages((prev) => {
              const copy = [...prev];
              if (activeAssistantIndex === null || copy[activeAssistantIndex]?.kind !== "text") {
                activeAssistantIndex = copy.length;
                copy.push({ kind: "text", role: "assistant", content: chunk });
              } else {
                const cur = copy[activeAssistantIndex] as TextMessage;
                copy[activeAssistantIndex] = { ...cur, content: cur.content + chunk };
              }
              return copy;
            });
          } else if (event.type === "tool_call") {
            const id = String(event.id);
            const name = String(event.name);
            const tinput = (event.input ?? {}) as Record<string, unknown>;
            setMessages((prev) => [
              ...prev,
              { kind: "tool", id, name, input: tinput, state: "running" },
            ]);
            // Reset the assistant slot so the next text chunk starts a new bubble.
            activeAssistantIndex = null;
          } else if (event.type === "tool_result") {
            const id = String(event.id);
            setMessages((prev) =>
              prev.map((m) => (m.kind === "tool" && m.id === id ? { ...m, state: "done" } : m)),
            );
          } else if (event.type === "error") {
            setError(String(event.message ?? "Something went wrong."));
          } else if (event.type === "done") {
            // No-op visually. Could surface cost / tokens if we wanted.
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="bg-primary text-primary-foreground hover:bg-primary/90 fixed right-6 bottom-6 z-50 flex size-12 items-center justify-center rounded-full shadow-lg"
          aria-label="Open Caliber AI"
        >
          <Bot className="size-5" />
        </button>
      )}

      {open && (
        <div className="bg-card fixed right-6 bottom-6 z-50 flex h-[600px] w-[440px] flex-col rounded-xl border shadow-2xl">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <Bot className="size-4" />
              <h3 className="text-sm font-semibold">Caliber AI</h3>
              <span className="bg-muted text-muted-foreground rounded px-1.5 py-0.5 text-[10px] font-medium">
                agent
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="hover:bg-accent rounded p-1"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-auto px-4 py-4">
            {messages.length === 0 && (
              <div className="text-muted-foreground space-y-3 text-sm">
                <p>I can search and act on your pipeline. Try:</p>
                <ul className="list-disc space-y-1 pl-5 text-xs">
                  <li>What&apos;s in due diligence right now?</li>
                  <li>Find deals related to fibrosis or biotech.</li>
                  <li>Summarize the AI assessment for Solstice.</li>
                  <li>Add a comment on Nodal AI: &quot;Schedule team call.&quot;</li>
                  <li>Move Cypher Health to negotiating.</li>
                </ul>
              </div>
            )}

            {messages.map((m, i) =>
              m.kind === "text" ? (
                <ChatBubble key={i} role={m.role} content={m.content} />
              ) : (
                <ToolCallChip key={i} call={m} />
              ),
            )}

            {isStreaming &&
              (messages.length === 0 ||
                messages[messages.length - 1].kind === "tool" ||
                (messages[messages.length - 1] as TextMessage).role === "user") && (
                <ChatBubble role="assistant" content="…" />
              )}

            {error && <div className="text-destructive text-xs">{error}</div>}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 border-t p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask, search, or instruct…"
              disabled={isStreaming}
              className="border-input placeholder:text-muted-foreground focus-visible:ring-ring h-9 flex-1 rounded-md border bg-transparent px-3 text-sm focus-visible:ring-1 focus-visible:outline-none disabled:opacity-50"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || isStreaming}
              aria-label="Send"
            >
              <Send className="size-4" />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}

function ChatBubble({ role, content }: { role: "user" | "assistant"; content: string }) {
  return (
    <div
      className={cn("flex flex-col gap-1 text-sm", role === "user" ? "items-end" : "items-start")}
    >
      <div
        className={cn(
          "max-w-[88%] rounded-lg px-3 py-2 leading-relaxed whitespace-pre-wrap",
          role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
        )}
      >
        {content || "…"}
      </div>
    </div>
  );
}

function ToolCallChip({ call }: { call: ToolCallMessage }) {
  const label = describeToolCall(call.name, call.input);
  return (
    <div className="text-muted-foreground flex items-center gap-2 rounded-md border border-dashed px-3 py-1.5 text-xs">
      {call.state === "running" ? (
        <Loader2 className="size-3 animate-spin" />
      ) : (
        <CheckCircle2 className="size-3" />
      )}
      <Wrench className="size-3" />
      <span className="font-mono">{call.name}</span>
      {label && <span className="truncate">· {label}</span>}
    </div>
  );
}

function describeToolCall(name: string, input: Record<string, unknown>): string {
  if (name === "search_deals" || name === "search_contacts" || name === "search_documents") {
    return input.query ? `"${input.query}"` : "";
  }
  if (name === "list_deals_by_stage") {
    return String(input.stage ?? "");
  }
  if (name === "get_deal" || name === "get_contact") {
    return String(input.deal_id ?? input.contact_id ?? "");
  }
  if (name === "recent_activity") {
    return input.days ? `last ${input.days}d` : "last week";
  }
  if (name === "add_comment") {
    const preview = String(input.body ?? "").slice(0, 40);
    return preview ? `on ${input.deal_id} — "${preview}…"` : String(input.deal_id ?? "");
  }
  if (name === "update_deal_stage") {
    return `${input.deal_id} → ${input.stage}`;
  }
  if (name === "read_pdf") {
    return String(input.file_id ?? "");
  }
  return "";
}
