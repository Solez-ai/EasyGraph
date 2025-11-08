// /src/components/data/DataGrid.tsx
// Lightweight wrapper around Jspreadsheet CE with simple pagination controls.
// This exists to preview and edit parsed data before visualization.
// RELEVANT FILES: src/app/project/[id]/page.tsx, src/lib/services/ParseService.ts, src/lib/utils/inference.ts
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type DataGridProps = {
  rows: Array<Record<string, unknown>>;
  pageSize?: number;
  onChange?: (rows: Array<Record<string, unknown>>) => void;
};

export default function DataGrid({ rows, pageSize = 100, onChange }: DataGridProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const instanceRef = useRef<any>(null);
  const [visible, setVisible] = useState(pageSize);

  const pageRows = useMemo(() => rows.slice(0, visible), [rows, visible]);
  const columns = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => Object.keys(r).forEach((k) => set.add(k)));
    return Array.from(set);
  }, [rows]);

  useEffect(() => {
    let destroyed = false;
    (async () => {
      const jsp = await import("jspreadsheet-ce");
      if (!containerRef.current || destroyed) return;
      // Transform data to matrix (rows x columns)
      const data = pageRows.map((r) => columns.map((c) => toCellValue(r[c])));
      instanceRef.current = jsp.default(containerRef.current, {
        data,
        columns: columns.map((name) => ({ type: "text", title: name })),
        allowInsertRow: false,
        allowInsertColumn: false,
        allowDeleteRow: false,
        allowDeleteColumn: false,
        editable: true,
        onchange: (_el: any, _cell: any, _x: number, _y: number, value: any) => {
          // Update local copy and bubble up
          const flatIndex = _y; // row index in pageRows
          const colName = columns[_x];
          const updated = [...pageRows];
          updated[flatIndex] = { ...updated[flatIndex], [colName]: value };
          onChange?.(mergeEdits(rows, updated));
        },
      });
    })();
    return () => {
      destroyed = true;
      try {
        instanceRef.current?.destroy?.();
      } catch {
        // ignore
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns.join("|"), pageRows.length]); // re-init when structure changes

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        className="overflow-auto rounded-md border border-zinc-200 dark:border-zinc-800"
        aria-label="Data grid"
      />
      {visible < rows.length && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setVisible((v) => Math.min(v + pageSize, rows.length))}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          >
            Load More
          </button>
        </div>
      )}
    </div>
  );
}

function toCellValue(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function mergeEdits(
  original: Array<Record<string, unknown>>,
  updatedPage: Array<Record<string, unknown>>
): Array<Record<string, unknown>> {
  const result = [...original];
  for (let i = 0; i < updatedPage.length; i++) {
    result[i] = updatedPage[i];
  }
  return result;
}


