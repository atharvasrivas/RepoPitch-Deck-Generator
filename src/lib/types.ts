export type SlideType =
  | "title"
  | "problem"
  | "stack"
  | "diagram"
  | "features"
  | "flow"
  | "quickstart"
  | "links";

export interface Slide {
  slideNumber: number;
  type: SlideType;
  heading: string;
  bullets: string[];
  /** Short speaker notes / talking points for the slide. */
  talkingPoints: string;
  mermaidCode: string | null;
}

export interface Fingerprint {
  repoUrl: string;
  defaultBranch: string;
  latestCommitSha: string;
  readmeHash: string;
  updatedAt: string;
  generatedAt: string;
}

export interface Deck {
  /** True when the deck was built from source code because the README was missing or sparse. */
  codeOnly?: boolean;
  title: string;
  tagline: string;
  repoUrl: string;
  demoUrl: string | null;
  techStack: string[];
  slides: Slide[];
  fingerprint?: Fingerprint;
}

export const SLIDE_TYPES: SlideType[] = [
  "title",
  "problem",
  "stack",
  "diagram",
  "features",
  "flow",
  "quickstart",
  "links",
];
