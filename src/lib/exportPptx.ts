import type { Deck } from "./types";
import type { Theme } from "./themes";
import { renderMermaid, svgToPng } from "./mermaid";

const H = 7.5;

function fileSafe(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "deck";
}

/** Builds a .pptx from the deck JSON and active theme, and downloads it. */
export async function exportPptx(deck: Deck, theme: Theme): Promise<void> {
  const { default: PptxGenJS } = await import("pptxgenjs-plus");
  const c = theme.colors;
  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_WIDE";
  pres.title = deck.title;

  for (const s of deck.slides) {
    const slide = pres.addSlide();
    slide.background = { color: c.bg };
    slide.addShape("rect", {
      x: 0,
      y: 0,
      w: 0.14,
      h: H,
      fill: { color: c.accent },
      line: { color: c.accent, width: 0 },
    });

    if (s.type === "title") {
      slide.addText("PROJECT PITCH", {
        x: 0.9, y: 1.5, w: 11, h: 0.4,
        fontFace: theme.bodyFont, fontSize: 14, bold: true,
        color: c.accent, charSpacing: 4,
      });
      slide.addText(deck.title, {
        x: 0.9, y: 1.95, w: 11.5, h: 1.5,
        fontFace: theme.headingFont, fontSize: 54, bold: true,
        color: c.text, valign: "top", fit: "shrink",
      });
      slide.addText(deck.tagline, {
        x: 0.9, y: 3.5, w: 9.5, h: 1.0,
        fontFace: theme.bodyFont, fontSize: 22, color: c.muted, valign: "top",
      });
      slide.addText(deck.techStack.slice(0, 8).join("   •   "), {
        x: 0.9, y: 4.75, w: 11.5, h: 0.6,
        fontFace: theme.bodyFont, fontSize: 15, bold: true, color: c.accent,
      });
      slide.addText(deck.repoUrl, {
        x: 0.9, y: 5.6, w: 11.5, h: 0.4,
        fontFace: "Consolas", fontSize: 14, color: c.muted,
        hyperlink: { url: deck.repoUrl },
      });
    } else {
      slide.addText(s.heading, {
        x: 0.9, y: 0.5, w: 11.7, h: 0.9,
        fontFace: theme.headingFont, fontSize: 32, bold: true,
        color: c.text, valign: "middle", fit: "shrink",
      });
      slide.addShape("roundRect", {
        x: 0.9, y: 1.4, w: 0.8, h: 0.06,
        fill: { color: c.accent }, line: { color: c.accent, width: 0 },
      });

      const hasDiagram = s.type === "diagram" || s.type === "flow";
      const isCode = s.type === "quickstart";
      const textW = hasDiagram ? 4.6 : 11.5;

      slide.addText(
        s.bullets.map((b) => ({
          text: isCode ? `$ ${b.replace(/^\$\s*/, "")}` : b,
          options: isCode
            ? { breakLine: true, paraSpaceAfter: 10 }
            : { bullet: { code: "25CF" }, breakLine: true, paraSpaceAfter: 12 },
        })),
        {
          x: 0.9, y: 1.8, w: textW, h: 4.8,
          fontFace: isCode ? "Consolas" : theme.bodyFont,
          fontSize: isCode ? 15 : hasDiagram ? 17 : 20,
          color: c.text, valign: "top", fit: "shrink",
        },
      );

      if (hasDiagram) {
        slide.addShape("roundRect", {
          x: 5.8, y: 1.8, w: 6.8, h: 4.9,
          fill: { color: c.surface }, line: { color: c.border, width: 1 },
          rectRadius: 0.1,
        });
        try {
          if (!s.mermaidCode) throw new Error("no diagram");
          const diagram = await renderMermaid(s.mermaidCode, theme);
          const png = await svgToPng(diagram, 2);
          const boxW = 6.4;
          const boxH = 4.5;
          const ratio = diagram.width / diagram.height;
          let w = boxW;
          let h = w / ratio;
          if (h > boxH) {
            h = boxH;
            w = h * ratio;
          }
          slide.addImage({
            data: png,
            x: 5.8 + (6.8 - w) / 2,
            y: 1.8 + (4.9 - h) / 2,
            w,
            h,
          });
        } catch {
          slide.addText("Diagram not included in this export.", {
            x: 5.8, y: 1.8, w: 6.8, h: 4.9, align: "center", valign: "middle",
            fontFace: theme.bodyFont, fontSize: 14, color: c.muted,
          });
        }
      }
    }

    slide.addText(deck.title, {
      x: 0.9, y: 6.95, w: 8, h: 0.3,
      fontFace: theme.bodyFont, fontSize: 10, color: c.muted,
    });
    slide.addText(`${s.slideNumber} / ${deck.slides.length}`, {
      x: 11.4, y: 6.95, w: 1.2, h: 0.3, align: "right",
      fontFace: theme.bodyFont, fontSize: 10, color: c.muted,
    });

    if (s.talkingPoints) slide.addNotes(s.talkingPoints);
  }

  await pres.writeFile({ fileName: `${fileSafe(deck.title)}-pitch.pptx` });
}
