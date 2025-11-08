// /src/app/new/page.tsx
// Entry route to start a new chart via upload/paste flow (dropzone).
// This exists to give a focused starting point separate from dashboard.
// RELEVANT FILES: src/components/upload/UploadDropzone.tsx, src/app/layout.tsx, src/app/settings/page.tsx
"use client";
import UploadDropzone from "@/components/upload/UploadDropzone";

export default function NewChartPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Create New Chart</h1>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Upload your data (CSV, JSON, YAML, XML) or paste data to begin.
      </p>
      <UploadDropzone />
    </div>
  );
}


