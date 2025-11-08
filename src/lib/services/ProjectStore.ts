// /src/lib/services/ProjectStore.ts
// Project persistence with versioned keys using StorageManager and compression.
// This exists to save/load user projects locally with privacy and durability.
// RELEVANT FILES: src/lib/services/StorageManager.ts, src/app/page.tsx, src/app/project/[id]/page.tsx
import { StorageManager } from "./StorageManager";
import type { ChartConfig } from "./GeminiClient";

export type ProjectMeta = {
  id: string;
  title: string;
  chartType: ChartConfig["type"];
  rows: number;
  modifiedAt: number;
  createdAt: number;
};

export type Project = {
  id: string;
  title: string;
  data: Array<Record<string, unknown>>;
  chartConfig: ChartConfig;
  metadata: {
    createdAt: number;
    modifiedAt: number;
    tags?: string[];
    version: string;
  };
};

const INDEX_KEY = "eg_v1_projects";
const PROJECT_KEY = (id: string) => `eg_v1_project_${id}`;

export const ProjectStore = {
  async list(): Promise<ProjectMeta[]> {
    return (await StorageManager.get<ProjectMeta[]>(INDEX_KEY)) ?? [];
  },

  async get(id: string): Promise<Project | null> {
    return (await StorageManager.get<Project>(PROJECT_KEY(id))) ?? null;
  },

  async create(project: Omit<Project, "metadata"> & { metadata?: Partial<Project["metadata"]> }): Promise<Project> {
    const now = Date.now();
    const full: Project = {
      ...project,
      metadata: {
        createdAt: now,
        modifiedAt: now,
        tags: project.metadata?.tags ?? [],
        version: "v1",
      },
    };
    await StorageManager.set(PROJECT_KEY(full.id), full, { compress: true });
    const index = await this.list();
    const meta: ProjectMeta = {
      id: full.id,
      title: full.title,
      chartType: full.chartConfig.type,
      rows: full.data.length,
      modifiedAt: now,
      createdAt: now,
    };
    await StorageManager.set(INDEX_KEY, upsert(index, meta), { compress: true });
    return full;
  },

  async update(project: Project): Promise<void> {
    const updated: Project = {
      ...project,
      metadata: { ...project.metadata, modifiedAt: Date.now() },
    };
    await StorageManager.set(PROJECT_KEY(project.id), updated, { compress: true });
    const index = await this.list();
    const meta: ProjectMeta = {
      id: updated.id,
      title: updated.title,
      chartType: updated.chartConfig.type,
      rows: updated.data.length,
      createdAt: updated.metadata.createdAt,
      modifiedAt: updated.metadata.modifiedAt,
    };
    await StorageManager.set(INDEX_KEY, upsert(index, meta), { compress: true });
  },

  async remove(id: string): Promise<void> {
    await StorageManager.remove(PROJECT_KEY(id));
    const index = await this.list();
    const next = index.filter((m) => m.id !== id);
    await StorageManager.set(INDEX_KEY, next, { compress: true });
  },
};

function upsert(list: ProjectMeta[], meta: ProjectMeta): ProjectMeta[] {
  const idx = list.findIndex((m) => m.id === meta.id);
  if (idx === -1) return [meta, ...list].sort((a, b) => b.modifiedAt - a.modifiedAt);
  const next = [...list];
  next[idx] = meta;
  return next.sort((a, b) => b.modifiedAt - a.modifiedAt);
}


