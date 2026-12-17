# RepoPitch — Build Plan (`plan.md`)

**Goal:** Build a $0, summit-ready web app that takes a **public GitHub repo URL**, a **short project description**, and a **pre-designed theme**, then generates an **8-slide presentation** with **Mermaid.js visual architecture diagrams**, written talking points, and instant **PDF** and **`.pptx`** exports.

---

## 1. Tech Stack ($0 Free Tiers)
* **Framework:** Next.js 16.5 (App Router) + TypeScript
* **Styling & Themes:** Tailwind CSS + `shadcn/ui` + CSS Variables (`minimal-light`, `midnight-dark`, `editorial-warm`)
* **Repo Reader:** GitHub REST API (public repos, optional `GITHUB_TOKEN` for higher rate limits)
* **AI Engine:** Gemini API (`@google/genai`) — `gemini-4-hydrogen` with strict JSON Schema output
* **Diagrams:** `mermaid` (v12) for vector SVG flowcharts
* **Exports:** CSS `@media print` (PDF) + `pptxgenjs-plus` (`.pptx`)
* **Deployment:** GitHub + Vercel (Hobby Tier)

---

## 2. Folder Structure
```text
repopitch/
├── src/
│   ├── app/
│   │   ├── api/generate-deck/route.ts   # Fetches GitHub API + calls Gemini
│   │   ├── page.tsx                     # Input form + theme picker + live deck viewer
│   │   └── globals.css                  # 3 curated themes + @media print PDF rules
│   ├── components/
│   │   ├── SlideCanvas.tsx              # Renders each slide in the active theme
│   │   ├── MermaidDiagram.tsx           # Client wrapper that turns code into SVG
│   │   └── ExportToolbar.tsx            # Print-to-PDF & Download .pptx buttons
│   └── lib/
│       ├── github.ts                    # Repo metadata, tree, README & manifest fetcher
│       ├── themes.ts                    # Theme definitions (Minimal Light, Midnight Dark, Warm Editorial)
│       └── exportPptx.ts                # Converts slide JSON to .pptx file
├── .env.local                           # GEMINI_API_KEY + optional GITHUB_TOKEN (gitignored)
├── .env.example                         # Safe template committed to Git
├── plan.md                              # This roadmap
└── README.md                            # Live link, demo GIF & setup guide
```

---

## 3. Environment Variables
Create `.env.local` locally and add these same variables in **Vercel → Settings → Environment Variables** (Production, Preview, Development). **Always redeploy without build cache after updating Vercel env vars.**

```env
GEMINI_API_KEY=your_google_ai_studio_key
GITHUB_TOKEN=optional_personal_access_token
```
*Note: Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`. Keep all Gemini calls inside `src/app/api/generate-deck/route.ts`.*

---

## 4. Phased Build Roadmap

### Phase 1: Project Setup & Dependencies
- [x] Initialize Next.js App Router project with TypeScript and Tailwind CSS.
- [x] Install core packages:
  ```bash
  npm install @google/genai mermaid pptxgenjs-plus lucide-react
  ```
- [x] Add `.env.local` (ensure `.env*` is in `.gitignore`) and commit `.env.example`.

### Phase 2: GitHub Repo Fetcher (`src/lib/github.ts`)
- [x] Write a URL parser to validate `https://github.com/{owner}/{repo}` and extract `owner` and `repo`.
- [x] Fetch repo metadata (`GET /repos/{owner}/{repo}`): name, description, default branch, stars, language, homepage.
- [x] Fetch folder tree (`GET /repos/{owner}/{repo}/git/trees/{default_branch}?recursive=1`), filtering out `node_modules`, `.git`, lock files, and binary/image assets.
- [x] Fetch `README.md` and dependency manifests (`package.json` or `requirements.txt`).
- [x] Handle invalid URLs, private/404 repos, and GitHub rate-limit (`403`) errors cleanly.

### Phase 3: AI Deck Engine (`src/app/api/generate-deck/route.ts`)
- [x] Accept `{ repoUrl, description }` via `POST`.
- [x] Call `fetchRepoData(repoUrl)` from `src/lib/github.ts`.
- [x] Call Gemini via `@google/genai` (`gemini-4-hydrogen`) with `responseMimeType: "application/json"` and a strict schema returning **8 slides**:
  1. Title Slide (name, tagline, tech badges, GitHub URL)
  2. Problem & Purpose (from user description + README)
  3. Tech Stack Overview (grouped frameworks, DB, APIs)
  4. System Architecture (with valid **Mermaid.js** flowchart code)
  5. Core Features & Modules (folder breakdown)
  6. Data / User Flow (with valid **Mermaid.js** sequence/flowchart code)
  7. Quick Start & Setup (install/run commands)
  8. Links & Roadmap (repo link, live demo link, next steps)
- [x] Return parsed JSON (`{ title, tagline, techStack, slides[] }`) with HTTP `200`, or clean `{ error }` JSON on failure.

### Phase 4: Themes & Slide Preview UI (`src/components/` & `src/app/globals.css`)
- [x] Define 3 curated themes in `src/lib/themes.ts` and `globals.css`:
  - **Minimal Swiss Light**
  - **Midnight Developer Dark**
  - **Warm Editorial**
- [x] Build `MermaidDiagram.tsx` (`"use client"`) to render `mermaidCode` into crisp SVG diagrams with a safe fallback message if a diagram syntax error occurs.
- [x] Build `SlideCanvas.tsx` to render each of the 8 slides in a clean 16:9 layout styled by the active theme.
- [x] Build `page.tsx` with:
  - Repo URL input + short description textarea
  - Theme selector cards
  - Loading skeleton/status indicator while generating
  - Interactive slide viewer with instant theme switching

### Phase 5: Exports (`ExportToolbar.tsx` & `src/lib/exportPptx.ts`)
- [x] **PDF Export (Build First):** Add CSS `@media print` rules hiding navigation/buttons and setting `page-break-after: always` per slide so `window.print()` produces a clean landscape PDF.
- [x] **PowerPoint Export (Build Second):** Wire up `pptxgenjs-plus` in `src/lib/exportPptx.ts` to map the slide JSON and theme colors into a downloadable `.pptx` file.

### Phase 6: Testing, Deployment & Portfolio Polish
- [ ] Test with 3 different public repos (e.g., a Next.js app, a Python script, and a smaller hackathon project).
- [x] Verify in DevTools **Network** tab that the browser only calls `/api/generate-deck` (never `generativelanguage.googleapis.com` directly).
- [ ] Push to GitHub, connect to Vercel, add `GEMINI_API_KEY` (and optional `GITHUB_TOKEN`), and deploy.
- [ ] Record a 15-second demo GIF and add the live Vercel link at the top of `README.md`.

---

## 5. Expected API Response Contract
```json
{
  "title": "Project Name",
  "tagline": "One-line summary of what it does",
  "repoUrl": "https://github.com/owner/repo",
  "demoUrl": "https://project.vercel.app",
  "techStack": ["Next.js", "TypeScript", "Tailwind CSS", "Gemini API"],
  "slides": [
    {
      "slideNumber": 1,
      "type": "title",
      "heading": "Project Name",
      "bullets": ["Tagline point", "Primary value"],
      "mermaidCode": null
    },
    {
      "slideNumber": 4,
      "type": "diagram",
      "heading": "System Architecture",
      "bullets": ["Client submits repo URL", "Server fetches GitHub + calls Gemini"],
      "mermaidCode": "graph TD\n  A[User UI] --> B[/api/generate-deck]\n  B --> C[GitHub API]\n  B --> D[Gemini API]"
    }
  ]
}
```