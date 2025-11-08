// /src/app/project/[id]/page.tsx
// Project workspace route for editing an existing chart by ID.
// This exists to load and render saved projects and their charts.
// RELEVANT FILES: src/app/new/page.tsx, src/app/embed/[id]/page.tsx, src/app/settings/page.tsx
type Params = {
  params: { id: string };
};

export default function ProjectPage({ params }: Params) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Project: {params.id}</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        The data grid, chart canvas, style panel, AI chat, and code view will render here.
      </p>
      {/* Sections will be wired as features land */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="text-sm font-medium">AI Prompt</div>
          {/* <AIPrompt columns={...} onSubmit={...} /> */}
          <div className="rounded-md border border-dashed border-zinc-300 p-4 text-xs text-zinc-500 dark:border-zinc-700">
            AIPrompt will mount here.
          </div>
        </section>
        <section className="space-y-3">
          <div className="text-sm font-medium">Data Preview</div>
          {/* <DataGrid rows={rows} onChange={...} /> */}
          <div className="rounded-md border border-dashed border-zinc-300 p-4 text-xs text-zinc-500 dark:border-zinc-700">
            DataGrid will mount here.
          </div>
        </section>
      </div>
    </div>
  );
}


