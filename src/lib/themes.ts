export type ThemeId = "minimal-light" | "midnight-dark" | "editorial-warm";

export interface Theme {
  id: ThemeId;
  name: string;
  blurb: string;
  /** Hex colours without "#", shared by CSS variables and the .pptx export. */
  colors: {
    bg: string;
    surface: string;
    text: string;
    muted: string;
    accent: string;
    border: string;
  };
  headingFont: string;
  bodyFont: string;
  /** Mermaid theme variables so diagrams match the slide. */
  mermaid: "default" | "dark" | "neutral";
}

export const THEMES: Theme[] = [
  {
    id: "minimal-light",
    name: "Minimal Swiss Light",
    blurb: "Clean white, sharp type, one blue accent.",
    colors: {
      bg: "FFFFFF",
      surface: "F4F5F7",
      text: "111827",
      muted: "6B7280",
      accent: "2563EB",
      border: "E5E7EB",
    },
    headingFont: "Helvetica",
    bodyFont: "Helvetica",
    mermaid: "default",
  },
  {
    id: "midnight-dark",
    name: "Midnight Developer Dark",
    blurb: "Deep navy, terminal-green accents.",
    colors: {
      bg: "0B1020",
      surface: "141B2D",
      text: "E6EDF7",
      muted: "8B98B3",
      accent: "34D399",
      border: "26304A",
    },
    headingFont: "Consolas",
    bodyFont: "Calibri",
    mermaid: "dark",
  },
  {
    id: "editorial-warm",
    name: "Warm Editorial",
    blurb: "Cream paper, serif headings, terracotta accent.",
    colors: {
      bg: "FAF5EC",
      surface: "F0E7D8",
      text: "2B2118",
      muted: "7A6A58",
      accent: "C2410C",
      border: "E0D3BE",
    },
    headingFont: "Georgia",
    bodyFont: "Georgia",
    mermaid: "neutral",
  },
];

export const DEFAULT_THEME: ThemeId = "minimal-light";

export function getTheme(id: ThemeId): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}
