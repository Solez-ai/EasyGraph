// /src/lib/utils/inference.ts
// Column type inference, PII masking, and representative sample selection.
// This exists to prepare metadata for AI prompts and visualization defaults.
// RELEVANT FILES: src/lib/services/ParseService.ts, src/app/project/[id]/page.tsx, src/lib/services/SuggestionEngine.ts
export type InferredType = "string" | "number" | "date" | "boolean" | "categorical";

export type ColumnProfile = {
  name: string;
  type: InferredType;
  confidence: number; // 0..1
  uniqueCount: number;
  nullCount: number;
  sampleValues: unknown[];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const PHONE_RE = /(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?\d{3}[-.\s]?\d{4}/;
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/;
const CC_RE = /\b(?:\d[ -]*?){13,19}\b/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?)?$/;

export function inferColumnTypes(
  rows: Array<Record<string, unknown>>,
  maxSample = 1000
): Record<string, ColumnProfile> {
  const profiles: Record<string, ColumnProfile> = {};
  const columns = new Set<string>();
  rows.forEach((r) => Object.keys(r).forEach((k) => columns.add(k)));
  for (const col of columns) {
    const values: unknown[] = [];
    let nullCount = 0;
    for (let i = 0; i < rows.length && values.length < maxSample; i++) {
      const v = rows[i][col];
      if (v == null || v === "") {
        nullCount++;
      } else {
        values.push(v);
      }
    }
    const unique = new Set(values.map(normalizeForUnique));
    const uniqueCount = unique.size;
    const scores = {
      number: scoreNumber(values),
      date: scoreDate(values),
      boolean: scoreBoolean(values),
      string: 0.5, // baseline
    };
    // categorical if low unique ratio and not strong number/date
    const uniqueRatio = values.length ? uniqueCount / values.length : 1;
    const categoricalCandidate = uniqueRatio <= 0.3 ? 0.7 : 0.0;
    const bestType = pickBestType(scores, categoricalCandidate);
    const confidence =
      bestType === "categorical" ? categoricalCandidate : scores[bestType as keyof typeof scores];
    profiles[col] = {
      name: col,
      type: bestType,
      confidence: clamp(confidence, 0, 1),
      uniqueCount,
      nullCount,
      sampleValues: values.slice(0, 5),
    };
  }
  return profiles;
}

export function selectSampleRows<T extends Record<string, unknown>>(
  rows: T[],
  max = 20
): T[] {
  if (rows.length <= max) return rows;
  // Pick head, tail, and evenly spaced middle samples for diversity.
  const result: T[] = [];
  const headCount = Math.min(5, Math.floor(max / 3));
  const tailCount = Math.min(5, Math.floor(max / 3));
  const middleCount = max - headCount - tailCount;
  for (let i = 0; i < headCount; i++) result.push(rows[i]);
  const step = Math.floor((rows.length - headCount - tailCount) / middleCount);
  for (let i = headCount; i < rows.length - tailCount && result.length < headCount + middleCount; i += step) {
    result.push(rows[i]);
  }
  for (let i = rows.length - tailCount; i < rows.length; i++) result.push(rows[i]);
  return result.slice(0, max);
}

export function maskPIIInRow(row: Record<string, unknown>): Record<string, unknown> {
  const masked: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    masked[k] = maskValue(v);
  }
  return masked;
}

export function maskPIIInRows<T extends Record<string, unknown>>(rows: T[]): T[] {
  return rows.map((r) => maskPIIInRow(r) as T);
}

function maskValue(value: unknown): unknown {
  if (value == null) return value;
  if (typeof value === "string") {
    const s = value.trim();
    if (EMAIL_RE.test(s)) return "email@domain";
    if (SSN_RE.test(s)) return "XXX-XX-XXXX";
    if (CC_RE.test(s)) return "XXXX-XXXX-XXXX-XXXX";
    if (PHONE_RE.test(s)) return "XXX-XXX-XXXX";
    return s;
  }
  return value;
}

function normalizeForUnique(v: unknown): string {
  if (v == null) return "∅";
  if (v instanceof Date) return String(v.getTime());
  return String(v).toLowerCase();
}

function scoreNumber(values: unknown[]): number {
  if (!values.length) return 0;
  let ok = 0;
  for (const v of values) {
    if (typeof v === "number" && isFinite(v)) ok++;
    else if (typeof v === "string") {
      const s = v.replace(/[$,%\s]/g, "");
      const n = Number(s);
      if (!Number.isNaN(n) && isFinite(n)) ok++;
    }
  }
  return ok / values.length;
}

function scoreDate(values: unknown[]): number {
  if (!values.length) return 0;
  let ok = 0;
  for (const v of values) {
    if (v instanceof Date && !Number.isNaN(v.getTime())) ok++;
    else if (typeof v === "string") {
      if (ISO_DATE_RE.test(v)) ok++;
      else {
        const n = Date.parse(v);
        if (!Number.isNaN(n)) ok++;
      }
    } else if (typeof v === "number") {
      // Unix epoch or ms range heuristic
      if (v > 10_000_000 && v < 4_102_444_800_000) ok++;
    }
  }
  return ok / values.length;
}

function scoreBoolean(values: unknown[]): number {
  if (!values.length) return 0;
  let ok = 0;
  for (const v of values) {
    if (typeof v === "boolean") ok++;
    else if (typeof v === "string") {
      const s = v.toLowerCase();
      if (s === "true" || s === "false" || s === "yes" || s === "no" || s === "1" || s === "0" || s === "on" || s === "off")
        ok++;
    } else if (typeof v === "number") {
      if (v === 0 || v === 1) ok++;
    }
  }
  return ok / values.length;
}

function pickBestType(
  scores: { number: number; date: number; boolean: number; string: number },
  categoricalCandidate: number
): InferredType {
  const entries: Array<{ type: InferredType; score: number }> = [
    { type: "number", score: scores.number },
    { type: "date", score: scores.date },
    { type: "boolean", score: scores.boolean },
    { type: "string", score: scores.string },
  ];
  entries.sort((a, b) => b.score - a.score);
  const best = entries[0];
  if (categoricalCandidate >= 0.7 && best.type === "string") return "categorical";
  return best.type;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}


