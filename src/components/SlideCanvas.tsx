"use client";

import { useRef, type CSSProperties, type MouseEvent } from "react";
import MermaidDiagram from "./MermaidDiagram";
import type { Deck, Slide } from "@/lib/types";
import { textureStyle, type Theme } from "@/lib/themes";

interface Props {
  slide: Slide;
  deck: Deck;
  theme: Theme;
  total: number;
  /** Staggered entrance and diagram draw-in. Off for PDF output. */
  animate?: boolean;
  /** Cursor-driven effects (spotlight, coordinates). Off for PDF output. */
  interactive?: boolean;
}

const delay = (i: number): CSSProperties => ({ ["--i" as string]: i }) as CSSProperties;

/** All sizes use cqw (1% of the slide width) so a slide looks identical at any size. */
export default function SlideCanvas({
  slide,
  deck,
  theme,
  total,
  animate = false,
  interactive = false,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const coordRef = useRef<HTMLSpanElement>(null);
  const c = theme.colors;
  const accent2 = c.accent2 ?? c.accent;
  const n = slide.slideNumber;

  const isTitle = slide.type === "title";
  const hasDiagram = slide.type === "diagram" || slide.type === "flow";
  const isCode = slide.type === "quickstart";
  const cardBullets = (theme.fx === "aurora" || theme.fx === "bento") && !isCode;

  // Aurora: the ambient glow drifts a little on every slide.
  const background =
    theme.fx === "aurora"
      ? `radial-gradient(60% 55% at ${15 + ((n * 13) % 60)}% ${8 + ((n * 29) % 40)}%, rgba(129,140,248,0.30), transparent 70%), radial-gradient(50% 50% at ${88 - ((n * 11) % 50)}% 92%, rgba(34,211,238,0.20), transparent 70%), #${c.bg}`
      : `#${c.bg}`;

  const style: CSSProperties = {
    background,
    color: `#${c.text}`,
    fontFamily: `${theme.bodyFont}, system-ui, sans-serif`,
    containerType: "inline-size",
    aspectRatio: "16 / 9",
  };
  const headingStyle: CSSProperties = {
    fontFamily: `${theme.headingFont}, system-ui, sans-serif`,
  };

  function onMove(e: MouseEvent) {
    const root = rootRef.current;
    if (!interactive || !root) return;
    if (theme.fx === "aurora") {
      root.querySelectorAll<HTMLElement>(".rp-card").forEach((el) => {
        const b = el.getBoundingClientRect();
        el.style.setProperty("--x", `${e.clientX - b.left}px`);
        el.style.setProperty("--y", `${e.clientY - b.top}px`);
      });
    }
    if (theme.fx === "blueprint" && coordRef.current) {
      const r = root.getBoundingClientRect();
      const x = Math.round(((e.clientX - r.left) / r.width) * 1000);
      const y = Math.round(((e.clientY - r.top) / r.height) * 562);
      coordRef.current.textContent = `X ${String(x).padStart(4, "0")}  Y ${String(y).padStart(4, "0")}`;
    }
  }

  const barBg =
    theme.fx === "aurora"
      ? `linear-gradient(90deg, #${c.accent}, #${accent2})`
      : `#${c.accent}`;

  return (
    <div
      ref={rootRef}
      onMouseMove={onMove}
      className={`slide fx-${theme.fx} relative w-full overflow-hidden`}
      style={style}
      data-slide={n}
    >
      {theme.fx !== "aurora" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={textureStyle(theme)}
        />
      )}
      <div
        className="absolute left-0 top-0 h-full"
        style={{ width: "0.8cqw", background: barBg }}
      />

      {isTitle ? (
        <div className="relative flex h-full flex-col justify-center px-[7cqw]">
          <p
            className="mb-[1.6cqw] font-semibold uppercase tracking-widest"
            style={{ fontSize: "1.3cqw", color: `#${c.accent}` }}
          >
            Project pitch
          </p>
          <h1
            className="font-bold leading-[1.05]"
            style={{ ...headingStyle, fontSize: "6.2cqw" }}
          >
            {deck.title}
          </h1>
          <p
            className="mt-[1.8cqw] max-w-[75%] leading-snug"
            style={{ fontSize: "2.2cqw", color: `#${c.muted}` }}
          >
            {deck.tagline}
          </p>
          <div
            className={`mt-[3cqw] flex flex-wrap gap-[0.8cqw] ${animate ? "rp-stagger" : ""}`}
          >
            {deck.techStack.slice(0, 8).map((t, i) => (
              <span
                key={t}
                style={{
                  ...delay(i),
                  fontSize: "1.3cqw",
                  borderColor: `#${theme.fx === "bento" ? c.border : accent2}`,
                  color: theme.fx === "bento" ? `#${c.text}` : `#${accent2}`,
                  background:
                    theme.fx === "bento"
                      ? `#${i % 2 ? accent2 : c.accent}`
                      : undefined,
                  borderWidth: theme.fx === "bento" ? "0.2cqw" : "1px",
                }}
                className="rounded-full border px-[1.2cqw] py-[0.5cqw] font-medium"
              >
                {t}
              </span>
            ))}
          </div>
          <p
            className="mt-[3cqw] font-mono"
            style={{ fontSize: "1.4cqw", color: `#${c.muted}` }}
          >
            {deck.repoUrl}
          </p>
        </div>
      ) : (
        <div className="relative flex h-full flex-col px-[6cqw] pb-[5.2cqw] pt-[4.6cqw]">
          <h2
            className="font-bold leading-tight"
            style={{ ...headingStyle, fontSize: "3.4cqw" }}
          >
            {slide.heading}
          </h2>
          <div
            className="mt-[1.2cqw] h-[0.35cqw] w-[6cqw] rounded-full"
            style={{ background: barBg }}
          />

          <div
            className={`mt-[2.4cqw] flex min-h-0 flex-1 gap-[3cqw] ${
              hasDiagram ? "flex-row" : "flex-col"
            }`}
          >
            <ul
              className={`flex flex-col ${hasDiagram ? "w-[38%] shrink-0" : "w-full"} ${
                animate ? "rp-stagger" : ""
              }`}
              style={{ gap: isCode ? "1cqw" : cardBullets ? "1.2cqw" : "1.5cqw" }}
            >
              {slide.bullets.map((b, i) =>
                isCode ? (
                  <li
                    key={i}
                    style={{
                      ...delay(i),
                      fontSize: "1.7cqw",
                      background: `#${c.surface}`,
                      border: `1px solid #${c.border}`,
                      overflowWrap: "anywhere",
                    }}
                    className="rounded-[0.6cqw] px-[1.4cqw] py-[0.9cqw] font-mono"
                  >
                    <span style={{ color: `#${c.accent}` }}>$ </span>
                    {b.replace(/^\$\s*/, "")}
                  </li>
                ) : cardBullets ? (
                  <li
                    key={i}
                    style={{
                      ...delay(i),
                      fontSize: hasDiagram ? "1.8cqw" : "2.1cqw",
                      overflowWrap: "anywhere",
                    }}
                    className="rp-card leading-snug px-[1.6cqw] py-[1cqw]"
                  >
                    {b}
                  </li>
                ) : (
                  <li
                    key={i}
                    style={{
                      ...delay(i),
                      fontSize: hasDiagram ? "1.9cqw" : "2.2cqw",
                    }}
                    className="flex items-start gap-[1.2cqw] leading-snug"
                  >
                    <span
                      className="mt-[0.75em] h-[0.5cqw] w-[0.5cqw] shrink-0 rounded-full"
                      style={{ background: `#${c.accent}` }}
                    />
                    <span style={{ overflowWrap: "anywhere" }}>{b}</span>
                  </li>
                ),
              )}
            </ul>

            {hasDiagram && (
              <div
                className={`rp-card min-w-0 flex-1 overflow-hidden rounded-[1cqw] p-[2cqw] ${
                  animate ? "rp-fade-up" : ""
                }`}
                style={{
                  background: `#${c.surface}`,
                  border: `1px solid #${c.border}`,
                  animationDelay: "0.25s",
                }}
              >
                <MermaidDiagram
                  code={slide.mermaidCode}
                  theme={theme}
                  animate={animate}
                />
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className="absolute bottom-[1.6cqw] left-[6cqw] right-[6cqw] flex items-center justify-between"
        style={{ fontSize: "1.1cqw", color: `#${c.muted}` }}
      >
        <span className="truncate">{deck.title}</span>
        <span className="shrink-0 tabular-nums">
          {n} / {total}
        </span>
      </div>

      {interactive && theme.fx === "blueprint" && (
        <span
          ref={coordRef}
          aria-hidden="true"
          className="pointer-events-none absolute right-[1.4cqw] top-[1.2cqw] font-mono opacity-70"
          style={{ fontSize: "1.1cqw", color: `#${c.accent}` }}
        >
          X 0000  Y 0000
        </span>
      )}
    </div>
  );
}
