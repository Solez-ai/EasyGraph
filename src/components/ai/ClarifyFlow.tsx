// /src/components/ai/ClarifyFlow.tsx
// Stepped UI to resolve AI clarifying questions before generating a chart.
// This exists to collect disambiguation needed for confident chart suggestions.
// RELEVANT FILES: src/lib/services/GeminiClient.ts, src/components/ai/AIPrompt.tsx, src/app/project/[id]/page.tsx
"use client";

import { useMemo, useState } from "react";
import type { ClarifyingQuestion } from "@/lib/services/GeminiClient";

type Props = {
  questions: ClarifyingQuestion[];
  onSubmit: (answers: Record<string, unknown>) => void;
};

export default function ClarifyFlow({ questions, onSubmit }: Props) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const q = questions[idx];
  const total = questions.length;
  const canNext = useMemo(() => {
    if (!q) return false;
    if (!q.required) return true;
    return answers[q.id] != null && answers[q.id] !== "";
  }, [q, answers]);

  if (!questions.length) return null;

  return (
    <div className="space-y-4 rounded-md border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="text-sm">
        Question {idx + 1} of {total}
      </div>
      <div className="space-y-2">
        <div className="text-base">{q.text}</div>
        {q.why && <div className="text-xs text-zinc-500">{q.why}</div>}
        <QuestionControl
          q={q}
          value={answers[q.id]}
          onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
          disabled={idx === 0}
        >
          Previous
        </button>
        {idx < total - 1 ? (
          <button
            type="button"
            onClick={() => canNext && setIdx((i) => Math.min(total - 1, i + 1))}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            disabled={!canNext}
          >
            Next
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSubmit(answers)}
            className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
            disabled={!canNext}
          >
            Generate Chart
          </button>
        )}
      </div>
    </div>
  );
}

function QuestionControl({
  q,
  value,
  onChange,
}: {
  q: ClarifyingQuestion;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  if (q.kind === "multiple-choice" && q.choices?.length) {
    return (
      <div className="flex flex-wrap gap-2">
        {q.choices.map((c) => {
          const active = value === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              className={`rounded-full border px-3 py-1 text-xs ${
                active
                  ? "border-blue-600 text-blue-600"
                  : "border-zinc-300 dark:border-zinc-700"
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>
    );
  }
  if (q.kind === "boolean") {
    return (
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1 text-sm">
          <input
            type="radio"
            checked={value === true}
            onChange={() => onChange(true)}
          />
          Yes
        </label>
        <label className="flex items-center gap-1 text-sm">
          <input
            type="radio"
            checked={value === false}
            onChange={() => onChange(false)}
          />
          No
        </label>
      </div>
    );
  }
  // text
  return (
    <input
      type="text"
      value={String(value ?? "")}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none placeholder:text-zinc-400 focus:border-zinc-400 dark:border-zinc-700 dark:bg-zinc-900 dark:focus:border-zinc-600"
    />
  );
}


