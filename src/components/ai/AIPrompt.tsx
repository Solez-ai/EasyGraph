// /src/components/ai/AIPrompt.tsx
// Prompt composer with dynamic chips and advanced options for chart suggestions.
// This exists to collect user intent and constraints for the Gemini client.
// RELEVANT FILES: src/lib/utils/inference.ts, src/lib/services/GeminiClient.ts, src/app/project/[id]/page.tsx
"use client";

import { useMemo, useState } from "react";
import type { ColumnProfile } from "@/lib/utils/inference";

type PreferredType =
  | "bar"
  | "grouped-bar"
  | "stacked-bar"
  | "line"
  | "scatter"
  | "pie"
  | "histogram";

type StylePref = "minimal" | "colorful" | "professional" | "playful";
type Audience = "executive" | "technical" | "public" | "academic";

type Props = {
  columns?: Record<string, ColumnProfile>;
  onSubmit?: (payload: {
    prompt: string;
    preferredTypes: PreferredType[];
    style: StylePref;
    audience: Audience;
  }) => void;
};

export default function AIPrompt({ columns, onSubmit }: Props) {
  const [prompt, setPrompt] = useState("");
  const [preferred, setPreferred] = useState<PreferredType[]>([]);
  const [style, setStyle] = useState<StylePref>("professional");
  const [audience, setAudience] = useState<Audience>("executive");

  const chips = useMemo(() => buildChips(columns), [columns]);

  return (
    <div className="space-y-3 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
      <input
        type="text"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Describe the chart you want to create…"
        className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-600"
      />
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setPrompt((p) => (p ? `${p} ${c}` : c))}
              className="rounded-full border border-zinc-300 px-3 py-1 text-xs hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <details className="group">
        <summary className="cursor-pointer text-sm text-zinc-700 dark:text-zinc-300">
          Advanced Options
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-2">
            <div className="text-xs uppercase text-zinc-500">Preferred types</div>
            <ChipMultiSelect<PreferredType>
              options={["bar", "grouped-bar", "stacked-bar", "line", "scatter", "pie", "histogram"]}
              value={preferred}
              onChange={setPreferred}
            />
          </div>
          <div className="space-y-2">
            <div className="text-xs uppercase text-zinc-500">Style</div>
            <ChipSingleSelect<StylePref>
              options={["minimal", "colorful", "professional", "playful"]}
              value={style}
              onChange={setStyle}
            />
          </div>
          <div className="space-y-2">
            <div className="text-xs uppercase text-zinc-500">Audience</div>
            <ChipSingleSelect<Audience>
              options={["executive", "technical", "public", "academic"]}
              value={audience}
              onChange={setAudience}
            />
          </div>
        </div>
      </details>
      <div>
        <button
          type="button"
          onClick={() => onSubmit?.({ prompt, preferredTypes: preferred, style, audience })}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
        >
          Generate
        </button>
      </div>
    </div>
  );
}

function buildChips(columns?: Record<string, ColumnProfile>): string[] {
  if (!columns) return [];
  const hasDate = Object.values(columns).some((c) => c.type === "date");
  const numerics = Object.values(columns)
    .filter((c) => c.type === "number")
    .map((c) => c.name);
  const cats = Object.values(columns)
    .filter((c) => c.type === "categorical" || c.type === "string" || c.type === "boolean")
    .map((c) => c.name);
  const chips: string[] = [];
  if (hasDate && numerics.length) chips.push("Show trends over time");
  if (numerics.length && cats.length) chips.push(`Compare ${numerics[0]} by ${cats[0]}`);
  if (numerics.length) chips.push(`Show distribution of ${numerics[0]}`);
  return chips;
}

function ChipMultiSelect<T extends string>({
  options,
  value,
  onChange,
}: {
  options: T[];
  value: T[];
  onChange: (v: T[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value.includes(opt);
        return (
          <button
            key={opt}
            type="button"
            onClick={() =>
              onChange(active ? value.filter((v) => v !== opt) : [...value, opt])
            }
            className={`rounded-full border px-3 py-1 text-xs ${
              active
                ? "border-blue-600 text-blue-600"
                : "border-zinc-300 dark:border-zinc-700"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function ChipSingleSelect<T extends string>({
  options,
  value,
  onChange,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => {
        const active = value === opt;
        return (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={`rounded-full border px-3 py-1 text-xs ${
              active
                ? "border-blue-600 text-blue-600"
                : "border-zinc-300 dark:border-zinc-700"
            }`}
          >
            {opt}
          </button>
        );
      })}
    </div>
  );
}


