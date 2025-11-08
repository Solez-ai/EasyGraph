// /src/app/new/page.tsx
// Entry route to start a new chart via upload/paste flow (dropzone).
// This exists to give a focused starting point separate from dashboard.
// RELEVANT FILES: src/components/upload/UploadDropzone.tsx, src/app/layout.tsx, src/app/settings/page.tsx
"use client";
import UploadDropzone from "@/components/upload/UploadDropzone";
import AIPrompt from "@/components/ai/AIPrompt";
import ClarifyFlow from "@/components/ai/ClarifyFlow";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ParseResult } from "@/lib/services/ParseService";
import { inferColumnTypes, selectSampleRows, maskPIIInRows, type ColumnProfile } from "@/lib/utils/inference";
import { GeminiClient, type AIResponse } from "@/lib/services/GeminiClient";
import { suggestChart } from "@/lib/services/SuggestionEngine";
import { ProjectStore } from "@/lib/services/ProjectStore";

export default function NewChartPage() {
  const router = useRouter();
  const [parsed, setParsed] = useState<ParseResult | null>(null);
  const [columns, setColumns] = useState<Record<string, ColumnProfile> | null>(null);
  const [aiResp, setAiResp] = useState<AIResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleParsed = async (result: ParseResult) => {
    setParsed(result);
    const profiles = inferColumnTypes(result.rows);
    setColumns(profiles);
  };

  const handlePrompt = async (payload: {
    prompt: string;
    preferredTypes: any[];
    style: any;
    audience: any;
  }) => {
    if (!parsed || !columns) return;
    setError(null);
    try {
      const sample = selectSampleRows(maskPIIInRows(parsed.rows), 20);
      const resp = await GeminiClient.generateChartSuggestion({
        columns,
        sampleRows: sample,
        prompt: payload.prompt,
        options: {
          preferredTypes: payload.preferredTypes as any,
          style: payload.style,
          audience: payload.audience,
        },
      });
      // Confidence threshold per PRD: 0.85
      if ("clarifyingQuestions" in resp && resp.clarifyingQuestions.length) {
        setAiResp(resp);
        return;
      }
      if ("chartConfig" in resp && resp.confidence >= 0.85) {
        await createProjectAndOpen(parsed, resp.chartConfig);
        return;
      }
      // Fallback to rule-based if low confidence
      const fallback = suggestChart(columns);
      await createProjectAndOpen(parsed, fallback);
    } catch (e) {
      // Any error -> fallback suggestion
      const fallback = suggestChart(columns);
      await createProjectAndOpen(parsed, fallback);
    }
  };

  const handleClarify = async (answers: Record<string, unknown>) => {
    if (!parsed || !columns || !aiResp || !("clarifyingQuestions" in aiResp)) return;
    try {
      const sample = selectSampleRows(maskPIIInRows(parsed.rows), 20);
      const resp = await GeminiClient.generateChartSuggestion({
        columns,
        sampleRows: sample,
        prompt: "Use prior context and these answers to generate the chart.",
        options: { },
        answers,
      });
      if ("chartConfig" in resp && resp.confidence >= 0.85) {
        await createProjectAndOpen(parsed, resp.chartConfig);
        return;
      }
      const fallback = suggestChart(columns);
      await createProjectAndOpen(parsed, fallback);
    } catch {
      const fallback = suggestChart(columns);
      await createProjectAndOpen(parsed, fallback);
    }
  };

  async function createProjectAndOpen(result: ParseResult, chartConfig: any) {
    const id = crypto.randomUUID();
    const project = await ProjectStore.create({
      id,
      title: "Untitled",
      data: result.rows,
      chartConfig,
    });
    router.push(`/project/${project.id}`);
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Create New Chart</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Upload your data (CSV, JSON, YAML, XML) or paste data to begin.
      </p>
      <UploadDropzone onParsed={handleParsed} />
      {columns && parsed && !aiResp && (
        <div className="space-y-3">
          <div className="text-sm font-medium">Describe your chart</div>
          <AIPrompt columns={columns} onSubmit={handlePrompt} />
        </div>
      )}
      {aiResp && "clarifyingQuestions" in aiResp && aiResp.clarifyingQuestions.length > 0 && (
        <div className="space-y-3">
          <div className="text-sm font-medium">Clarify your intent</div>
          <ClarifyFlow questions={aiResp.clarifyingQuestions} onSubmit={handleClarify} />
        </div>
      )}
      {error && <div className="text-sm text-red-600 dark:text-red-500">{error}</div>}
    </div>
  );
}


