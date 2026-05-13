"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, CheckCircle2, Loader2, Send, Sparkles, Wrench, X } from "lucide-react";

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

type ScriptStep =
  | { type: "text"; content: string; delay?: number }
  | { type: "tool"; name: string; input: Record<string, unknown>; runMs?: number };

interface Scenario {
  match: (q: string) => boolean;
  script: ScriptStep[];
}

const SCENARIOS: Scenario[] = [
  {
    match: (q) => /due\s*dilig|dd|negotiat/i.test(q) || /current.*pipeline|in progress/i.test(q),
    script: [
      { type: "text", content: "Let me pull the current pipeline.", delay: 500 },
      {
        type: "tool",
        name: "list_deals_by_stage",
        input: { stage: "due_diligence" },
        runMs: 900,
      },
      { type: "tool", name: "get_pipeline_stats", input: {}, runMs: 700 },
      {
        type: "text",
        content:
          "You have **1 deal in due diligence**:\n\n- **Atrium Materials** — Lab-grown leather alternative using mycelium. Pilot with two luxury brands. Owner: Alex Storm, last activity 2 days ago.\n\nPipeline-wide:\n- 3 Lead · 2 Qualified · 1 Due Diligence · 1 Negotiating · 1 Portfolio · 1 Passed\n- Median deal age in DD: 2 days\n- Active deal-size total: $46M\n\nWant me to dig into Atrium's deck or move it forward?",
      },
    ],
  },
  {
    match: (q) => /solstice|fibros|nodal|cypher|atrium|halo|pivot/i.test(q),
    script: [
      { type: "text", content: "Looking that up.", delay: 400 },
      {
        type: "tool",
        name: "search_deals",
        input: { query: "solstice fibrosis" },
        runMs: 900,
      },
      {
        type: "tool",
        name: "get_deal",
        input: { deal_id: "deal-solstice" },
        runMs: 700,
      },
      {
        type: "tool",
        name: "read_pdf",
        input: { file_id: "solstice-deck.pdf" },
        runMs: 1400,
      },
      {
        type: "text",
        content:
          "**Solstice Therapeutics** — Lead stage, $4M seed.\n\nFrom the deck (12 pages):\n- Small-molecule therapy targeting USP1 in fibrotic disease (an under-explored mechanism)\n- Lead candidate SOL-119 shows **on-target activity at 8 nM** in in-vitro fibroblast assays\n- IP: 3 issued composition-of-matter patents (US, EU, JP); freedom-to-operate analysis clean\n- Team: Alyssa Chen (CEO, ex-Cell Press), David Park (CSO, 2 prior exits)\n- Timeline: lead opt in 12 months, IND-enabling studies Q3 2027\n\n**Caliber AI recommendation: Take a meeting.** Strong fit with our healthspan thesis. Two risks worth probing: (1) pre-clinical efficacy hasn't been validated in animal models yet, (2) the regulatory path adds 2-3 years vs. a biologic.\n\nWant me to draft an intro email to Alyssa or schedule a team review?",
      },
    ],
  },
  {
    match: (q) => /(add|leave|post).*comment|note that|remind/i.test(q),
    script: [
      { type: "text", content: "Got it. Finding the right deal first.", delay: 400 },
      { type: "tool", name: "search_deals", input: { query: "nodal" }, runMs: 800 },
      {
        type: "tool",
        name: "add_comment",
        input: {
          deal_id: "deal-nodal",
          body: "Schedule team call to discuss latency benchmarks and pricing model.",
        },
        runMs: 600,
      },
      {
        type: "text",
        content:
          'Done. Posted a comment on **Nodal AI**: *"Schedule team call to discuss latency benchmarks and pricing model."* It\'ll show up in the activity feed too.',
      },
    ],
  },
  {
    match: (q) => /move|advance|push|update.*stage/i.test(q),
    script: [
      { type: "text", content: "Sure — let me find that deal.", delay: 400 },
      { type: "tool", name: "search_deals", input: { query: "cypher health" }, runMs: 800 },
      {
        type: "tool",
        name: "update_deal_stage",
        input: { deal_id: "deal-cypher", stage: "negotiating" },
        runMs: 700,
      },
      {
        type: "text",
        content:
          "**Cypher Health** moved from *Qualified* → *Negotiating*. The transition is logged in deal history.",
      },
    ],
  },
  {
    match: (q) => /happen|this week|recent|update/i.test(q),
    script: [
      { type: "text", content: "Let me check.", delay: 400 },
      { type: "tool", name: "recent_activity", input: { days: 7 }, runMs: 900 },
      {
        type: "text",
        content:
          "The past 7 days, top events:\n\n- **Michelle Seywald** added an AI memo on *Solstice Therapeutics* (4h ago)\n- **Jordan Kim** moved *Nodal AI* from Lead → Qualified (1d ago)\n- New pitch email from *jane@solstice.bio* about a follow-up round (2d ago)\n- **Alex Storm** uploaded `atrium-pilot-data.pdf` (3d ago)\n- **Morgan Reyes** archived *Apex Logistics* (Passed) (5d ago)",
      },
    ],
  },
  {
    match: (q) => /which deals|across|mention|talk about|inhibit|kinase|series a/i.test(q),
    script: [
      {
        type: "text",
        content: "Searching across all indexed decks…",
        delay: 400,
      },
      {
        type: "tool",
        name: "search_documents",
        input: { query: "USP1 inhibitor fibrosis mechanism" },
        runMs: 900,
      },
      {
        type: "text",
        content:
          'Three decks mention USP1-class targets:\n\n- **Solstice Therapeutics** (Lead) · *solstice-deck.pdf*, page 4 — "Our lead, SOL-119, is a first-in-class USP1 inhibitor…" (similarity 0.91)\n- **Pivot Drug Design** (Negotiating) · *pivot-platform.pdf*, page 8 — "Generative chemistry platform with validated hits against USP family deubiquitinases…" (similarity 0.78)\n- **ABCureD** (Lead) · *abcured-teaser.pdf*, page 3 — Mentions "deubiquitinase targets including USP1" as part of their pipeline (similarity 0.71)\n\nWant me to compare the three approaches side-by-side, or pull the full Solstice deck?',
      },
    ],
  },
];

const FALLBACK_REPLY =
  "I'm running in **demo mode** with a few pre-recorded scenarios. Try one of:\n\n- *What's in due diligence?*\n- *Tell me about Solstice / read the deck*\n- *Add a comment on Nodal AI*\n- *Move Cypher Health to negotiating*\n- *What happened this week?*\n\nSign up and add your Anthropic API key to chat with Claude live across your real pipeline.";

export function DemoChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const idCounter = useRef(0);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isStreaming]);

  function nextId() {
    return `tu_demo_${++idCounter.current}`;
  }

  async function runScript(script: ScriptStep[]) {
    for (const step of script) {
      if (step.type === "text") {
        await streamText(step.content, step.delay ?? 0);
      } else if (step.type === "tool") {
        const id = nextId();
        setMessages((prev) => [
          ...prev,
          { kind: "tool", id, name: step.name, input: step.input, state: "running" },
        ]);
        await sleep(step.runMs ?? 700);
        setMessages((prev) =>
          prev.map((m) => (m.kind === "tool" && m.id === id ? { ...m, state: "done" } : m)),
        );
      }
    }
  }

  async function streamText(content: string, initialDelay = 0) {
    if (initialDelay > 0) await sleep(initialDelay);
    setMessages((prev) => [...prev, { kind: "text", role: "assistant", content: "" }]);

    // Simulate token-by-token streaming so the demo feels live.
    const chunks = chunkBySentence(content, 4);
    for (const chunk of chunks) {
      await sleep(25 + Math.floor(Math.random() * 20));
      setMessages((prev) => {
        const copy = [...prev];
        const last = copy[copy.length - 1];
        if (last && last.kind === "text" && last.role === "assistant") {
          copy[copy.length - 1] = { ...last, content: last.content + chunk };
        }
        return copy;
      });
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!input.trim() || isStreaming) return;
    const text = input.trim();
    setMessages((prev) => [...prev, { kind: "text", role: "user", content: text }]);
    setInput("");
    setIsStreaming(true);

    const scenario = SCENARIOS.find((s) => s.match(text));
    if (scenario) {
      await runScript(scenario.script);
    } else {
      await streamText(FALLBACK_REPLY, 300);
    }
    setIsStreaming(false);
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
                demo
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

          <div className="border-b px-4 py-2">
            <div className="text-muted-foreground flex items-center gap-2 text-xs">
              <Sparkles className="size-3" />
              Pre-recorded responses. Sign up to chat with Claude live.
            </div>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-auto px-4 py-4">
            {messages.length === 0 && (
              <div className="text-muted-foreground space-y-3 text-sm">
                <p>Try one of these to see what the agent can do:</p>
                <ul className="list-disc space-y-1 pl-5 text-xs">
                  <li>What&apos;s in due diligence right now?</li>
                  <li>Tell me about Solstice Therapeutics, read the deck.</li>
                  <li>Add a comment on Nodal AI to schedule a team call.</li>
                  <li>Move Cypher Health to negotiating.</li>
                  <li>What happened this week?</li>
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
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 border-t p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Try: what's in due diligence?"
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
  if (name === "list_deals_by_stage") return String(input.stage ?? "");
  if (name === "get_deal" || name === "get_contact")
    return String(input.deal_id ?? input.contact_id ?? "");
  if (name === "recent_activity") return input.days ? `last ${input.days}d` : "last week";
  if (name === "add_comment") return `on ${input.deal_id}`;
  if (name === "update_deal_stage") return `${input.deal_id} → ${input.stage}`;
  if (name === "read_pdf") return String(input.file_id ?? "");
  return "";
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Chunk a string into ~N-character pieces, respecting word boundaries where
 * possible, so we can fake a streaming-from-the-model effect.
 */
function chunkBySentence(text: string, minChunkLen: number): string[] {
  const chunks: string[] = [];
  let buf = "";
  for (const char of text) {
    buf += char;
    if (buf.length >= minChunkLen && /[\s.,!?\n]/.test(char)) {
      chunks.push(buf);
      buf = "";
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}
