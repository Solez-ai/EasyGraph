// /src/components/chart/ChartCanvas.tsx
// React wrapper for D3 renderers with responsive SVG and a basic toolbar.
// This exists to manage lifecycle and reuse a common SVG container across charts.
// RELEVANT FILES: src/lib/services/GeminiClient.ts, src/lib/services/SuggestionEngine.ts, src/components/chart/renderers/index.ts
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import type { ChartConfig } from "@/lib/services/GeminiClient";
import { getRenderer } from "./renderers";
import { ImageExport } from "@/lib/services/ImageExport";

type Props = {
  data: Array<Record<string, unknown>>;
  config: ChartConfig;
  width?: number;
  height?: number;
};

export default function ChartCanvas({ data, config, width = 900, height = 520 }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [viewBox, setViewBox] = useState<[number, number, number, number]>([0, 0, width, height]);

  const renderer = useMemo(() => getRenderer(config.type), [config.type]);

  useEffect(() => {
    if (!svgRef.current) return;
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // clear
    const cleanup = renderer?.(svg, data, config, { width, height }) ?? undefined;
    return () => {
      try {
        cleanup?.();
      } catch {
        // ignore
      }
    };
  }, [renderer, data, config, width, height]);

  return (
    <div ref={containerRef} className="relative w-full overflow-hidden rounded-md border border-zinc-200 dark:border-zinc-800">
      <div className="absolute right-2 top-2 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setViewBox([0, 0, width, height])}
          className="rounded-md border border-zinc-300 bg-white/80 px-2 py-1 text-xs hover:bg-white dark:border-zinc-700 dark:bg-black/60"
        >
          Reset view
        </button>
        <button
          type="button"
          onClick={() => svgRef.current && ImageExport.downloadPNG(svgRef.current)}
          className="rounded-md border border-zinc-300 bg-white/80 px-2 py-1 text-xs hover:bg-white dark:border-zinc-700 dark:bg-black/60"
        >
          PNG
        </button>
        <button
          type="button"
          onClick={() => svgRef.current && ImageExport.downloadSVG(svgRef.current)}
          className="rounded-md border border-zinc-300 bg-white/80 px-2 py-1 text-xs hover:bg-white dark:border-zinc-700 dark:bg-black/60"
        >
          SVG
        </button>
      </div>
      <svg
        ref={svgRef}
        viewBox={viewBox.join(" ")}
        width="100%"
        height={height}
        className="bg-white dark:bg-zinc-900"
        role="img"
        aria-label="Chart visualization"
      />
    </div>
  );
}


