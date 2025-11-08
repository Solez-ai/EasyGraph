// /src/app/embed/[id]/page.tsx
// Public embed route that renders a sandboxed, read-only chart by ID.
// This exists to enable iframe/JS embeds without exposing app chrome.
// RELEVANT FILES: src/app/project/[id]/page.tsx, src/app/layout.tsx, src/app/new/page.tsx
"use client";
import { useEffect, useState } from "react";
import { ProjectStore, type Project } from "@/lib/services/ProjectStore";
import ChartCanvas from "@/components/chart/ChartCanvas";

type Params = {
  params: { id: string };
};

export default function EmbedPage({ params }: Params) {
  const [project, setProject] = useState<Project | null>(null);
  useEffect(() => {
    (async () => setProject(await ProjectStore.get(params.id)))();
  }, [params.id]);
  if (!project) {
    return <div className="mx-auto w-full max-w-5xl py-6 text-sm text-zinc-500">Loading…</div>;
  }
  return (
    <div className="mx-auto w-full max-w-5xl py-3">
      <ChartCanvas data={project.data} config={project.chartConfig} />
    </div>
  );
}


