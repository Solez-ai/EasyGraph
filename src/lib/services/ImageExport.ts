// /src/lib/services/ImageExport.ts
// Convert SVG charts to PNG/JPG/SVG and trigger client-side downloads.
// This exists to let users export publication-ready images without servers.
// RELEVANT FILES: src/components/chart/ChartCanvas.tsx

export const ImageExport = {
  async downloadPNG(svg: SVGSVGElement, filename = "chart.png", scale = 2): Promise<void> {
    const blob = await svgToPng(svg, scale);
    triggerDownload(blob, filename);
  },
  async downloadJPG(svg: SVGSVGElement, filename = "chart.jpg", scale = 2, quality = 0.85): Promise<void> {
    const blob = await svgToJpeg(svg, scale, quality);
    triggerDownload(blob, filename);
  },
  async downloadSVG(svg: SVGSVGElement, filename = "chart.svg"): Promise<void> {
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svg);
    const blob = new Blob([source], { type: "image/svg+xml;charset=utf-8" });
    triggerDownload(blob, filename);
  },
};

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function svgToPng(svg: SVGSVGElement, scale = 2): Promise<Blob> {
  const serializer = new XMLSerializer();
  const svgStr = serializer.serializeToString(svg);
  const svgBlob = new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(svgBlob);
  const img = await loadImage(url);
  const width = (svg.viewBox.baseVal?.width || svg.clientWidth || 900) * scale;
  const height = (svg.viewBox.baseVal?.height || svg.clientHeight || 520) * scale;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = getComputedStyle(document.body).getPropertyValue("--background") || "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
}

async function svgToJpeg(svg: SVGSVGElement, scale = 2, quality = 0.85): Promise<Blob> {
  const png = await svgToPng(svg, scale);
  const img = await blobToImage(png);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  return await new Promise((resolve) => canvas.toBlob((b) => resolve(b!), "image/jpeg", quality));
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  return loadImage(url).finally(() => URL.revokeObjectURL(url));
}


