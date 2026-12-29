"use client";

import { useEffect, useRef, useState } from "react";
import { renderMermaid } from "@/lib/mermaid";
import type { Theme } from "@/lib/themes";

interface Props {
  code: string | null;
  theme: Theme;
  /** Blueprint theme only: draw the diagram's lines in on entry. */
  animate?: boolean;
}

/** Strokes draw in with stroke-dashoffset; fills and labels fade in after. */
function drawIn(container: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const shapes = container.querySelectorAll<SVGGeometryElement>(
    "svg path, svg line, svg polyline, svg polygon, svg rect, svg circle, svg ellipse",
  );
  shapes.forEach((el) => {
    try {
      const len = el.getTotalLength();
      if (!isFinite(len) || len <= 0) return;
      const hasFill = getComputedStyle(el).fill !== "none";
      el.style.strokeDasharray = `${len}`;
      el.style.strokeDashoffset = `${len}`;
      if (hasFill) el.style.fillOpacity = "0";
      // Force a style flush so the transition starts from the hidden state.
      void el.getBoundingClientRect();
      el.style.transition = `stroke-dashoffset 1.3s ease, fill-opacity 0.8s ease 0.7s`;
      el.style.strokeDashoffset = "0";
      if (hasFill) el.style.fillOpacity = "1";
    } catch {
      // Some shapes cannot report a length; they simply appear.
    }
  });
  container.querySelectorAll<SVGElement>("svg text").forEach((t) => {
    t.style.opacity = "0";
    void t.getBoundingClientRect();
    t.style.transition = "opacity 0.6s ease 0.9s";
    t.style.opacity = "1";
  });
}

/** Ensures a Mermaid SVG scales proportionally inside its box without overflowing. */
function fitSvg(svg: string): string {
  return svg.replace(/<svg([^>]*)>/, (_m, attrs: string) => {
    const cleaned = attrs
      .replace(/\s(width|height|preserveAspectRatio)="[^"]*"/gi, "")
      .replace(/\sstyle="([^"]*)"/i, (_s, styles: string) => {
        const filtered = styles
          .split(";")
          .map((part) => part.trim())
          .filter((part) => part && !/^(max-)?(width|height)\s*:/i.test(part))
          .join("; ");
        return filtered ? ` style="${filtered}"` : "";
      });
    return `<svg${cleaned} width="100%" height="100%" preserveAspectRatio="xMidYMid meet">`;
  });
}

export default function MermaidDiagram({ code, theme, animate = false }: Props) {
  const key = `${theme.id}\n${code ?? ""}`;
  const [result, setResult] = useState<{ key: string; svg: string | null } | null>(
    null,
  );
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    renderMermaid(code, theme)
      .then(({ svg }) => {
        if (!cancelled) setResult({ key, svg: fitSvg(svg) });
      })
      .catch(() => {
        if (!cancelled) setResult({ key, svg: null });
      });
    return () => {
      cancelled = true;
    };
  }, [code, theme, key]);

  const ready = result?.key === key && result.svg ? result.svg : null;

  useEffect(() => {
    if (ready && animate && theme.fx === "blueprint" && holder.current) {
      drawIn(holder.current);
    }
  }, [ready, animate, theme.fx]);

  const failed = !code || (result?.key === key && result.svg === null);

  if (failed) {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-[1cqw] rounded-[1cqw] border border-dashed p-[2cqw] text-center"
        style={{ borderColor: `#${theme.colors.border}`, color: `#${theme.colors.muted}` }}
      >
        <p style={{ fontSize: "1.8cqw" }}>
          This diagram is taking a rest. Regenerate the deck for a fresh one. 🔄
        </p>
        {code && (
          <pre
            className="max-h-full max-w-full overflow-hidden text-left"
            style={{ fontSize: "1.2cqw" }}
          >
            {code}
          </pre>
        )}
      </div>
    );
  }

  if (!ready) {
    return (
      <div
        className="rp-shimmer h-full w-full rounded-[1cqw]"
        style={{ background: `#${theme.colors.surface}` }}
        aria-label="Drawing diagram"
      />
    );
  }

  return (
    <div
      ref={holder}
      className="flex h-full w-full items-center justify-center overflow-hidden [&>svg]:h-full [&>svg]:max-h-full [&>svg]:w-full [&>svg]:max-w-full"
      role="img"
      aria-label="Diagram"
      // The SVG comes from mermaid with securityLevel "strict".
      dangerouslySetInnerHTML={{ __html: ready }}
    />
  );
}
