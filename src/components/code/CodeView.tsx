// /src/components/code/CodeView.tsx
// Monaco-based code panel to display generated D3 or React component code.
// This exists to let developers inspect and export the underlying implementation.
// RELEVANT FILES: src/app/project/[id]/page.tsx, src/lib/services/GeminiClient.ts
"use client";

import { useEffect, useRef } from "react";

type Props = {
  code: string;
  language?: "javascript" | "typescript";
  readOnly?: boolean;
};

export default function CodeView({ code, language = "typescript", readOnly = true }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<any>(null);

  useEffect(() => {
    let disposed = false;
    (async () => {
      const monaco = await import("monaco-editor");
      if (!containerRef.current || disposed) return;
      editorRef.current = monaco.editor.create(containerRef.current, {
        value: code,
        language,
        readOnly,
        automaticLayout: true,
        minimap: { enabled: false },
      });
    })();
    return () => {
      disposed = true;
      try {
        editorRef.current?.dispose?.();
      } catch {
        // ignore
      }
    };
  }, []);

  useEffect(() => {
    editorRef.current?.setValue?.(code);
  }, [code]);

  return (
    <div
      ref={containerRef}
      className="h-96 w-full overflow-hidden rounded-md border border-zinc-200 dark:border-zinc-800"
    />
  );
}


