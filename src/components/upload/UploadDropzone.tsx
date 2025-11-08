// /src/components/upload/UploadDropzone.tsx
// Large drag-and-drop zone and paste flow with basic progress UI.
// This exists to kick off parsing and project creation from user-provided data.
// RELEVANT FILES: src/app/new/page.tsx, src/lib/services/StorageManager.ts, src/app/project/[id]/page.tsx
"use client";

import { useCallback, useRef, useState } from "react";
import { ParseService, type ParseResult } from "@/lib/services/ParseService";

type Stage = "idle" | "uploading" | "parsing" | "detecting" | "validating" | "done" | "error";

export default function UploadDropzone({
  onParsed,
}: {
  onParsed?: (result: ParseResult) => void;
}) {
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Pick<ParseResult["meta"], "format" | "rowCount" | "columnCount"> | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const onFiles = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!isSupported(file.name)) {
      setError("This file type is not supported. Please upload CSV, JSON, YAML, or XML files.");
      return;
    }
    setError(null);
    try {
      setStage("uploading");
      const result = await ParseService.parseFile(file, (s) => setStage(s as Stage));
      setPreview({
        format: result.meta.format,
        rowCount: result.meta.rowCount,
        columnCount: result.meta.columnCount,
      });
      setStage("done");
      onParsed?.(result);
    } catch (e) {
      setStage("error");
      setError("Failed to process file.");
    }
  }, []);

  const onDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      await onFiles(e.dataTransfer?.files ?? null);
    },
    [onFiles]
  );

  const onBrowse = useCallback(() => {
    inputRef.current?.click();
  }, []);

  const [showPaste, setShowPaste] = useState(false);
  const [pasteValue, setPasteValue] = useState("");

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={onDrop}
        className="relative grid h-64 w-full place-items-center rounded-lg border-2 border-dashed border-zinc-300 bg-zinc-50 text-center transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
      >
        <div className="pointer-events-none absolute inset-0 rounded-lg" />
        <div className="space-y-2">
          <div className="text-3xl">☁️</div>
          <div className="text-sm">
            Drop your data file here <span className="text-zinc-400">or</span>{" "}
            <button
              type="button"
              onClick={onBrowse}
              className="pointer-events-auto underline decoration-dotted underline-offset-4"
            >
              click to browse
            </button>
          </div>
          <div className="text-xs text-zinc-500">
            Supported: CSV, JSON, YAML, XML
          </div>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.json,.yml,.yaml,.xml,text/csv,application/json,application/xml,text/xml"
          className="hidden"
          onChange={(e) => onFiles(e.currentTarget.files)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setShowPaste((v) => !v)}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Paste Data
        </button>
        <button
          type="button"
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Use Sample Dataset
        </button>
        <StageBadge stage={stage} />
      </div>

      {showPaste && (
        <div className="space-y-2">
          <textarea
            value={pasteValue}
            onChange={(e) => setPasteValue(e.target.value)}
            placeholder="Paste CSV or JSON here…"
            rows={8}
            className="w-full rounded-md border border-zinc-300 bg-white p-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-600"
          />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                if (!pasteValue.trim()) return;
                try {
                  setStage("parsing");
                  // Try to sniff JSON vs CSV quickly; use JSON first
                  let fmt: "json" | "csv" = "json";
                  const trimmed = pasteValue.trim();
                  if (!(trimmed.startsWith("{") || trimmed.startsWith("["))) {
                    fmt = "csv";
                  }
                  const result =
                    fmt === "json"
                      ? await ParseService.parseText(trimmed, "json", (s) => setStage(s as Stage))
                      : await ParseService.parseText(trimmed, "csv", (s) => setStage(s as Stage));
                  setPreview({
                    format: result.meta.format,
                    rowCount: result.meta.rowCount,
                    columnCount: result.meta.columnCount,
                  });
                  setStage("done");
                  onParsed?.(result);
                } catch {
                  setStage("error");
                  setError("Failed to process pasted data.");
                }
              }}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
            >
              Continue
            </button>
            <button
              type="button"
              onClick={() => setShowPaste(false)}
              className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {error && <div className="text-sm text-red-600 dark:text-red-500">{error}</div>}
      {preview && (
        <div className="text-xs text-zinc-600 dark:text-zinc-400">
          Parsed {preview.rowCount} rows · {preview.columnCount} columns ({preview.format.toUpperCase()})
        </div>
      )}
    </div>
  );
}

function isSupported(name: string): boolean {
  const lower = name.toLowerCase();
  return (
    lower.endsWith(".csv") ||
    lower.endsWith(".json") ||
    lower.endsWith(".yml") ||
    lower.endsWith(".yaml") ||
    lower.endsWith(".xml")
  );
}

function StageBadge({ stage }: { stage: Stage }) {
  const map: Record<Stage, string> = {
    idle: "Idle",
    uploading: "Uploading…",
    parsing: "Parsing…",
    detecting: "Detecting data types…",
    validating: "Validating…",
    done: "Ready",
    error: "Error",
  };
  const color =
    stage === "error"
      ? "text-red-700 bg-red-100 dark:bg-red-900/30 dark:text-red-300"
      : stage === "done"
      ? "text-green-700 bg-green-100 dark:bg-green-900/30 dark:text-green-300"
      : "text-zinc-700 bg-zinc-100 dark:bg-zinc-800 dark:text-zinc-300";
  return (
    <span className={`rounded-md px-2 py-1 text-xs ${color}`}>{map[stage]}</span>
  );
}

function wait(ms: number) {
  return new Promise((res) => setTimeout(res, ms));
}


