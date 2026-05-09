"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquare, X, Send, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Message {
  role: "user" | "assistant";
  content: string;
}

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

    const userMessage: Message = { role: "user", content: input.trim() };
    const next = [...messages, userMessage];
    setMessages(next);
    setInput("");
    setIsStreaming(true);
    setError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next }),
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

      // Add an empty assistant message we'll keep appending into.
      setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setMessages((prev) => {
          const copy = [...prev];
          copy[copy.length - 1] = {
            role: "assistant",
            content: copy[copy.length - 1].content + chunk,
          };
          return copy;
        });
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
          <MessageSquare className="size-5" />
        </button>
      )}

      {open && (
        <div className="bg-card fixed right-6 bottom-6 z-50 flex h-[560px] w-[400px] flex-col rounded-xl border shadow-2xl">
          <header className="flex items-center justify-between border-b px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="size-4" />
              <h3 className="text-sm font-semibold">Caliber AI</h3>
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

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-auto px-4 py-4">
            {messages.length === 0 && (
              <div className="text-muted-foreground space-y-2 text-sm">
                <p>Ask anything about your pipeline. Try:</p>
                <ul className="list-disc space-y-1 pl-5">
                  <li>What deals are in due diligence?</li>
                  <li>Summarize the AI assessment for [deal name].</li>
                  <li>Which inbound deals match our thesis best?</li>
                </ul>
              </div>
            )}
            {messages.map((m, i) => (
              <ChatBubble key={i} message={m} />
            ))}
            {isStreaming && messages[messages.length - 1]?.role === "user" && (
              <ChatBubble message={{ role: "assistant", content: "…" }} />
            )}
            {error && <div className="text-destructive text-sm">{error}</div>}
          </div>

          <form onSubmit={handleSubmit} className="flex gap-2 border-t p-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about your pipeline…"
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

function ChatBubble({ message }: { message: Message }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 text-sm",
        message.role === "user" ? "items-end" : "items-start",
      )}
    >
      <div
        className={cn(
          "max-w-[85%] rounded-lg px-3 py-2 leading-relaxed whitespace-pre-wrap",
          message.role === "user"
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground",
        )}
      >
        {message.content || "…"}
      </div>
    </div>
  );
}
