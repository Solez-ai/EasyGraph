// /src/components/ai/AIChat.tsx
// Sidebar chat UI to request incremental chart changes via AI.
// This exists to enable natural-language editing of chart configuration.
// RELEVANT FILES: src/lib/services/GeminiClient.ts, src/components/chart/ChartCanvas.tsx
"use client";

import { useState } from "react";

type Message = { role: "user" | "assistant"; text: string };

export default function AIChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");

  async function send() {
    const text = input.trim();
    if (!text) return;
    setInput("");
    const next = [...messages, { role: "user", text } as Message];
    setMessages(next);
    // TODO: Call Gemini to transform config; for now, stub a confirmation
    setTimeout(() => {
      setMessages((m) => [...m, { role: "assistant", text: `Applied: ${text}` }]);
    }, 300);
  }

  return (
    <div className="flex h-full flex-col rounded-md border border-zinc-200 dark:border-zinc-800">
      <div className="flex-1 space-y-2 overflow-auto p-3">
        {messages.length === 0 && (
          <div className="text-xs text-zinc-500">
            Try: “Make the bars blue”, “Add a trend line”, or “Increase font sizes”.
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`text-sm ${m.role === "user" ? "text-zinc-100" : "text-zinc-400"}`}>
            <span className="mr-1 rounded bg-zinc-800 px-1.5 py-0.5 text-xs uppercase text-zinc-200">
              {m.role}
            </span>
            {m.text}
          </div>
        ))}
      </div>
      <div className="border-t border-zinc-200 p-2 dark:border-zinc-800">
        <div className="flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask to modify the chart…"
            onKeyDown={(e) => e.key === "Enter" && send()}
            className="h-9 flex-1 rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-600"
          />
          <button
            type="button"
            onClick={send}
            className="h-9 rounded-md bg-blue-600 px-3 text-sm text-white hover:bg-blue-700"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}


