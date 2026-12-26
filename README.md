# PulseCut — AI Retention Debugger for Creators

<p align="center">
  <strong>Catch viewer drop-offs <em>before</em> you hit publish.</strong><br/>
  Built with <strong>Gemini 4 Hydrogen</strong> (Interactions API · Structured Outputs · Files API) for <strong>OVO Hack 48: For the Creator Economy</strong>.
</p>

<p align="center">
  <a href="https://pulsecut-self.vercel.app"><img alt="Live Demo" src="https://img.shields.io/badge/Live%20Demo-pulsecut--self.vercel.app-6366f1?style=for-the-badge&logo=vercel&logoColor=white" /></a>
</p>

<p align="center">
  <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15-black?logo=next.js" />
  <img alt="Gemini 4 Hydrogen" src="https://img.shields.io/badge/Gemini-4%20Hydrogen-4285F4?logo=googlegemini&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-v4-38BDF8?logo=tailwindcss&logoColor=white" />
  <img alt="MIT License" src="https://img.shields.io/badge/License-MIT-10b981" />
</p>

---

## Live Application

**Try PulseCut live:** [https://pulsecut-self.vercel.app](https://pulsecut-self.vercel.app)

![PulseCut Retention Risk Timeline](./docs/pulsecut-timeline.png)

*(Runs instantly in **Demo Mode** without needing an API key; set `GEMINI_API_KEY` in your own deployment for live **Gemini 4 Hydrogen** multimodal analysis.)*

---

## Why PulseCut?

Every creator knows the sinking feeling of spending 15 hours filming and editing a video, hitting publish, and watching YouTube Studio's retention graph tank in the first 30 seconds.

**Analytics today are reactive** — platforms only tell you where viewers left *after* the video already lost momentum. **PulseCut flips that into a pre-publish debugger**: upload your rough cut (`.mp4`, `.mov`, `.webm`) or paste a timestamped script, and get a surgical, timestamped edit checklist before you export.

---

## Explainer Video

Watch the demo walkthrough on YouTube: [https://youtu.be/VeG01Fh8uhY?si=uPHJM0Ejei1TnXf4](https://youtu.be/VeG01Fh8uhY?si=uPHJM0Ejei1TnXf4)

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

### Prerequisites

- Node.js 20 or newer and npm
- Git
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) for live analysis (optional for Demo Mode)

### 1. Clone and install

```bash
git clone https://github.com/debojit-git/Pulsecut.git
cd Pulsecut
npm ci
```

### 2. Choose Demo Mode or live Gemini

**Demo Mode** works without an API key. Skip this step to try the built-in script analysis and hook rewrites immediately. Demo results are heuristic estimates. Uploaded videos in Demo Mode are not analyzed multimodally.

For live Gemini analysis, copy the example environment file.

macOS or Linux

```bash
cp .env.example .env.local
```

Windows PowerShell

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` and add your key.

```env
GEMINI_API_KEY=your_api_key_here
```

The app also accepts `GOOGLE_API_KEY`. The configured default model is `gemini-4-hydrogen`. If your account uses a different model supported by the Interactions API, set `GEMINI_MODEL` in `.env.local` to that model's ID. Keep API keys out of source control.

### 3. Start the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). If port 3000 is unavailable, use `npm run dev -- --port 5173` and open [http://localhost:5173](http://localhost:5173). On Windows, use `npm.cmd` in place of `npm` if PowerShell blocks the npm script.

### 4. Try a demo

1. Select **Tech Review**, **Coding Tutorial**, or **Creator Vlog**, or paste your own timestamped transcript.
2. Click **Debug Retention** to view scores and the retention risk timeline.
3. Select a timeline marker to inspect a segment. Review the first-30-second hook audit and click **Rewrite Hook**.
4. Review the timestamped edit checklist and use **Export** for CSV, Markdown, or JSON.

For a rough cut, select **Upload Draft Video** and choose an MP4, MOV, or WebM file up to 100 MB. Live video analysis requires a configured Gemini key and sends the video to Gemini for processing.

### Troubleshooting

- **Still seeing Demo Mode?** Check that `.env.local` is in the project root and restart the development server after changing it.
- **Live analysis fails?** Check your API key, model ID, and access to the Gemini APIs. Video processing can take longer than script analysis.
- **Need a production build?** Run `npm run build`, then `npm run start`.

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
