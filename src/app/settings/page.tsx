// /src/app/settings/page.tsx
// Settings page where users manage Gemini key, theme, and storage.
// This exists as a dedicated route for configuration and privacy controls.
// RELEVANT FILES: src/lib/state/ThemeProvider.tsx, src/lib/services/StorageManager.ts, src/app/layout.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { useTheme } from "@/lib/state/ThemeProvider";
import { StorageManager } from "@/lib/services/StorageManager";

const API_KEY_STORAGE = "eg_v1_apiKey";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [apiKey, setApiKey] = useState("");
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [usage, setUsage] = useState<{ quota: number | null; usage: number | null }>({
    quota: null,
    usage: null,
  });

  useEffect(() => {
    // Load existing API key (masked), storage usage.
    (async () => {
      try {
        const key = await StorageManager.get<string>(API_KEY_STORAGE);
        if (key) setApiKey(maskKey(key));
      } catch {
        // ignore
      }
      const stats = await StorageManager.getUsageStats();
      setUsage(stats);
    })();
  }, []);

  const usageText = useMemo(() => {
    if (usage.quota == null || usage.usage == null) return "Storage: unknown";
    const usedMb = (usage.usage / (1024 * 1024)).toFixed(1);
    const quotaMb = (usage.quota / (1024 * 1024)).toFixed(1);
    return `Storage: ${usedMb} MB of ${quotaMb} MB`;
  }, [usage]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Theme</h2>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setTheme("light")}
            className={`rounded-md border px-3 py-1.5 text-sm ${
              theme === "light"
                ? "border-blue-600 text-blue-600"
                : "border-zinc-300 dark:border-zinc-700"
            }`}
          >
            Light
          </button>
          <button
            onClick={() => setTheme("dark")}
            className={`rounded-md border px-3 py-1.5 text-sm ${
              theme === "dark"
                ? "border-blue-600 text-blue-600"
                : "border-zinc-300 dark:border-zinc-700"
            }`}
          >
            Dark
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Gemini API Key</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Your key is encrypted and stored only in your browser. You can change it at any time.
        </p>
        <div className="flex max-w-lg items-center gap-3">
          <input
            type="password"
            placeholder="Enter Gemini API key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-600"
          />
          <button
            onClick={async () => {
              setSaved("saving");
              try {
                // If user pasted a masked value, skip saving.
                const val = isMasked(apiKey) ? await StorageManager.get<string>(API_KEY_STORAGE) : apiKey;
                if (!val) {
                  setSaved("error");
                  return;
                }
                await StorageManager.set(API_KEY_STORAGE, val, { encrypt: true });
                setApiKey(maskKey(val));
                setSaved("saved");
                setTimeout(() => setSaved("idle"), 1500);
              } catch {
                setSaved("error");
              }
            }}
            className="h-10 rounded-md bg-blue-600 px-4 text-sm text-white hover:bg-blue-700"
          >
            {saved === "saving" ? "Saving…" : "Save"}
          </button>
          <button
            onClick={async () => {
              await StorageManager.remove(API_KEY_STORAGE);
              setApiKey("");
            }}
            className="h-10 rounded-md border border-zinc-300 px-4 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Clear
          </button>
        </div>
        {saved === "saved" && (
          <div className="text-sm text-green-600 dark:text-green-500">Saved.</div>
        )}
        {saved === "error" && (
          <div className="text-sm text-red-600 dark:text-red-500">Failed to save key.</div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-medium">Storage</h2>
        <div className="text-sm">{usageText}</div>
        <div className="flex items-center gap-3">
          <button
            onClick={async () => {
              const ok = window.confirm(
                "This will remove EasyGraph data from this browser. Continue?"
              );
              if (!ok) return;
              await StorageManager.clear();
              const stats = await StorageManager.getUsageStats();
              setUsage(stats);
            }}
            className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:border-red-700/40 dark:hover:bg-red-900/20"
          >
            Clear All Data
          </button>
        </div>
      </section>
    </div>
  );
}

function maskKey(key: string): string {
  if (key.length <= 8) return "••••";
  return `${key.slice(0, 4)}${"•".repeat(Math.max(4, key.length - 8))}${key.slice(-4)}`;
}

function isMasked(val: string): boolean {
  return val.includes("•");
}


