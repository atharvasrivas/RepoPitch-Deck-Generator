import type { Theme } from "./themes";

type MermaidApi = (typeof import("mermaid"))["default"];

let mermaidPromise: Promise<MermaidApi> | null = null;
let counter = 0;
// Mermaid keeps global state, so renders run one at a time.
let queue: Promise<unknown> = Promise.resolve();
// Re-entering a slide should not re-render the same diagram.
const cache = new Map<string, RenderedDiagram>();

function load(): Promise<MermaidApi> {
  mermaidPromise ??= import("mermaid").then((m) => m.default);
  return mermaidPromise;
}

export interface RenderedDiagram {
  svg: string;
  width: number;
  height: number;
}

function readSize(svg: string): { width: number; height: number } {
  const viewBox = svg.match(/viewBox="([-\d.\s]+)"/);
  if (viewBox) {
    const [, , w, h] = viewBox[1].trim().split(/\s+/).map(Number);
    if (w > 0 && h > 0) return { width: w, height: h };
  }
  return { width: 800, height: 450 };
}

/** Validates Mermaid code and renders it to an SVG string for the given theme. */
export function renderMermaid(
  code: string,
  theme: Theme,
): Promise<RenderedDiagram> {
  const cacheKey = `${theme.id}\n${code}`;
  const hit = cache.get(cacheKey);
  if (hit) return Promise.resolve(hit);

  const job = queue.then(async () => {
    const mermaid = await load();
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: theme.mermaid,
      themeVariables: theme.mermaidVars,
      // Plain SVG text (no foreignObject) so the diagram can be rasterised.
      htmlLabels: false,
      flowchart: { htmlLabels: false, useMaxWidth: false },
      sequence: { useMaxWidth: false },
      fontFamily: "Arial, Helvetica, sans-serif",
    } as Parameters<MermaidApi["initialize"]>[0]);
    await mermaid.parse(code);
    const { svg } = await mermaid.render(`rp-diagram-${++counter}`, code);
    const result = { svg, ...readSize(svg) };
    cache.set(cacheKey, result);
    return result;
  });
  queue = job.catch(() => undefined);
  return job;
}

/** Rasterises an SVG string to a PNG data URL (used for .pptx export). */
export async function svgToPng(
  diagram: RenderedDiagram,
  scale = 2,
): Promise<string> {
  const { svg, width, height } = diagram;
  const sized = svg.replace(/<svg([^>]*)>/, (_m, attrs: string) => {
    // Keep the style attribute: mermaid v13 stores its theme colours in it.
    const cleaned = attrs
      .replace(/\s(width|height)="[^"]*"/g, "")
      .replace(/\sxmlns="[^"]*"/g, "");
    return `<svg${cleaned} xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`;
  });

  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sized)}`;
  const img = new Image();
  img.decoding = "async";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Could not rasterise diagram"));
    img.src = url;
  });

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}
