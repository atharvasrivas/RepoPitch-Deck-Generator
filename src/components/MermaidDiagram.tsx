"use client";

import { useEffect, useState } from "react";
import { renderMermaid } from "@/lib/mermaid";
import type { Theme } from "@/lib/themes";

interface Props {
  code: string | null;
  theme: Theme;
}

export default function MermaidDiagram({ code, theme }: Props) {
  const key = `${theme.id}\n${code ?? ""}`;
  const [result, setResult] = useState<{ key: string; svg: string | null } | null>(
    null,
  );

  useEffect(() => {
    if (!code) return;
    let cancelled = false;
    renderMermaid(code, theme)
      .then(({ svg }) => {
        if (!cancelled) setResult({ key, svg });
      })
      .catch(() => {
        if (!cancelled) setResult({ key, svg: null });
      });
    return () => {
      cancelled = true;
    };
  }, [code, theme, key]);

  const state =
    !code || (result?.key === key && result.svg === null)
      ? ({ status: "error" } as const)
      : result?.key === key && result.svg
        ? ({ status: "ready", svg: result.svg } as const)
        : ({ status: "loading" } as const);

  if (state.status === "error") {
    return (
      <div
        className="flex h-full w-full flex-col items-center justify-center gap-[1cqw] rounded-[1cqw] border border-dashed p-[2cqw] text-center"
        style={{ borderColor: `#${theme.colors.border}`, color: `#${theme.colors.muted}` }}
      >
        <p style={{ fontSize: "1.8cqw" }}>
          This diagram could not be drawn. Regenerate the deck to try again.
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

  if (state.status === "loading") {
    return (
      <div
        className="h-full w-full animate-pulse rounded-[1cqw]"
        style={{ background: `#${theme.colors.surface}` }}
        aria-label="Drawing diagram"
      />
    );
  }

  return (
    <div
      className="flex h-full w-full items-center justify-center [&>svg]:h-auto [&>svg]:max-h-full [&>svg]:w-auto [&>svg]:max-w-full"
      role="img"
      aria-label="Diagram"
      // The SVG comes from mermaid with securityLevel "strict".
      dangerouslySetInnerHTML={{ __html: state.svg }}
    />
  );
}
