// /src/app/page.tsx
// Dashboard route showing recent projects and entry points.
// This exists as the primary landing page after onboarding.
// RELEVANT FILES: src/app/new/page.tsx, src/app/settings/page.tsx, src/components/layout/Navbar.tsx
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ProjectStore, type ProjectMeta } from "@/lib/services/ProjectStore";

export default function Home() {
  const [projects, setProjects] = useState<ProjectMeta[] | null>(null);

  useEffect(() => {
    (async () => {
      const list = await ProjectStore.list();
      setProjects(list);
    })();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your Projects</h1>
        <Link
          href="/new"
          className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
        >
          Create New Chart
        </Link>
      </div>
      {projects && projects.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <article key={p.id} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
              <div className="mb-2 text-sm font-medium">{p.title}</div>
              <div className="mb-3 text-xs text-zinc-600 dark:text-zinc-400">
                {prettyType(p.chartType)} · {p.rows} rows · {new Date(p.modifiedAt).toLocaleDateString()}
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/project/${p.id}`}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700"
                >
                  Open
                </Link>
                <button
                  className="rounded-md border border-zinc-300 px-3 py-1.5 text-xs hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
                  onClick={async () => {
                    const ok = window.confirm("Delete this project?");
                    if (!ok) return;
                    await ProjectStore.remove(p.id);
                    setProjects(await ProjectStore.list());
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          No projects yet. Click “Create New Chart” to get started.
        </div>
      )}
    </div>
  );
}

function prettyType(t: string): string {
  if (!t) return "Unknown";
  return t
    .split("-")
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join(" ");
}
