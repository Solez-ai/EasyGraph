// /src/lib/services/TransformService.ts
// Non-destructive data transformation engine with simple undo/redo.
// This exists to filter/sort/rename/cast data without mutating the original dataset.
// RELEVANT FILES: src/components/data/DataGrid.tsx, src/lib/services/ParseService.ts, src/app/project/[id]/page.tsx
export type Row = Record<string, unknown>;

export type TransformOperation =
  | { type: "filter"; column: string; op: "==" | "!=" | ">" | "<" | ">=" | "<=" | "contains"; value: unknown }
  | { type: "sort"; column: string; direction: "asc" | "desc" }
  | { type: "rename"; from: string; to: string }
  | { type: "cast"; column: string; to: "string" | "number" | "date" | "boolean" }
  | { type: "computed"; column: string; expr: (row: Row) => unknown };

export class TransformEngine {
  private readonly original: Row[];
  private readonly history: TransformOperation[] = [];
  private readonly redoStack: TransformOperation[] = [];
  private readonly maxHistory = 50;

  constructor(rows: Row[]) {
    this.original = rows;
  }

  apply(op: TransformOperation): void {
    this.history.push(op);
    if (this.history.length > this.maxHistory) this.history.shift();
    this.redoStack.length = 0;
  }

  undo(): void {
    const op = this.history.pop();
    if (op) this.redoStack.push(op);
  }

  redo(): void {
    const op = this.redoStack.pop();
    if (op) this.history.push(op);
  }

  clear(): void {
    this.history.length = 0;
    this.redoStack.length = 0;
  }

  getOperations(): TransformOperation[] {
    return [...this.history];
  }

  getRows(): Row[] {
    let rows = [...this.original];
    for (const op of this.history) {
      rows = applyOp(rows, op);
    }
    return rows;
  }
}

function applyOp(rows: Row[], op: TransformOperation): Row[] {
  switch (op.type) {
    case "filter":
      return rows.filter((r) => compare(r[op.column], op.op, op.value));
    case "sort":
      return [...rows].sort((a, b) => {
        const av = a[op.column];
        const bv = b[op.column];
        const cmp = compareValues(av, bv);
        return op.direction === "asc" ? cmp : -cmp;
      });
    case "rename":
      return rows.map((r) => {
        if (!(op.from in r)) return r;
        const { [op.from]: fromVal, ...rest } = r;
        return { ...rest, [op.to]: fromVal };
      });
    case "cast":
      return rows.map((r) => {
        return { ...r, [op.column]: castValue(r[op.column], op.to) };
      });
    case "computed":
      return rows.map((r) => ({ ...r, [op.column]: op.expr(r) }));
  }
}

function compare(a: unknown, op: TransformOperation & { type: "filter" }["op"], b: unknown): boolean {
  switch (op) {
    case "==":
      return normalize(a) === normalize(b);
    case "!=":
      return normalize(a) !== normalize(b);
    case ">":
      return toNumber(a) > toNumber(b);
    case "<":
      return toNumber(a) < toNumber(b);
    case ">=":
      return toNumber(a) >= toNumber(b);
    case "<=":
      return toNumber(a) <= toNumber(b);
    case "contains":
      return String(a ?? "").toLowerCase().includes(String(b ?? "").toLowerCase());
  }
}

function compareValues(a: unknown, b: unknown): number {
  const na = toNumberLoose(a);
  const nb = toNumberLoose(b);
  if (isFinite(na) && isFinite(nb)) return na - nb;
  const sa = String(a ?? "");
  const sb = String(b ?? "");
  return sa.localeCompare(sb);
}

function castValue(v: unknown, to: "string" | "number" | "date" | "boolean"): unknown {
  switch (to) {
    case "string":
      return v == null ? "" : String(v);
    case "number": {
      const n = toNumberLoose(v);
      return Number.isNaN(n) ? null : n;
    }
    case "date": {
      const t = typeof v === "number" ? v : Date.parse(String(v ?? ""));
      return Number.isNaN(t) ? null : new Date(t);
    }
    case "boolean": {
      if (typeof v === "boolean") return v;
      const s = String(v ?? "").toLowerCase();
      if (s === "true" || s === "yes" || s === "1" || s === "on") return true;
      if (s === "false" || s === "no" || s === "0" || s === "off") return false;
      return null;
    }
  }
}

function normalize(v: unknown): unknown {
  if (v instanceof Date) return v.getTime();
  return v;
}

function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (v instanceof Date) return v.getTime();
  const n = Number(v);
  return Number.isNaN(n) ? -Infinity : n;
}

function toNumberLoose(v: unknown): number {
  if (typeof v === "number") return v;
  if (v instanceof Date) return v.getTime();
  const s = String(v ?? "").replace(/[$,%\s]/g, "");
  const n = Number(s);
  return n;
}


