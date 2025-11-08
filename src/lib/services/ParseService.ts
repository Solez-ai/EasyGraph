// /src/lib/services/ParseService.ts
// Multi-format parser for CSV, JSON, YAML, XML with normalization to rows of objects.
// This exists to ingest user data reliably across common formats.
// RELEVANT FILES: src/components/upload/UploadDropzone.tsx, src/lib/utils/inference.ts, src/app/project/[id]/page.tsx
import Papa from "papaparse";
import yaml from "js-yaml";

export type ParseFormat = "csv" | "json" | "yaml" | "xml";
export type ParseProgress =
  | "uploading"
  | "parsing"
  | "detecting"
  | "validating";

export type ParseResult = {
  rows: Array<Record<string, unknown>>;
  columns: string[];
  meta: {
    format: ParseFormat;
    rowCount: number;
    columnCount: number;
    errors?: string[];
  };
};

export type ProgressCallback = (stage: ParseProgress) => void;

function guessFormatByName(name: string): ParseFormat | null {
  const lower = name.toLowerCase();
  if (lower.endsWith(".csv")) return "csv";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".yaml") || lower.endsWith(".yml")) return "yaml";
  if (lower.endsWith(".xml")) return "xml";
  return null;
}

function toArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  return [value];
}

export const ParseService = {
  async parseFile(file: File, onProgress?: ProgressCallback): Promise<ParseResult> {
    const fmt = guessFormatByName(file.name);
    if (!fmt) {
      throw new Error("Unsupported file type. Please upload CSV, JSON, YAML, or XML.");
    }
    onProgress?.("parsing");
    const text = await file.text();
    return this.parseText(text, fmt, onProgress);
  },

  async parseText(
    text: string,
    format: ParseFormat,
    onProgress?: ProgressCallback
  ): Promise<ParseResult> {
    onProgress?.("parsing");
    switch (format) {
      case "csv":
        return parseCsv(text, onProgress);
      case "json":
        return parseJson(text, onProgress);
      case "yaml":
        return parseYaml(text, onProgress);
      case "xml":
        return parseXml(text, onProgress);
    }
  },
};

function normalizeRows(rows: unknown[]): Array<Record<string, unknown>> {
  // Accept: array of objects or array of scalars; convert scalars into { value: scalar }
  return rows.map((r) => {
    if (r && typeof r === "object" && !Array.isArray(r)) {
      return r as Record<string, unknown>;
    }
    return { value: r as unknown };
  });
}

function collectColumns(rows: Array<Record<string, unknown>>): string[] {
  const set = new Set<string>();
  for (const r of rows) {
    Object.keys(r).forEach((k) => set.add(k));
    if (set.size > 2000) break; // guardrail
  }
  return Array.from(set);
}

async function parseCsv(text: string, onProgress?: ProgressCallback): Promise<ParseResult> {
  onProgress?.("detecting");
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    dynamicTyping: true,
    skipEmptyLines: true,
    delimiter: "", // auto-detect
  });
  onProgress?.("validating");
  if (result.errors?.length) {
    const errs = result.errors.slice(0, 3).map((e) => e.message);
    return {
      rows: result.data ?? [],
      columns: collectColumns(result.data ?? []),
      meta: {
        format: "csv",
        rowCount: result.data?.length ?? 0,
        columnCount: result.data?.length ? Object.keys(result.data[0]).length : 0,
        errors: errs,
      },
    };
  }
  const rows = result.data ?? [];
  return {
    rows,
    columns: collectColumns(rows),
    meta: {
      format: "csv",
      rowCount: rows.length,
      columnCount: rows.length ? Object.keys(rows[0]).length : 0,
    },
  };
}

async function parseJson(text: string, onProgress?: ProgressCallback): Promise<ParseResult> {
  onProgress?.("detecting");
  let obj: unknown;
  try {
    obj = JSON.parse(text);
  } catch (e) {
    throw new Error("Invalid JSON.");
  }
  const arr = toArray(obj);
  const rows = normalizeRows(arr);
  onProgress?.("validating");
  return {
    rows,
    columns: collectColumns(rows),
    meta: {
      format: "json",
      rowCount: rows.length,
      columnCount: rows.length ? Object.keys(rows[0]).length : 0,
    },
  };
}

async function parseYaml(text: string, onProgress?: ProgressCallback): Promise<ParseResult> {
  onProgress?.("detecting");
  let obj: unknown;
  try {
    obj = yaml.load(text);
  } catch {
    throw new Error("Invalid YAML.");
  }
  const arr = toArray(obj);
  const rows = normalizeRows(arr);
  onProgress?.("validating");
  return {
    rows,
    columns: collectColumns(rows),
    meta: {
      format: "yaml",
      rowCount: rows.length,
      columnCount: rows.length ? Object.keys(rows[0]).length : 0,
    },
  };
}

async function parseXml(text: string, onProgress?: ProgressCallback): Promise<ParseResult> {
  onProgress?.("detecting");
  const parser = new DOMParser();
  const xml = parser.parseFromString(text, "application/xml");
  const parserError = xml.querySelector("parsererror");
  if (parserError) throw new Error("Invalid XML.");

  // Heuristic: choose the deepest repeating elements as rows
  const allElems = Array.from(xml.getElementsByTagName("*"));
  const tagCounts = new Map<string, number>();
  for (const el of allElems) {
    const t = el.tagName;
    tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  }
  // Pick a tag that appears many times (excluding root)
  const candidates = Array.from(tagCounts.entries())
    .filter(([name, count]) => name !== xml.documentElement.tagName && count > 1)
    .sort((a, b) => b[1] - a[1]);
  const rowTag = candidates[0]?.[0] ?? xml.documentElement.tagName;
  const nodes = Array.from(xml.getElementsByTagName(rowTag));

  const rows = nodes.map((node) => {
    const obj: Record<string, unknown> = {};
    // attributes
    for (const attr of Array.from(node.attributes ?? [])) {
      obj[attr.name] = attr.value;
    }
    // direct children text content
    for (const child of Array.from(node.children)) {
      const key = child.tagName;
      const value = child.textContent?.trim() ?? "";
      if (obj[key] == null) obj[key] = value;
      else if (Array.isArray(obj[key])) (obj[key] as unknown[]).push(value);
      else obj[key] = [obj[key], value];
    }
    if (!Object.keys(obj).length) {
      obj["value"] = node.textContent?.trim() ?? "";
    }
    return obj;
  });
  onProgress?.("validating");
  return {
    rows,
    columns: collectColumns(rows),
    meta: {
      format: "xml",
      rowCount: rows.length,
      columnCount: rows.length ? Object.keys(rows[0]).length : 0,
    },
  };
}


