import type { CSSProperties } from "react";
import MermaidDiagram from "./MermaidDiagram";
import type { Deck, Slide } from "@/lib/types";
import type { Theme } from "@/lib/themes";

interface Props {
  slide: Slide;
  deck: Deck;
  theme: Theme;
  total: number;
}

/** All sizes use cqw (1% of the slide width) so a slide looks identical at any size. */
export default function SlideCanvas({ slide, deck, theme, total }: Props) {
  const c = theme.colors;
  const style: CSSProperties = {
    background: `#${c.bg}`,
    color: `#${c.text}`,
    fontFamily: `${theme.bodyFont}, system-ui, sans-serif`,
    containerType: "inline-size",
    aspectRatio: "16 / 9",
  };
  const headingStyle: CSSProperties = {
    fontFamily: `${theme.headingFont}, system-ui, sans-serif`,
  };

  const isTitle = slide.type === "title";
  const hasDiagram = slide.type === "diagram" || slide.type === "flow";
  const isCode = slide.type === "quickstart";

  return (
    <div
      className="slide relative w-full overflow-hidden"
      style={style}
      data-slide={slide.slideNumber}
    >
      <div
        className="absolute left-0 top-0 h-full"
        style={{ width: "0.8cqw", background: `#${c.accent}` }}
      />

      {isTitle ? (
        <div className="flex h-full flex-col justify-center px-[7cqw]">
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
          <div className="mt-[3cqw] flex flex-wrap gap-[0.8cqw]">
            {deck.techStack.slice(0, 8).map((t) => (
              <span
                key={t}
                className="rounded-full border px-[1.2cqw] py-[0.5cqw] font-medium"
                style={{
                  fontSize: "1.3cqw",
                  borderColor: `#${c.accent}`,
                  color: `#${c.accent}`,
                }}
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
        <div className="flex h-full flex-col px-[6cqw] pb-[4.5cqw] pt-[4.2cqw]">
          <h2
            className="font-bold leading-tight"
            style={{ ...headingStyle, fontSize: "3.4cqw" }}
          >
            {slide.heading}
          </h2>
          <div
            className="mt-[1.2cqw] h-[0.35cqw] w-[6cqw] rounded-full"
            style={{ background: `#${c.accent}` }}
          />

          <div
            className={`mt-[2.4cqw] flex min-h-0 flex-1 gap-[3cqw] ${
              hasDiagram ? "flex-row" : "flex-col"
            }`}
          >
            <ul
              className={`flex flex-col ${hasDiagram ? "w-[38%] shrink-0" : "w-full"} ${
                isCode ? "justify-start" : ""
              }`}
              style={{ gap: isCode ? "1cqw" : "1.5cqw" }}
            >
              {slide.bullets.map((b, i) =>
                isCode ? (
                  <li
                    key={i}
                    className="rounded-[0.6cqw] px-[1.4cqw] py-[0.9cqw] font-mono"
                    style={{
                      fontSize: "1.7cqw",
                      background: `#${c.surface}`,
                      border: `1px solid #${c.border}`,
                      overflowWrap: "anywhere",
                    }}
                  >
                    <span style={{ color: `#${c.accent}` }}>$ </span>
                    {b.replace(/^\$\s*/, "")}
                  </li>
                ) : (
                  <li
                    key={i}
                    className="flex items-start gap-[1.2cqw] leading-snug"
                    style={{ fontSize: hasDiagram ? "1.9cqw" : "2.2cqw" }}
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
                className="min-w-0 flex-1 rounded-[1cqw] p-[1.5cqw]"
                style={{
                  background: `#${c.surface}`,
                  border: `1px solid #${c.border}`,
                }}
              >
                <MermaidDiagram code={slide.mermaidCode} theme={theme} />
              </div>
            )}
          </div>
        </div>
      )}

      <div
        className="absolute bottom-[1.6cqw] left-[6cqw] right-[4cqw] flex justify-between"
        style={{ fontSize: "1.1cqw", color: `#${c.muted}` }}
      >
        <span>{deck.title}</span>
        <span>
          {slide.slideNumber} / {total}
        </span>
      </div>
    </div>
  );
}
