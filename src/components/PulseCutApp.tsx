"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ChevronDown,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Gauge,
  KeyRound,
  Scissors,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { InputWorkspace, type InputMode } from "./InputWorkspace";
import { RetentionTimeline } from "./RetentionTimeline";
import { HookAuditCard } from "./HookAuditCard";
import { HookRewriterPanel } from "./HookRewriterPanel";
import { FixChecklist } from "./FixChecklist";
import { SAMPLE_DRAFTS, type SampleDraft } from "@/lib/samples";
import {
  exportAsMarkdown,
  exportAsMarkerCsv,
  triggerFileDownload,
} from "@/lib/format";
import type { HookRewriteOption, RetentionAnalysis } from "@/lib/types";

interface ApiStatus {
  geminiConfigured: boolean;
  model: string;
  mode: "live-gemini" | "demo-fallback";
}

const PROGRESS_STAGES = [
  "Ingesting rough cut & timing cues…",
  "Auditing first-30-second hook & curiosity gap…",
  "Scanning pacing, tangents & pattern interrupts…",
  "Scoring retention risk timeline & edit fixes…",
];

function MetricCard({
  label,
  value,
  sub,
  tone = "default",
  icon: Icon,
}: {
  label: string;
  value: string;
  sub: string;
  tone?: "default" | "good" | "warn" | "bad" | "accent";
  icon: typeof Activity;
}) {
  const toneColor =
    tone === "good"
      ? "text-emerald-300"
      : tone === "warn"
        ? "text-amber-300"
        : tone === "bad"
          ? "text-rose-300"
          : tone === "accent"
            ? "text-indigo-300"
            : "text-[#f2f4f8]";

  return (
    <div className="rounded-2xl border border-[#202431] bg-[#0f1117] p-4 shadow-lg shadow-black/30">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-medium text-[#687185]">{label}</span>
        <Icon className="h-3.5 w-3.5 text-[#525b70]" />
      </div>
      <div className={`font-[family-name:var(--font-mono)] text-2xl font-bold tracking-tight ${toneColor}`}>
        {value}
      </div>
      <div className="mt-1 text-[11px] text-[#687185]">{sub}</div>
    </div>
  );
}

export function PulseCutApp() {
  const [status, setStatus] = useState<ApiStatus>({
    geminiConfigured: false,
    model: "gemini-4-hydrogen",
    mode: "demo-fallback",
  });

  const [inputMode, setInputMode] = useState<InputMode>("script");
  const [videoTitle, setVideoTitle] = useState(SAMPLE_DRAFTS[0].videoTitle);
  const [targetAudience, setTargetAudience] = useState(SAMPLE_DRAFTS[0].targetAudience);
  const [script, setScript] = useState(SAMPLE_DRAFTS[0].script);
  const [scriptDuration, setScriptDuration] = useState<number>(SAMPLE_DRAFTS[0].durationSeconds);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progressIdx, setProgressIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [analysis, setAnalysis] = useState<RetentionAnalysis | null>(null);
  const [activeTimestamp, setActiveTimestamp] = useState(0);
  const [selectedFixId, setSelectedFixId] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());

  const [isRewriting, setIsRewriting] = useState(false);
  const [hookRewrites, setHookRewrites] = useState<HookRewriteOption[] | null>(null);
  const [rewriteMode, setRewriteMode] = useState<"live-gemini" | "demo-fallback">("demo-fallback");
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Check whether GEMINI_API_KEY is configured on server
  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data: ApiStatus) => setStatus(data))
      .catch(() => {});
  }, []);

  // Manage local object URL for video preview
  useEffect(() => {
    if (!selectedFile) {
      setVideoPreviewUrl(null);
      setVideoDuration(0);
      return;
    }
    const url = URL.createObjectURL(selectedFile);
    setVideoPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  // Cycle progress text while analyzing
  useEffect(() => {
    if (!isAnalyzing) return;
    setProgressIdx(0);
    const timer = setInterval(() => {
      setProgressIdx((i) => Math.min(PROGRESS_STAGES.length - 1, i + 1));
    }, 1800);
    return () => clearInterval(timer);
  }, [isAnalyzing]);

  const handleLoadSample = (sample: SampleDraft) => {
    setInputMode("script");
    setVideoTitle(sample.videoTitle);
    setTargetAudience(sample.targetAudience);
    setScript(sample.script);
    setScriptDuration(sample.durationSeconds);
    setError(null);
  };

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    setError(null);
    setHookRewrites(null);
    setCompletedIds(new Set());
    setSelectedFixId(null);

    try {
      let res: Response;
      if (inputMode === "video" && selectedFile) {
        const fd = new FormData();
        fd.append("video", selectedFile);
        fd.append("videoTitle", videoTitle);
        fd.append("targetAudience", targetAudience);
        if (videoDuration > 0) fd.append("durationSeconds", String(Math.round(videoDuration)));
        res = await fetch("/api/analyze", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            videoTitle,
            targetAudience,
            script,
            durationSeconds: scriptDuration > 0 ? scriptDuration : undefined,
          }),
        });
      }

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || "Analysis failed. Please try again.");
      }

      setAnalysis(payload as RetentionAnalysis);
      setActiveTimestamp(0);
      if (payload.fixes?.[0]?.id) {
        setSelectedFixId(payload.fixes[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleRewriteHook = async () => {
    if (!analysis) return;
    setIsRewriting(true);
    setError(null);
    try {
      const res = await fetch("/api/rewrite-hook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoTitle: analysis.videoTitle,
          targetAudience: analysis.targetAudience,
          currentHook: analysis.hookAudit.openingExcerpt,
          biggestLeak: analysis.hookAudit.biggestLeak,
          executiveSummary: analysis.executiveSummary,
          previousInteractionId: analysis.interactionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to rewrite hook.");
      }
      setHookRewrites(data.hooks);
      setRewriteMode(data.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Hook rewrite failed.");
    } finally {
      setIsRewriting(false);
    }
  };

  const handleSeek = (seconds: number, fixId?: string) => {
    setActiveTimestamp(seconds);
    if (videoRef.current && !Number.isNaN(seconds)) {
      videoRef.current.currentTime = seconds;
    }
    if (fixId) {
      setSelectedFixId(fixId);
      const card = document.getElementById(`fix-card-${fixId}`);
      if (card) {
        card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  };

  const handleToggleComplete = (id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // Dynamic boosted score as user checks off edit fixes
  const recoveredLift = useMemo(() => {
    if (!analysis) return 0;
    return analysis.fixes
      .filter((f) => completedIds.has(f.id))
      .reduce((sum, f) => sum + f.predictedLiftPercent, 0);
  }, [analysis, completedIds]);

  const boostedScore = analysis ? Math.min(99, analysis.overallScore + recoveredLift) : 0;
  const criticalCount = analysis
    ? analysis.fixes.filter((f) => f.severity === "critical").length
    : 0;

  return (
    <div className="min-h-screen bg-[#08090c] text-[#f2f4f8]">
      {/* Top NLE Bar */}
      <header className="sticky top-0 z-30 border-b border-[#1c202c] bg-[#08090c]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
              <Scissors className="h-4.5 w-4.5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tracking-tight text-white">PulseCut</span>
                <span className="rounded-md bg-[#161a26] px-1.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium text-indigo-300 ring-1 ring-indigo-500/25">
                  RETENTION DEBUGGER
                </span>
              </div>
              <p className="hidden text-[11px] text-[#687185] sm:block">
                Catch viewer drop-offs before you hit publish
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium ring-1 ${
                status.geminiConfigured
                  ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                  : "bg-amber-500/10 text-amber-300 ring-amber-500/30"
              }`}
              title={
                status.geminiConfigured
                  ? `Live Gemini API (${status.model})`
                  : "Add GEMINI_API_KEY in .env.local to switch to live Gemini analysis"
              }
            >
              {status.geminiConfigured ? (
                <>
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Live · {status.model}
                </>
              ) : (
                <>
                  <KeyRound className="h-3 w-3" />
                  Demo Mode
                </>
              )}
            </span>

            {analysis && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowExportMenu((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#262c3e] bg-[#12151f] px-3 py-1.5 text-xs font-medium text-[#e4e8f1] transition hover:border-indigo-500/50 hover:bg-[#191d2b]"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-400" />
                  Export
                  <ChevronDown className="h-3.5 w-3.5 text-[#687185]" />
                </button>
                {showExportMenu && (
                  <div
                    className="absolute right-0 mt-2 w-56 rounded-xl border border-[#282f42] bg-[#10131c] p-1.5 shadow-2xl"
                    onMouseLeave={() => setShowExportMenu(false)}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        triggerFileDownload(
                          exportAsMarkerCsv(analysis),
                          `pulsecut-markers-${Date.now()}.csv`,
                          "text/csv",
                        );
                        setShowExportMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#e4e8f1] hover:bg-[#1b2030]"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" />
                      <div>
                        <div className="font-medium">NLE Marker CSV</div>
                        <div className="text-[10px] text-[#687185]">Premiere / DaVinci ready</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerFileDownload(
                          exportAsMarkdown(analysis, completedIds),
                          `pulsecut-edit-sheet-${Date.now()}.md`,
                          "text/markdown",
                        );
                        setShowExportMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#e4e8f1] hover:bg-[#1b2030]"
                    >
                      <FileText className="h-3.5 w-3.5 text-indigo-400" />
                      <div>
                        <div className="font-medium">Markdown Edit Sheet</div>
                        <div className="text-[10px] text-[#687185]">Includes checked fixes</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerFileDownload(
                          JSON.stringify(analysis, null, 2),
                          `pulsecut-analysis-${Date.now()}.json`,
                          "application/json",
                        );
                        setShowExportMenu(false);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs text-[#e4e8f1] hover:bg-[#1b2030]"
                    >
                      <FileCode2 className="h-3.5 w-3.5 text-amber-300" />
                      <div>
                        <div className="font-medium">Raw JSON Payload</div>
                        <div className="text-[10px] text-[#687185]">Full schema export</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-5 py-7">
        {/* Hero Header */}
        {!analysis && (
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-300">
              <Sparkles className="h-3 w-3" />
              Powered by Gemini 4 Hydrogen · Interactions API
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Debug your video retention{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-emerald-300 bg-clip-text text-transparent">
                before you hit publish.
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#8d96aa]">
              Upload a rough cut or paste a timestamped script. PulseCut flags slow intros,
              rambling tangents, and missing pattern interrupts with exact edit fixes and
              one-click hook rewrites.
            </p>
          </div>
        )}

        {/* Input Panel */}
        <InputWorkspace
          mode={inputMode}
          onModeChange={setInputMode}
          videoTitle={videoTitle}
          onVideoTitleChange={setVideoTitle}
          targetAudience={targetAudience}
          onTargetAudienceChange={setTargetAudience}
          script={script}
          onScriptChange={setScript}
          selectedFile={selectedFile}
          onSelectFile={setSelectedFile}
          videoDuration={videoDuration}
          onLoadSample={handleLoadSample}
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          progressStage={PROGRESS_STAGES[progressIdx]}
          geminiConfigured={status.geminiConfigured}
          error={error}
        />

        {/* Video Preview Monitor (when a local video file is uploaded) */}
        {videoPreviewUrl && (
          <section className="overflow-hidden rounded-2xl border border-[#202431] bg-[#0f1117]">
            <div className="flex items-center justify-between border-b border-[#1c202c] px-4 py-2.5 text-xs">
              <span className="font-medium text-[#cbd2e0]">Rough-Cut Monitor</span>
              <span className="font-[family-name:var(--font-mono)] text-[11px] text-[#687185]">
                Synced with Retention Risk Timeline
              </span>
            </div>
            <video
              ref={videoRef}
              src={videoPreviewUrl}
              controls
              onLoadedMetadata={(e) => {
                setVideoDuration(e.currentTarget.duration || 0);
              }}
              onTimeUpdate={(e) => {
                setActiveTimestamp(Math.floor(e.currentTarget.currentTime || 0));
              }}
              className="max-h-[420px] w-full bg-black object-contain"
            />
          </section>
        )}

        {/* Analysis Dashboard */}
        {analysis && (
          <div className="space-y-6">
            {/* Analysis Summary Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#232838] bg-[#0f1117] px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-white">{analysis.videoTitle}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${
                      analysis.mode === "live-gemini"
                        ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
                        : "bg-amber-500/15 text-amber-300 ring-amber-500/30"
                    }`}
                  >
                    {analysis.mode === "live-gemini" ? `Gemini Live · ${analysis.modelUsed}` : "Demo Fallback Analysis"}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#9aa3b5]">
                  {analysis.executiveSummary}
                </p>
              </div>
              {recoveredLift > 0 && (
                <div className="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-right">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                    Fixes Applied
                  </div>
                  <div className="font-[family-name:var(--font-mono)] text-sm font-bold text-emerald-200">
                    +{recoveredLift}% recovered
                  </div>
                </div>
              )}
            </div>

            {/* Top Metrics Strip */}
            <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-5">
              <MetricCard
                label="Retention Score"
                value={`${boostedScore}/100`}
                sub={
                  recoveredLift > 0
                    ? `Up from ${analysis.overallScore} after edits`
                    : `Duration ${analysis.totalDurationLabel}`
                }
                tone={boostedScore >= 75 ? "good" : boostedScore >= 55 ? "warn" : "bad"}
                icon={Activity}
              />
              <MetricCard
                label="30s Hook Score"
                value={`${analysis.hookAudit.score}/100`}
                sub={`~${analysis.estimatedRetentionAt30s}% still watching @ 0:30`}
                tone={
                  analysis.hookAudit.score >= 75
                    ? "good"
                    : analysis.hookAudit.score >= 55
                      ? "warn"
                      : "bad"
                }
                icon={Sparkles}
              />
              <MetricCard
                label="Speaking Pace"
                value={`${analysis.avgWpm}`}
                sub="Words/min (sweet spot 150–185)"
                tone={analysis.avgWpm >= 145 && analysis.avgWpm <= 190 ? "good" : "warn"}
                icon={Gauge}
              />
              <MetricCard
                label="Critical Drop-Offs"
                value={`${criticalCount}`}
                sub={`${analysis.fixes.length} total timeline markers`}
                tone={criticalCount === 0 ? "good" : criticalCount >= 2 ? "bad" : "warn"}
                icon={Users}
              />
              <div className="col-span-2 lg:col-span-1">
                <MetricCard
                  label="Potential Lift"
                  value={`+${analysis.potentialLiftPercent}%`}
                  sub={`Est. completion ${analysis.estimatedCompletionRate}% → ${Math.min(95, analysis.estimatedCompletionRate + Math.round(analysis.potentialLiftPercent * 0.6))}%`}
                  tone="accent"
                  icon={TrendingUp}
                />
              </div>
            </div>

            {/* Interactive Retention Risk Timeline + Curve */}
            <RetentionTimeline
              analysis={analysis}
              activeTimestamp={activeTimestamp}
              selectedFixId={selectedFixId}
              onSeek={handleSeek}
            />

            {/* First-30-Second Hook Audit */}
            <HookAuditCard
              audit={analysis.hookAudit}
              onRewrite={handleRewriteHook}
              isRewriting={isRewriting}
              hasRewrites={Boolean(hookRewrites)}
            />

            {/* One-Click Hook Rewriter Panel */}
            {hookRewrites && (
              <HookRewriterPanel
                hooks={hookRewrites}
                mode={rewriteMode}
                onClose={() => setHookRewrites(null)}
              />
            )}

            {/* Timestamped Edit Fix Checklist */}
            <FixChecklist
              fixes={analysis.fixes}
              completedIds={completedIds}
              selectedFixId={selectedFixId}
              onToggleComplete={handleToggleComplete}
              onJumpToTimestamp={handleSeek}
            />
          </div>
        )}
      </main>
    </div>
  );
}
