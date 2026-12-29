import { countWords, formatTimestamp, parseTimestampToSeconds } from "./format";
import type {
  EditFix,
  HookRewriteOption,
  RetentionAnalysis,
  RetentionCurvePoint,
  RetentionSegment,
  RiskLevel,
} from "./types";

interface ParsedCue {
  startSeconds: number;
  endSeconds: number;
  text: string;
}

const FLUFF_PATTERNS = [
  /\bhey guys\b/i,
  /\bwhat is up\b/i,
  /\bwelcome back\b/i,
  /\bif you'?re new here\b/i,
  /\bmake sure to (?:hit|like|subscribe)\b/i,
  /\bin today'?s video\b/i,
  /\bbefore we (?:jump in|start|show you)\b/i,
  /\bso anyway\b/i,
];

const TANGENT_PATTERNS = [
  /\bside story\b/i,
  /\breminded me of\b/i,
  /\bpelican case\b/i,
  /\bscrolling through\b/i,
  /\bold bootcamp\b/i,
  /\bfor a minute\b/i,
  /\bphysics\b/i,
  /\bconceptually\b/i,
  /\bback in \d{4}\b/i,
  /\bbasically\b/i,
];

const PAYOFF_PATTERNS = [
  /\bfinally look\b/i,
  /\bboom\b/i,
  /\bhere is where\b/i,
  /\bdown from\b/i,
  /\bactually broke\b/i,
  /\bproved it worked\b/i,
  /\brule of thumb\b/i,
  /\blook closely\b/i,
  /\bcan you tell\b/i,
];

function parseScriptIntoCues(script: string, fallbackDurationSeconds: number): ParsedCue[] {
  const lines = script
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const raw: { startSeconds: number; text: string }[] = [];
  const tsRegex = /^\[?(\d{1,2}:\d{2}(?::\d{2})?)\]?\s*[-–—]?\s*(.+)$/;

  for (const line of lines) {
    const match = line.match(tsRegex);
    if (match) {
      const startSeconds = parseTimestampToSeconds(match[1]);
      if (startSeconds >= 0) {
        raw.push({ startSeconds, text: match[2].trim() });
      } else if (raw.length > 0) {
        raw[raw.length - 1].text += ` ${line}`;
      } else {
        raw.push({ startSeconds: 0, text: line });
      }
    } else if (raw.length > 0) {
      raw[raw.length - 1].text += ` ${line}`;
    } else {
      raw.push({ startSeconds: 0, text: line });
    }
  }

  // Timestamped drafts can be pasted out of order. Normalize them before
  // deriving cue end times so the timeline and total duration stay consistent.
  raw.sort((a, b) => a.startSeconds - b.startSeconds);

  if (raw.length === 0) {
    return [
      {
        startSeconds: 0,
        endSeconds: Math.max(30, fallbackDurationSeconds),
        text: script.trim() || "Draft video upload analyzed in demo mode.",
      },
    ];
  }

  // If no timestamps were present across multiple lines, distribute evenly
  const allZero = raw.length > 1 && raw.every((item) => item.startSeconds === 0);
  if (allZero) {
    const totalWords = Math.max(1, countWords(script));
    const estDuration =
      fallbackDurationSeconds > 0
        ? fallbackDurationSeconds
        : Math.max(45, Math.round((totalWords / 155) * 60));
    let cursor = 0;
    return raw.map((item) => {
      const share = Math.max(8, Math.round((countWords(item.text) / totalWords) * estDuration));
      const cue = {
        startSeconds: cursor,
        endSeconds: Math.min(estDuration, cursor + share),
        text: item.text,
      };
      cursor = cue.endSeconds;
      return cue;
    });
  }

  const lastStart = raw[raw.length - 1].startSeconds;
  const lastWords = countWords(raw[raw.length - 1].text);
  const inferredEnd = Math.max(
    fallbackDurationSeconds,
    lastStart + Math.max(15, Math.round((lastWords / 155) * 60)),
  );

  return raw.map((item, idx) => {
    const nextStart = idx < raw.length - 1 ? raw[idx + 1].startSeconds : inferredEnd;
    return {
      startSeconds: item.startSeconds,
      endSeconds: Math.max(item.startSeconds + 8, nextStart),
      text: item.text,
    };
  });
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function summarizeTitle(text: string, idx: number): string {
  const cleaned = text.replace(/["“”]/g, "").trim();
  const words = cleaned.split(/\s+/).slice(0, 5).join(" ");
  if (idx === 0) return "Opening Hook";
  return words.length > 0 ? `${words}…` : `Segment ${idx + 1}`;
}

export function runDemoRetentionAnalysis(input: {
  videoTitle: string;
  targetAudience?: string;
  script?: string;
  durationSeconds?: number;
  sourceType: "video" | "script";
  fileName?: string;
}): RetentionAnalysis {
  const title = input.videoTitle.trim() || input.fileName || "Untitled Draft Video";
  const hasScript = Boolean(input.script && input.script.trim().length > 0);
  const sourceText = hasScript
    ? input.script!.trim()
    : `[0:00] Draft rough cut uploaded (${input.fileName ?? "video.mp4"}). Opening introduces the creator before delivering the core visual promise.\n[0:24] Setup and background context runs slightly long with a static talking-head shot.\n[0:58] Main comparison and payoff moment lands with strong visual contrast and sharper pacing.\n[1:35] Extended technical explanation without B-roll creates a mid-video retention dip.\n[2:12] Final takeaway and call to action wrap cleanly.`;

  const cues = parseScriptIntoCues(sourceText, input.durationSeconds ?? 165);
  const totalDuration = Math.max(30, cues[cues.length - 1].endSeconds);
  const totalWords = Math.max(40, countWords(sourceText));
  const avgWpm = clamp((totalWords / totalDuration) * 60, 118, 215);

  const openingCue = cues[0];
  const openingHasFluff = FLUFF_PATTERNS.some((rx) => rx.test(openingCue.text));
  const firstPayoffCue =
    cues.find((c) => PAYOFF_PATTERNS.some((rx) => rx.test(c.text))) ??
    cues[Math.min(2, cues.length - 1)];
  const firstPayoffSeconds = firstPayoffCue.startSeconds;

  const segments: RetentionSegment[] = [];
  const fixes: EditFix[] = [];

  cues.forEach((cue, idx) => {
    const dur = Math.max(6, cue.endSeconds - cue.startSeconds);
    const words = countWords(cue.text);
    const wpm = clamp((words / dur) * 60, 105, 225);
    const hasFluff = FLUFF_PATTERNS.some((rx) => rx.test(cue.text));
    const hasTangent = TANGENT_PATTERNS.some((rx) => rx.test(cue.text));
    const hasPayoff = PAYOFF_PATTERNS.some((rx) => rx.test(cue.text));

    let riskLevel: RiskLevel = "low";
    let segScore = 82;

    if (idx === 0 && hasFluff) {
      riskLevel = "high";
      segScore = 44;
    } else if (hasTangent && dur >= 18) {
      riskLevel = "high";
      segScore = 48;
    } else if (hasTangent || (dur >= 34 && !hasPayoff) || wpm < 126) {
      riskLevel = "medium";
      segScore = 64;
    } else if (hasPayoff) {
      riskLevel = "low";
      segScore = 91;
    }

    segments.push({
      id: `seg-${idx + 1}`,
      startSeconds: cue.startSeconds,
      endSeconds: cue.endSeconds,
      startLabel: formatTimestamp(cue.startSeconds),
      endLabel: formatTimestamp(cue.endSeconds),
      title:
        idx === 0
          ? hasFluff
            ? "Slow Greeting Intro"
            : "Strong Cold Open"
          : hasPayoff
            ? "High-Retention Payoff"
            : hasTangent
              ? "Momentum-Draining Tangent"
              : summarizeTitle(cue.text, idx),
      riskLevel,
      retentionScore: segScore,
      wpm,
      summary: cue.text.slice(0, 150) + (cue.text.length > 150 ? "…" : ""),
    });

    if (idx === 0 && hasFluff) {
      fixes.push({
        id: `fix-${fixes.length + 1}`,
        timestampSeconds: cue.startSeconds,
        endSeconds: cue.endSeconds,
        timestampLabel: formatTimestamp(cue.startSeconds),
        durationToCutSeconds: Math.min(dur, 12),
        severity: "critical",
        category: "hook",
        headline: `Cut the ${Math.min(dur, 12)}-second greeting & subscribe ask in the opening`,
        whyViewersLeave:
          "Viewers who clicked for the promised payoff abandon videos that spend the first 10+ seconds on channel intros before confirming what they'll see.",
        recommendedFix:
          "Open straight on the sharpest proof frame or tension question tied directly to your title, and move the intro/subscribe ask after the first payoff.",
        patternInterruptIdea:
          "Frame-1 split-screen teaser + punchy 3-word caption overlay + subtle riser hit at 0:02.",
        predictedLiftPercent: 11,
      });
    } else if (hasTangent) {
      const cutAmt = Math.min(Math.max(8, Math.round(dur * 0.6)), 24);
      fixes.push({
        id: `fix-${fixes.length + 1}`,
        timestampSeconds: cue.startSeconds,
        endSeconds: cue.endSeconds,
        timestampLabel: formatTimestamp(cue.startSeconds),
        durationToCutSeconds: cutAmt,
        severity: dur >= 22 ? "critical" : "warning",
        category: "tangent",
        headline: `Trim this ${cutAmt}-second detour before the next proof point`,
        whyViewersLeave:
          "This block drifts away from the core promise in your title and stalls forward momentum right when viewers expect a payoff.",
        recommendedFix:
          "Compress the backstory into a single 4-second voiceover line over B-roll, or cut it entirely and jump straight to the next result.",
        patternInterruptIdea:
          "Smash-cut straight to the visual proof with a quick whoosh SFX and on-screen metric callout.",
        predictedLiftPercent: dur >= 22 ? 8 : 5,
      });
    } else if (dur >= 30 && !hasPayoff) {
      fixes.push({
        id: `fix-${fixes.length + 1}`,
        timestampSeconds: cue.startSeconds + 10,
        endSeconds: cue.endSeconds,
        timestampLabel: formatTimestamp(cue.startSeconds + 10),
        durationToCutSeconds: 0,
        severity: "warning",
        category: "pattern_interrupt",
        headline: `Break up this ${dur}-second stretch with a visual pattern interrupt`,
        whyViewersLeave:
          "Long unbroken explanation blocks with no scene change trigger passive fatigue and cause gradual mid-video bleed.",
        recommendedFix:
          "Insert a 1.1x punch-in zoom, animated bullet callout, or quick side-by-side comparison halfway through this segment.",
        patternInterruptIdea:
          "Drop music bed briefly for 0.8s, flash a bold key-stat card, then re-enter with fresh B-roll.",
        predictedLiftPercent: 4,
      });
    } else if (hasPayoff) {
      fixes.push({
        id: `fix-${fixes.length + 1}`,
        timestampSeconds: cue.startSeconds,
        endSeconds: cue.endSeconds,
        timestampLabel: formatTimestamp(cue.startSeconds),
        durationToCutSeconds: 0,
        severity: "strength",
        category: "payoff",
        headline: "Strong payoff moment — protect this beat and tease it earlier",
        whyViewersLeave:
          "Nothing to fix here: this concrete reveal delivers on the viewer's curiosity and re-anchors watch time.",
        recommendedFix:
          "Consider flashing a 1.5-second preview of this moment inside the first 5 seconds so more viewers stay long enough to reach it.",
        patternInterruptIdea:
          "Add a crisp A/B comparison label or subtle zoom emphasis on the exact reveal frame.",
        predictedLiftPercent: 0,
      });
    }
  });

  // Ensure at least 4 useful cards exist
  if (fixes.filter((f) => f.severity === "strength").length === 0 && segments.length > 0) {
    const best = segments.reduce((a, b) => (b.retentionScore > a.retentionScore ? b : a));
    fixes.push({
      id: `fix-${fixes.length + 1}`,
      timestampSeconds: best.startSeconds,
      timestampLabel: best.startLabel,
      durationToCutSeconds: 0,
      severity: "strength",
      category: "payoff",
      headline: "Keep this pacing anchor intact",
      whyViewersLeave: "No drop-off trigger detected here—momentum is clear and specific.",
      recommendedFix:
        "Use a brief audio tease of this segment earlier in the edit to pull viewers through slower setup beats.",
      patternInterruptIdea: "Highlight the key takeaway with clean lower-third typography.",
      predictedLiftPercent: 0,
    });
  }

  if (firstPayoffSeconds >= 35 && !fixes.some((f) => f.category === "payoff" && f.severity !== "strength")) {
    fixes.push({
      id: `fix-${fixes.length + 1}`,
      timestampSeconds: Math.min(28, Math.round(firstPayoffSeconds / 2)),
      timestampLabel: formatTimestamp(Math.min(28, Math.round(firstPayoffSeconds / 2))),
      durationToCutSeconds: 0,
      severity: "warning",
      category: "payoff",
      headline: `First concrete payoff waits until ${formatTimestamp(firstPayoffSeconds)} — pull a teaser forward`,
      whyViewersLeave:
        "Viewers rarely wait more than 30 seconds for proof that the title's promise will actually be delivered.",
      recommendedFix:
        "Drop a 2-second flash-forward clip or sharp stake statement at 0:08 before entering the setup.",
      patternInterruptIdea: "Quick match-cut flash of the end result with a subtle ticking pulse.",
      predictedLiftPercent: 6,
    });
  }

  if (fixes.length < 4) {
    const mid = Math.round(totalDuration * 0.65);
    fixes.push({
      id: `fix-${fixes.length + 1}`,
      timestampSeconds: mid,
      timestampLabel: formatTimestamp(mid),
      durationToCutSeconds: 0,
      severity: "warning",
      category: "cta",
      headline: "Tighten the bridge into your ending call-to-action",
      whyViewersLeave:
        "Phrases that signal 'the video is wrapping up' cause sharp final-30-second swipe-aways before the next-video handoff.",
      recommendedFix:
        "Pivot directly from your final insight into the specific curiosity gap of your next recommended video with zero goodbye phrasing.",
      patternInterruptIdea: "Snap directly to the end-screen card while the last sentence is still landing.",
      predictedLiftPercent: 3,
    });
  }

  fixes.sort((a, b) => a.timestampSeconds - b.timestampSeconds);

  // Build smooth predicted retention curve
  const pointCount = Math.min(18, Math.max(8, Math.round(totalDuration / 12)));
  const retentionCurve: RetentionCurvePoint[] = [];
  let current = 100;
  let benchmark = 100;

  for (let i = 0; i <= pointCount; i++) {
    const sec = Math.round((i / pointCount) * totalDuration);
    const activeSeg =
      segments.find((s) => sec >= s.startSeconds && sec <= s.endSeconds) ??
      segments[segments.length - 1];
    if (i > 0) {
      const baseDrop = i === 1 ? (openingHasFluff ? 19 : 9) : 3.2;
      const riskMultiplier =
        activeSeg.riskLevel === "high" ? 1.85 : activeSeg.riskLevel === "medium" ? 1.2 : 0.6;
      current = Math.max(18, current - baseDrop * riskMultiplier);
      benchmark = Math.max(28, benchmark - (i === 1 ? 10 : 3.4));
    }
    retentionCurve.push({
      seconds: sec,
      label: formatTimestamp(sec),
      predictedRetention: Math.round(current),
      benchmarkRetention: Math.round(benchmark),
      riskLevel: activeSeg.riskLevel,
    });
  }

  const criticalCount = fixes.filter((f) => f.severity === "critical").length;
  const warningCount = fixes.filter((f) => f.severity === "warning").length;

  const hookClarity = openingHasFluff ? 56 : 84;
  const hookCuriosity = openingHasFluff ? 42 : 86;
  const hookPacing = clamp(100 - Math.abs(avgWpm - 165) * 0.9, 45, 95);
  const payoffTiming = clamp(100 - Math.max(0, firstPayoffSeconds - 18) * 1.4, 28, 96);
  const hookScore = clamp(
    hookClarity * 0.25 + hookCuriosity * 0.35 + hookPacing * 0.15 + payoffTiming * 0.25,
    30,
    96,
  );

  const overallScore = clamp(
    90 - criticalCount * 13 - warningCount * 6 - (openingHasFluff ? 8 : 0) + (hasScript ? 0 : -2),
    32,
    94,
  );

  const retentionAt30s =
    retentionCurve.reduce((closest, p) =>
      Math.abs(p.seconds - 30) < Math.abs(closest.seconds - 30) ? p : closest,
    ).predictedRetention ?? 62;

  const potentialLiftPercent = Math.min(
    28,
    fixes.reduce((sum, f) => sum + f.predictedLiftPercent, 0),
  );

  return {
    videoTitle: title,
    targetAudience: input.targetAudience?.trim() || "YouTube creators & viewers",
    totalDurationSeconds: totalDuration,
    totalDurationLabel: formatTimestamp(totalDuration),
    overallScore,
    avgWpm,
    estimatedRetentionAt30s: retentionAt30s,
    estimatedCompletionRate: retentionCurve[retentionCurve.length - 1]?.predictedRetention ?? 34,
    potentialLiftPercent,
    executiveSummary: openingHasFluff
      ? `Your draft buries its strongest payoff behind a slow opening and ${criticalCount} high-risk segment${criticalCount === 1 ? "" : "s"}. Tightening the first 30 seconds and trimming flagged tangents can recover an estimated +${potentialLiftPercent}% retention.`
      : `Solid core narrative with clear momentum peaks. Focus on breaking up the ${warningCount} slower stretch${warningCount === 1 ? "" : "es"} with pattern interrupts to push average watch time higher.`,
    hookAudit: {
      score: hookScore,
      clarityScore: hookClarity,
      curiosityGapScore: hookCuriosity,
      pacingScore: hookPacing,
      payoffTimingScore: payoffTiming,
      wpm: clamp((countWords(openingCue.text) / Math.max(8, openingCue.endSeconds - openingCue.startSeconds)) * 60, 110, 220),
      firstPayoffSeconds,
      openingExcerpt: openingCue.text.slice(0, 220),
      verdict: openingHasFluff
        ? "Greeting fluff delays your click promise and leaks viewers before the real video starts."
        : "Tight cold open with strong immediate tension—minor visual polish will lock in even more viewers.",
      biggestLeak: openingHasFluff
        ? `Opening spends ~${Math.min(14, Math.max(8, openingCue.endSeconds))}s on intro chatter before validating the title.`
        : firstPayoffSeconds > 30
          ? `First proof point arrives at ${formatTimestamp(firstPayoffSeconds)} — tease it earlier inside the first 10 seconds.`
          : "Add a crisp visual change at 0:04 to double down on curiosity.",
    },
    segments,
    fixes,
    retentionCurve,
    mode: "demo-fallback",
    sourceType: input.sourceType,
    modelUsed: "demo-heuristics (add GEMINI_API_KEY for live Gemini 4 Hydrogen)",
    analyzedAt: new Date().toISOString(),
  };
}

export function runDemoHookRewrites(input: {
  videoTitle: string;
  targetAudience?: string;
  currentHook?: string;
}): HookRewriteOption[] {
  const title = input.videoTitle.trim() || "this video";
  const rawAudience = input.targetAudience?.trim() || "creators";
  const audience =
    rawAudience.startsWith("YouTube") || /^[A-Z]{2,}/.test(rawAudience)
      ? rawAudience
      : rawAudience.charAt(0).toLowerCase() + rawAudience.slice(1);

  return [
    {
      id: "hook-curiosity",
      angle: "Curiosity Gap",
      hookScript: `Everybody told me "${title}" was a no-brainer — until one brutal moment in the middle completely flipped the result. Let me show you the exact frame where everything changed.`,
      visualDirection:
        "Frame 1: Hard cut to a blurred spoiler frame of the climax with a bold red arrow and subtle low boom SFX. Snap sharp at 0:04.",
      estimatedDurationSeconds: 11,
      estimatedWpm: 168,
      predictedRetentionLiftPercent: 14,
      whyItWorks:
        "Validates the title in under 3 seconds and opens a specific unresolved question viewers have to stay to close.",
    },
    {
      id: "hook-cold-open",
      angle: "Cold-Open Result",
      hookScript: `Stop and watch this exact 4-second clip right here. That single mistake almost ruined the entire project — and fixing it took less than two minutes. Here's how we got here.`,
      visualDirection:
        "Start mid-action on your highest-energy reveal clip at full audio, freeze-frame on the mistake at 0:03 with a crisp camera shutter sound.",
      estimatedDurationSeconds: 10,
      estimatedWpm: 174,
      predictedRetentionLiftPercent: 17,
      whyItWorks:
        "Drops viewers directly into the payoff proof first, eliminating dead intro air and proving the video delivers real value immediately.",
    },
    {
      id: "hook-contrarian",
      angle: "Contrarian Snap",
      hookScript: `Most ${audience} are doing this completely backwards — and it's quietly costing them half their results. I put the common advice head-to-head with the faster approach, and the gap wasn't even close.`,
      visualDirection:
        "Tight punch-in shot with bold high-contrast split caption ('WHAT MOST DO' vs 'REAL RESULT'), cutting to side-by-side proof on beat 3.",
      estimatedDurationSeconds: 12,
      estimatedWpm: 165,
      predictedRetentionLiftPercent: 12,
      whyItWorks:
        "Triggers immediate self-check curiosity in your exact target audience without relying on greetings or hype filler.",
    },
  ];
}
