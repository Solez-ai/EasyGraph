// /src/components/chart/StylePanel.tsx
// Visual controls to tweak chart styling and layout; two-way bound to config.
// This exists to let non-coders refine the visualization without editing code.
// RELEVANT FILES: src/components/chart/ChartCanvas.tsx, src/lib/services/GeminiClient.ts
"use client";

import { useState } from "react";
import type { ChartConfig } from "@/lib/services/GeminiClient";

type Props = {
  value: ChartConfig;
  onChange: (cfg: ChartConfig) => void;
};

export default function StylePanel({ value, onChange }: Props) {
  const [accent, setAccent] = useState<string>(String(value.options?.accent ?? "#2563EB"));
  const [legend, setLegend] = useState<boolean>(Boolean(value.options?.legend ?? true));
  const [titleSize, setTitleSize] = useState<number>(Number(value.options?.titleSize ?? 24));

  return (
    <div className="space-y-3 rounded-md border border-zinc-200 p-4 text-sm dark:border-zinc-800">
      <div className="font-medium">Style</div>
      <div className="space-y-2">
        <label className="flex items-center justify-between gap-3">
          <span>Accent color</span>
          <input
            type="color"
            value={accent}
            onChange={(e) => {
              const v = e.target.value;
              setAccent(v);
              onChange({ ...value, options: { ...value.options, accent: v } });
            }}
            className="h-8 w-16"
          />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span>Show legend</span>
          <input
            type="checkbox"
            checked={legend}
            onChange={(e) => {
              const v = e.target.checked;
              setLegend(v);
              onChange({ ...value, options: { ...value.options, legend: v } });
            }}
          />
        </label>
        <label className="flex items-center justify-between gap-3">
          <span>Title size</span>
          <input
            type="number"
            min={12}
            max={48}
            value={titleSize}
            onChange={(e) => {
              const v = Number(e.target.value);
              setTitleSize(v);
              onChange({ ...value, options: { ...value.options, titleSize: v } });
            }}
            className="w-20 rounded-md border border-zinc-300 bg-white px-2 py-1 text-right outline-none dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>
      </div>
    </div>
  );
}


