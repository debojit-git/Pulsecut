# PulseCut — AI Retention Debugger for Creators

<p align="center">
  <strong>Catch viewer drop-offs <em>before</em> you hit publish.</strong><br/>
  Built with <strong>Gemini 4 Hydrogen</strong> (Interactions API · Structured Outputs · Files API) for <strong>OVO Hack 48: For the Creator Economy</strong>.
</p>

<p align="center">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" />
  <img alt="Gemini 4 Hydrogen" src="https://img.shields.io/badge/Gemini-4%20Hydrogen-4285F4?logo=googlegemini&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white" />
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-10b981" />
</p>

---

## Why PulseCut?

Every creator knows the sinking feeling of spending 15 hours filming and editing a video, hitting publish, and watching YouTube Studio's retention graph tank in the first 30 seconds.

**Analytics today are reactive** — platforms only tell you where viewers left *after* the video already lost momentum. **PulseCut flips that into a pre-publish debugger**: upload your rough cut (`.mp4`, `.mov`, `.webm`) or paste a timestamped script, and get a surgical, timestamped edit checklist before you export.

---

## Explainer Video

<!-- INVIDEO_VIDEO_LINK -->
> Explainer video project created in **invideo** (link added upon export).

---

## Key Features

| Feature | What it does |
| :--- | :--- |
| **Retention Risk Timeline** | Color-coded NLE-style bar (`Green` strong · `Amber` slow · `Red` drop-off risk) overlaid on a predicted retention curve vs. niche benchmark. |
| **First-30-Second Hook Audit** | Scores **Clarity**, **Curiosity Gap**, **Pacing (WPM)**, and **Payoff Timing**, pinpointing your biggest opening leak. |
| **One-Click Hook Rewriter** | Generates 3 camera-ready alternative intros (`Curiosity Gap`, `Cold-Open Result`, `Contrarian Snap`) with visual first-frame directions and copy buttons. |
| **Timestamped Edit Fix Checklist** | Actionable cut & pattern-interrupt cards with check-off progress tracking and live projected Retention Score lift. |
| **NLE Marker Export** | Export directly to **Premiere Pro / DaVinci Resolve CSV**, **Markdown Edit Sheet**, or **Raw JSON**. |
| **Synced Rough-Cut Monitor** | Drop in a local `.mp4`/`.mov`/`.webm` video — clicking any timeline marker seeks the video player right to that second. |
| **Zero-Wait Demo Mode** | Works immediately out of the box without an API key via smart heuristic fallback analysis, clearly badged as `Demo Mode`. |

---

## Architecture

```mermaid
flowchart LR
  A["Creator Input<br/>(.mp4 Rough Cut or Script)"] --> B["Next.js Route Handler<br/>/api/analyze"]
  B -->|"GEMINI_API_KEY set"| C["Gemini Files API<br/>(Video Upload + Poll)"]
  C --> D["Gemini 4 Hydrogen<br/>Interactions API"]
  B -->|"No key (Demo Mode)"| E["Heuristic Fallback<br/>Retention Engine"]
  D -->|"Structured JSON + Zod"| F["PulseCut Dashboard<br/>(Timeline, Hook Audit, Fixes)"]
  E --> F
  F -->|"One-Click Rewrite"| G["/api/rewrite-hook<br/>(previous_interaction_id)"]
  F --> H["Export Markers<br/>(CSV / Markdown / JSON)"]
```

### How Gemini API is Used
- **SDK**: [`@google/genai`](https://www.npmjs.com/package/@google/genai) (`^3.8.0`)
- **Model**: `gemini-4-hydrogen` via `ai.interactions.create(...)`
- **Strict Structured Outputs**: `response_format: { type: "text", mime_type: "application/json", schema: ... }` validated at runtime with `zod`.
- **Native Multimodal Video**: Uploads rough cuts with `ai.files.upload`, polls until `ACTIVE`, passes `{ type: "video", uri, mime_type }` into `interactions.create`, and deletes temporary local and remote files.
- **Stateful Follow-Ups**: Reuses `previous_interaction_id` when rewriting hooks so alternatives stay tightly grounded in the analyzed draft.

---

## Quickstart

### 1. Clone & Install
```bash
git clone https://github.com/<your-username>/pulsecut.git
cd pulsecut
npm install
```

### 2. Configure Gemini API Key *(Optional)*
Without an API key, PulseCut runs seamlessly in **Demo Mode** with instant heuristic analysis. To enable live **Gemini 4 Hydrogen** multimodal analysis:

```bash
cp .env.example .env.local
```
Set your key from [Google AI Studio](https://aistudio.google.com/apikey):
```env
GEMINI_API_KEY=your_api_key_here
# Optional: override model
# GEMINI_MODEL=gemini-4-hydrogen
```

### 3. Run Locally
```bash
npm run dev
```
*(On Windows PowerShell if script execution policy blocks `npm.ps1`, run `npm.cmd run dev`.)*

Open [http://localhost:3000](http://localhost:3000) and click **Debug Retention** on any built-in sample draft (`Tech Review`, `Coding Tutorial`, `Creator Vlog`) or upload your own video.

---

## Project Structure

```text
pulsecut/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze/route.ts       # Video (Files API) & script analysis
│   │   │   ├── rewrite-hook/route.ts  # 3-angle hook rewriter endpoint
│   │   │   └── status/route.ts        # Live vs. Demo Mode status check
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── PulseCutApp.tsx            # Editor shell, monitor & export menu
│   │   ├── InputWorkspace.tsx         # Dual script / video dropzone + samples
│   │   ├── RetentionTimeline.tsx      # Recharts curve + risk track + markers
│   │   ├── HookAuditCard.tsx          # First-30s scores & Rewrite trigger
│   │   ├── HookRewriterPanel.tsx      # 3 camera-ready hook rewrite cards
│   │   └── FixChecklist.tsx           # Filterable edit cards & live lift
│   └── lib/
│       ├── gemini.ts                  # @google/genai Interactions + Files API
│       ├── prompts.ts                 # Retention debugger system prompts
│       ├── types.ts                   # Zod schemas + JSON Schemas
│       ├── demo-analyzer.ts           # Heuristic fallback engine
│       ├── samples.ts                 # Built-in sample drafts
│       └── format.ts                  # Timestamps + CSV/MD/JSON exporters
├── .env.example
├── LICENSE
└── package.json
```

---

## Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, Tailwind CSS v4, Lucide Icons, Recharts
- **Backend**: Next.js Node.js Route Handlers, `@google/genai`, `zod`

---

## License
[MIT](./LICENSE) © 2026 Debojit Das
