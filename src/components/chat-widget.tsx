"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Check, CheckCircle2, Loader2, Send, Wrench, X } from "lucide-react";

import { createComment } from "@/lib/actions/comments";
import { updateDealStage } from "@/lib/actions/deals";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TextMessage = { kind: "text"; role: "user" | "assistant"; content: string };
type ToolCallMessage = {
  kind: "tool";
  id: string;
  name: string;
  input: Record<string, unknown>;
  state: "running" | "done";
  /** Set once user clicks Approve/Reject on a propose_* card. */
  resolution?: "approved" | "rejected";
  resolutionError?: string;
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
                <p>I can search your pipeline and draft actions for you to approve. Try:</p>
                <ul className="list-disc space-y-1 pl-5 text-xs">
                  <li>What&apos;s in due diligence right now?</li>
                  <li>Find deals related to fibrosis or biotech.</li>
                  <li>Summarize the AI assessment for Solstice.</li>
                  <li>Draft a comment on Nodal AI: &quot;Schedule team call.&quot;</li>
                  <li>Propose moving Cypher Health to negotiating.</li>
                </ul>
                <p className="text-muted-foreground/70 text-[11px] italic">
                  I never write directly — every action lands as a card you have to approve.
                </p>
              </div>
            )}

            {messages.map((m, i) =>
              m.kind === "text" ? (
                <ChatBubble key={i} role={m.role} content={m.content} />
              ) : isProposal(m) ? (
                <ProposalCard
                  key={i}
                  call={m}
                  onResolve={(resolution, error) =>
                    setMessages((prev) =>
                      prev.map((x) =>
                        x.kind === "tool" && x.id === m.id
                          ? { ...x, resolution, resolutionError: error }
                          : x,
                      ),
                    )
                  }
                />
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

function isProposal(call: ToolCallMessage): boolean {
  return call.name === "propose_comment" || call.name === "propose_stage_change";
}

function ProposalCard({
  call,
  onResolve,
}: {
  call: ToolCallMessage;
  onResolve: (resolution: "approved" | "rejected", error?: string) => void;
}) {
  const [isPending, setIsPending] = useState(false);
  const dealId = String(call.input.deal_id ?? "");

  async function handleApprove() {
    setIsPending(true);
    const fd = new FormData();
    fd.set("deal_id", dealId);
    let result: { ok: boolean; error?: string } = { ok: false, error: "Unknown" };

    if (call.name === "propose_comment") {
      fd.set("body", String(call.input.body ?? ""));
      result = await createComment(fd);
    } else if (call.name === "propose_stage_change") {
      fd.set("stage", String(call.input.stage ?? ""));
      result = await updateDealStage(fd);
    }
    setIsPending(false);
    if (result.ok) onResolve("approved");
    else onResolve("approved", result.error);
  }

  function handleReject() {
    onResolve("rejected");
  }

  if (call.state === "running") {
    return (
      <div className="text-muted-foreground flex items-center gap-2 rounded-md border border-dashed px-3 py-1.5 text-xs">
        <Loader2 className="size-3 animate-spin" />
        Drafting…
      </div>
    );
  }

  const isComment = call.name === "propose_comment";
  const title = isComment ? "Draft comment" : "Proposed stage change";
  const body = isComment
    ? String(call.input.body ?? "")
    : `Move deal to ${String(call.input.stage ?? "")}`;

  if (call.resolution === "approved" && !call.resolutionError) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
        <CheckCircle2 className="size-3" />
        {isComment ? "Comment posted" : "Stage updated"}
      </div>
    );
  }
  if (call.resolution === "rejected") {
    return (
      <div className="text-muted-foreground flex items-center gap-2 rounded-md border border-dashed px-3 py-1.5 text-xs">
        <X className="size-3" />
        Discarded
      </div>
    );
  }

  return (
    <div className="bg-card space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold">{title}</span>
        <span className="text-muted-foreground">Awaiting your approval</span>
      </div>
      <p className="text-foreground bg-muted/40 rounded p-2 text-sm whitespace-pre-wrap">{body}</p>
      {call.resolutionError && (
        <p className="text-destructive text-xs">Error: {call.resolutionError}</p>
      )}
      <div className="flex items-center gap-2 pt-1">
        <Button size="sm" onClick={handleApprove} disabled={isPending} className="h-7 text-xs">
          <Check className="size-3" />
          {isPending ? "Posting…" : isComment ? "Post" : "Confirm"}
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={handleReject}
          disabled={isPending}
          className="h-7 text-xs"
        >
          Discard
        </Button>
      </div>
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
  if (name === "propose_comment") {
    const preview = String(input.body ?? "").slice(0, 40);
    return preview ? `on ${input.deal_id} — "${preview}…"` : String(input.deal_id ?? "");
  }
  if (name === "propose_stage_change") {
    return `${input.deal_id} → ${input.stage}`;
  }
  if (name === "read_pdf") {
    return String(input.file_id ?? "");
  }
  return "";
}
