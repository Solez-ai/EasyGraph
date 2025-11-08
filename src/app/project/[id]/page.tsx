// /src/app/project/[id]/page.tsx
// Project workspace route for editing an existing chart by ID.
// This exists to load and render saved projects and their charts.
// RELEVANT FILES: src/app/new/page.tsx, src/app/embed/[id]/page.tsx, src/app/settings/page.tsx
"use client";
import { useEffect, useMemo, useState } from "react";
import { ProjectStore, type Project } from "@/lib/services/ProjectStore";
import DataGrid from "@/components/data/DataGrid";
import ChartCanvas from "@/components/chart/ChartCanvas";
import StylePanel from "@/components/chart/StylePanel";
import CodeView from "@/components/code/CodeView";
import { CodeGenerator } from "@/lib/services/CodeGenerator";
import AIChat from "@/components/ai/AIChat";

type Params = {
  params: { id: string };
};

export default function ProjectPage({ params }: Params) {
  const [project, setProject] = useState<Project | null>(null);
  const [data, setData] = useState<Array<Record<string, unknown>>>([]);
  const [config, setConfig] = useState<any>(null);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const codeD3 = useMemo(() => (project ? CodeGenerator.generateD3Code(data, config) : ""), [project, data, config]);

  useEffect(() => {
    (async () => {
      const p = await ProjectStore.get(params.id);
      if (!p) return;
      setProject(p);
      setData(p.data);
      setConfig(p.chartConfig);
    })();
  }, [params.id]);

  if (!project || !config) {
    return <div className="text-sm text-zinc-500">Loading…</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{project.title}</h1>
        <div className="flex items-center gap-2">
          <button
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
            onClick={async () => {
              setSaving("saving");
              await ProjectStore.update({ ...project, data, chartConfig: config });
              setSaving("saved");
              setTimeout(() => setSaving("idle"), 1200);
            }}
          >
            {saving === "saving" ? "Saving…" : saving === "saved" ? "Saved" : "Save"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="text-sm font-medium">Data</div>
          <DataGrid rows={data} onChange={setData} />
        </section>
        <section className="space-y-3">
          <div className="text-sm font-medium">Chart</div>
          <ChartCanvas data={data} config={config} />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="space-y-3 lg:col-span-1">
          <div className="text-sm font-medium">Style</div>
          <StylePanel value={config} onChange={setConfig} />
        </section>
        <section className="space-y-3 lg:col-span-2">
          <div className="text-sm font-medium">Code</div>
          <CodeView code={codeD3} language="javascript" readOnly />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="space-y-3 lg:col-span-1">
          <div className="text-sm font-medium">AI Chat</div>
          <AIChat />
        </section>
      </div>
    </div>
  );
}


