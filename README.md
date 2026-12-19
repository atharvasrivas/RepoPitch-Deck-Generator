# RepoPitch

Turn any public GitHub repository into an 8-slide pitch deck with architecture diagrams, written talking points, and one-click PDF and PowerPoint export.

Paste a repo URL, add a one-line description, pick a theme, and get a deck you can present or download in seconds.

## What you get

| Slide | Content |
|---|---|
| 1 | Title, tagline, tech badges, repo link |
| 2 | Problem and purpose |
| 3 | Tech stack overview |
| 4 | System architecture (Mermaid diagram) |
| 5 | Core features and modules |
| 6 | Data / user flow (Mermaid diagram) |
| 7 | Quick start and setup commands |
| 8 | Links and roadmap |

- **3 themes:** Minimal Swiss Light, Midnight Developer Dark, Warm Editorial. Switch instantly after generating.
- **Talking points** for every slide, shown under the deck, saved as speaker notes in the `.pptx`, and downloadable as Markdown.
- **Exports:** PDF (browser print, 16:9 landscape) and `.pptx` (diagrams embedded as images, theme colours applied).

## Accounts, saved decks and sharing

- **Smart refresh:** each deck stores the repo's latest commit SHA. Re-submitting a repo checks GitHub first and reuses the saved deck when nothing changed.
- **Accounts (optional):** sign up with name, phone, email and password (Supabase). Guests can generate everything; signed-in users get auto-saved decks and a `/dashboard` with PDF/PPTX downloads, search and update checks. Sign-in by phone works in local mode only (needs an SMS provider on Supabase).
- **Request a Change:** a plain-English edit box under the deck. Supported edits update the slide; unsupported ones keep the slide and log the note.
- **Share:** "Copy link" gives a read-only `/d/<id>` URL; "README badge" copies badge markdown.
- **No Supabase configured?** The app falls back to a browser-only local mode, and share links carry the deck in the URL fragment. See `.env.example` and `supabase/schema.sql`.

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Gemini API (`@google/genai`) · Mermaid · `pptxgenjs-plus` · lucide-react

## Getting started

```bash
git clone https://github.com/atharvasrivas/RepoPitch-Deck-Generator.git
cd RepoPitch-Deck-Generator
npm install
cp .env.example .env.local   # then add your keys
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Key from [Google AI Studio](https://aistudio.google.com/). Used only on the server. |
| `GEMINI_MODEL` | No | Model ID. Defaults to `gemini-4-hydrogen`, then falls back to `gemini-3.8-flash` if that model is unavailable. |
| `GITHUB_TOKEN` | No | Personal access token (no scopes needed for public repos). Raises the GitHub limit from 60 to 5000 requests per hour. |

Never prefix `GEMINI_API_KEY` with `NEXT_PUBLIC_`. All Gemini calls stay inside `src/app/api/generate-deck/route.ts`, so the browser never contacts Google directly.

## How it works

1. `src/lib/github.ts` validates the URL, then reads repository metadata, a filtered folder tree (3 levels, no `node_modules`, lock files or binaries), the README (first 8,000 characters) and dependency manifests.
2. `src/app/api/generate-deck/route.ts` sends that context to Gemini with a strict JSON schema and returns a validated 8-slide deck. Malformed output is retried once; unusable diagram code is dropped.
3. `MermaidDiagram.tsx` validates and renders diagram code in the browser, with a readable fallback if a diagram cannot be drawn.
4. `SlideCanvas.tsx` lays out each slide in the active theme. `ExportToolbar.tsx` handles PDF, `.pptx` and talking-points export.

## Project structure

```text
src/
├── app/
│   ├── api/generate-deck/route.ts   # GitHub fetch + Gemini call
│   ├── page.tsx                     # Form, theme picker, slide viewer
│   └── globals.css                  # Base styles and print rules for PDF
├── components/
│   ├── SlideCanvas.tsx              # 16:9 slide renderer
│   ├── MermaidDiagram.tsx           # Mermaid to SVG
│   └── ExportToolbar.tsx            # PDF, .pptx, talking points
└── lib/
    ├── github.ts                    # Repo reader
    ├── themes.ts                    # Theme definitions
    ├── mermaid.ts                   # Diagram rendering and PNG conversion
    ├── exportPptx.ts                # Deck JSON to .pptx
    └── types.ts                     # Deck and slide types
```

## Deploy to Vercel

1. Push this repository to GitHub and import it in Vercel.
2. Add `GEMINI_API_KEY` (and optionally `GITHUB_TOKEN`, `GEMINI_MODEL`) under Settings → Environment Variables.
3. Redeploy without the build cache after changing environment variables.

The generate route sets `maxDuration = 60`, which fits the Vercel Hobby limit.

## Limits

- Public repositories only.
- The request limit is per server instance (12 decks per IP per hour) and is meant to slow casual abuse, not to replace real rate limiting.
- Deck quality depends on how much the README and folder structure say about the project.

## Build plan

The original roadmap is in [`plan.md`](plan.md).

## Production notes

- **Passwords:** 8+ chars with upper, lower, number and symbol, checked live in the UI and again in the backend layer. For server-side enforcement on Supabase, also enable the same rules under Authentication > Sign In / Providers > Password requirements.
- **Rate limits:** AI routes are limited per IP; auth forms are throttled client-side and Supabase applies its own auth limits (Authentication > Rate Limits).
- **Backups:** Supabase takes daily backups on paid plans (Database > Backups). `scripts/backup-db.sh` creates portable dumps on any plan.
- **Data safety:** every table has Row Level Security; users can only read and change their own decks. `delete_my_account()` removes a user's profile and decks.
- **Secrets:** only `NEXT_PUBLIC_*` values (Supabase URL and publishable key, optional Plausible domain and Sentry DSN) reach the browser. `GEMINI_API_KEY` and `GITHUB_TOKEN` stay on the server.
- **Email verification and reset:** add `https://<your-domain>/auth/verified` and `https://<your-domain>/reset-password` to Supabase Authentication > URL Configuration > Redirect URLs.
