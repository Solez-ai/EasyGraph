// /src/lib/services/SuggestionEngine.ts
// Rule-based chart suggestion fallback when AI is unavailable or low confidence.
// This exists to ensure users can proceed without external AI calls.
// RELEVANT FILES: src/lib/utils/inference.ts, src/lib/services/GeminiClient.ts, src/app/project/[id]/page.tsx
import type { ColumnProfile } from "@/lib/utils/inference";
import type { ChartConfig } from "./GeminiClient";

export function suggestChart(
  columns: Record<string, ColumnProfile>
): ChartConfig {
  const cols = Object.values(columns);
  const dateCols = cols.filter((c) => c.type === "date").map((c) => c.name);
  const numCols = cols.filter((c) => c.type === "number").map((c) => c.name);
  const catCols = cols
    .filter((c) => c.type === "categorical" || c.type === "string" || c.type === "boolean")
    .map((c) => c.name);

  // Heuristics:
  // 1) Date + numeric => line
  if (dateCols.length && numCols.length) {
    return {
      type: "line",
      mappings: { x: dateCols[0], y: numCols[0], color: numCols[1] ? numCols[1] : undefined },
      options: { curve: "linear" },
      explanation: "Time series detected; recommended a line chart.",
    };
  }
  // 2) Categorical + numeric => bar
  if (catCols.length && numCols.length) {
    return {
      type: "bar",
      mappings: { x: catCols[0], y: numCols[0], color: catCols[1] },
      options: { orientation: "vertical" },
      explanation: "Categorical vs numeric detected; recommended a bar chart.",
    };
  }
  // 3) Two+ numeric => scatter
  if (numCols.length >= 2) {
    return {
      type: "scatter",
      mappings: { x: numCols[0], y: numCols[1], color: catCols[0] },
      options: { pointSize: 4 },
      explanation: "Two numeric dimensions detected; recommended a scatter plot.",
    };
  }
  // 4) Single numeric => histogram
  if (numCols.length === 1) {
    return {
      type: "histogram",
      mappings: { x: numCols[0] },
      options: { bins: "auto" },
      explanation: "Single numeric column detected; recommended a histogram.",
    };
  }
  // 5) Fallback: pie for small categorical sets
  if (catCols.length) {
    return {
      type: "pie",
      mappings: { x: catCols[0] },
      options: {},
      explanation: "Categorical data detected; showing pie as a simple fallback.",
    };
  }
  // Default minimal config
  return {
    type: "bar",
    mappings: {},
    options: {},
    explanation: "Default suggestion.",
  };
}


