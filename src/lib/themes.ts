import type { CSSProperties } from "react";

export type ThemeId =
  | "minimal-light"
  | "midnight-dark"
  | "editorial-warm"
  | "blueprint-cad"
  | "aurora-glass"
  | "bento-pop";

export type ThemeFx = "plain" | "blueprint" | "aurora" | "bento";

export interface Theme {
  id: ThemeId;
  name: string;
  blurb: string;
  /** Best-fit project types, shown in the picker. */
  useFor: string;
  fx: ThemeFx;
  /** Hex colours without "#", shared by CSS and the .pptx export. */
  colors: {
    bg: string;
    surface: string;
    text: string;
    muted: string;
    accent: string;
    accent2?: string;
    border: string;
  };
  headingFont: string;
  bodyFont: string;
  /** Subtle background texture, used on slides and in the picker preview. */
  texture: { image: string; size?: string };
  /** Mermaid built-in theme, plus optional variables when "base" is used. */
  mermaid: "default" | "dark" | "neutral" | "base";
  mermaidVars?: Record<string, string>;
}

export const THEMES: Theme[] = [
  {
    id: "minimal-light",
    name: "Minimal Swiss Light",
    blurb: "Clean white, sharp type, one blue accent.",
    useFor: "Any project",
    fx: "plain",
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
    texture: {
      image: "linear-gradient(to right, rgba(37,99,235,0.07) 1px, transparent 1px)",
      size: "32px 100%",
    },
    mermaid: "default",
  },
  {
    id: "midnight-dark",
    name: "Midnight Developer Dark",
    blurb: "Deep navy, terminal-green accents.",
    useFor: "Dev tools, CLIs",
    fx: "plain",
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
    texture: {
      image: "radial-gradient(rgba(52,211,153,0.2) 1px, transparent 1px)",
      size: "16px 16px",
    },
    mermaid: "dark",
  },
  {
    id: "editorial-warm",
    name: "Warm Editorial",
    blurb: "Cream paper, serif headings, terracotta accent.",
    useFor: "Content, writing tools",
    fx: "plain",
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
    texture: {
      image:
        "repeating-linear-gradient(0deg, rgba(122,106,88,0.08) 0 1px, transparent 1px 7px)",
    },
    mermaid: "neutral",
  },
  {
    id: "blueprint-cad",
    name: "Blueprint CAD",
    blurb: "Drafting grid, amber lines, self-drawing diagrams.",
    useFor: "Backend, APIs, systems",
    fx: "blueprint",
    colors: {
      bg: "0B2545",
      surface: "10325E",
      text: "E0F2FE",
      muted: "93B8DD",
      accent: "FACC15",
      accent2: "60A5FA",
      border: "2B5A94",
    },
    headingFont: "Consolas",
    bodyFont: "Calibri",
    texture: {
      image:
        "linear-gradient(rgba(224,242,254,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(224,242,254,0.12) 1px, transparent 1px), linear-gradient(rgba(224,242,254,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(224,242,254,0.05) 1px, transparent 1px)",
      size: "80px 80px, 80px 80px, 16px 16px, 16px 16px",
    },
    mermaid: "base",
    mermaidVars: {
      primaryColor: "#10325E",
      primaryTextColor: "#E0F2FE",
      primaryBorderColor: "#60A5FA",
      secondaryColor: "#10325E",
      tertiaryColor: "#0B2545",
      lineColor: "#FACC15",
      textColor: "#E0F2FE",
      edgeLabelBackground: "#0B2545",
      actorBkg: "#10325E",
      actorBorder: "#60A5FA",
      actorTextColor: "#E0F2FE",
      signalColor: "#FACC15",
      signalTextColor: "#E0F2FE",
    },
  },
  {
    id: "aurora-glass",
    name: "Aurora Glass",
    blurb: "Frosted glass cards over a drifting indigo-cyan glow.",
    useFor: "SaaS, AI, launches",
    fx: "aurora",
    colors: {
      bg: "09090B",
      surface: "18181B",
      text: "FAFAFA",
      muted: "A1A1AA",
      accent: "818CF8",
      accent2: "22D3EE",
      border: "2A2A33",
    },
    headingFont: "Calibri",
    bodyFont: "Calibri",
    texture: {
      image:
        "radial-gradient(60% 60% at 15% 10%, rgba(129,140,248,0.4), transparent), radial-gradient(50% 50% at 90% 90%, rgba(34,211,238,0.3), transparent)",
    },
    mermaid: "base",
    mermaidVars: {
      primaryColor: "#1E1B4B",
      primaryTextColor: "#FAFAFA",
      primaryBorderColor: "#818CF8",
      secondaryColor: "#164E63",
      tertiaryColor: "#09090B",
      lineColor: "#22D3EE",
      textColor: "#FAFAFA",
      edgeLabelBackground: "#09090B",
      actorBkg: "#1E1B4B",
      actorBorder: "#818CF8",
      actorTextColor: "#FAFAFA",
      signalColor: "#22D3EE",
      signalTextColor: "#FAFAFA",
    },
  },
  {
    id: "bento-pop",
    name: "Bento Pop",
    blurb: "Bold outlines, pastel tiles, buttons that press down.",
    useFor: "Consumer apps, hackathons",
    fx: "bento",
    colors: {
      bg: "FFFDF7",
      surface: "FFFFFF",
      text: "18181B",
      muted: "52525B",
      accent: "10B981",
      accent2: "A78BFA",
      border: "18181B",
    },
    headingFont: "Arial",
    bodyFont: "Arial",
    texture: {
      image: "radial-gradient(rgba(24,24,27,0.16) 1.2px, transparent 1.2px)",
      size: "18px 18px",
    },
    mermaid: "base",
    mermaidVars: {
      primaryColor: "#D1FAE5",
      primaryTextColor: "#18181B",
      primaryBorderColor: "#18181B",
      secondaryColor: "#EDE9FE",
      tertiaryColor: "#FFFDF7",
      lineColor: "#18181B",
      textColor: "#18181B",
      edgeLabelBackground: "#FFFDF7",
      actorBkg: "#D1FAE5",
      actorBorder: "#18181B",
      actorTextColor: "#18181B",
      signalColor: "#18181B",
      signalTextColor: "#18181B",
    },
  },
];

export const DEFAULT_THEME: ThemeId = "minimal-light";

export function getTheme(id: ThemeId): Theme {
  return THEMES.find((t) => t.id === id) ?? THEMES[0];
}

export function isThemeId(value: unknown): value is ThemeId {
  return THEMES.some((t) => t.id === value);
}

export function textureStyle(theme: Theme): CSSProperties {
  return {
    backgroundImage: theme.texture.image,
    backgroundSize: theme.texture.size,
  };
}
