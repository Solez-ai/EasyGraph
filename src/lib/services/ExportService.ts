// /src/lib/services/ExportService.ts
// Utilities to export code and trigger client-side downloads and clipboard copies.
// This exists to help users take the generated code into their own projects.
// RELEVANT FILES: src/components/code/CodeView.tsx, src/components/chart/ChartCanvas.tsx

export const ExportService = {
  async copyToClipboard(text: string): Promise<void> {
    await navigator.clipboard.writeText(text);
  },

  downloadTextFile(filename: string, content: string): void {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },
};


