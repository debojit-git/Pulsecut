"use client";

import { Loader2, Sparkles, Timer, Zap } from "lucide-react";
import type { HookAudit } from "@/lib/types";
import { formatTimestamp } from "@/lib/format";

interface HookAuditCardProps {
  audit: HookAudit;
  onRewrite: () => void;
  isRewriting: boolean;
  hasRewrites: boolean;
}

function ScoreMeter({ label, score }: { label: string; score: number }) {
  const color =
    score >= 78 ? "bg-emerald-400" : score >= 58 ? "bg-amber-400" : "bg-rose-400";
  const textColor =
    score >= 78 ? "text-emerald-300" : score >= 58 ? "text-amber-300" : "text-rose-300";

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#9aa3b5]">{label}</span>
        <span className={`font-[family-name:var(--font-mono)] font-semibold ${textColor}`}>
          {score}
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1e2230]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(100, Math.max(4, score))}%` }}
        />
      </div>
    </div>
  );
}

export function HookAuditCard({
  audit,
  onRewrite,
  isRewriting,
  hasRewrites,
}: HookAuditCardProps) {
  const badgeColor =
    audit.score >= 78
      ? "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30"
      : audit.score >= 58
        ? "bg-amber-500/15 text-amber-300 ring-amber-500/30"
        : "bg-rose-500/15 text-rose-300 ring-rose-500/30";

  return (
    <section className="rounded-2xl border border-[#202431] bg-[#0f1117] p-5 shadow-2xl shadow-black/40">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#f2f4f8]">
              First-30-Second Hook Audit
            </h2>
            <p className="text-xs text-[#687185]">{audit.verdict}</p>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1 font-[family-name:var(--font-mono)] text-xs font-semibold ring-1 ${badgeColor}`}
        >
          {audit.score}/100
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <ScoreMeter label="Clarity" score={audit.clarityScore} />
        <ScoreMeter label="Curiosity Gap" score={audit.curiosityGapScore} />
        <ScoreMeter label="Pacing" score={audit.pacingScore} />
        <ScoreMeter label="Payoff Timing" score={audit.payoffTimingScore} />
      </div>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-[#1d2230] bg-[#131620] px-3.5 py-2.5">
          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-[#687185]">
            <Timer className="h-3.5 w-3.5 text-indigo-400" />
            Opening Metrics
          </div>
          <div className="flex items-center gap-4 font-[family-name:var(--font-mono)] text-xs text-[#f2f4f8]">
            <span>{audit.wpm} WPM</span>
            <span className="text-[#2e3447]">|</span>
            <span>Payoff @ {formatTimestamp(audit.firstPayoffSeconds)}</span>
          </div>
        </div>
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 px-3.5 py-2.5">
          <div className="mb-1 text-[11px] font-medium text-rose-300">Biggest Leak</div>
          <p className="text-xs leading-relaxed text-[#d7dce8]">{audit.biggestLeak}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#202431] bg-[#0a0c11] p-3.5">
        <div className="min-w-0 flex-1">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#687185]">
            Detected Opening
          </div>
          <p className="line-clamp-2 text-xs italic leading-relaxed text-[#9aa3b5]">
            &ldquo;{audit.openingExcerpt}&rdquo;
          </p>
        </div>
        <button
          type="button"
          onClick={onRewrite}
          disabled={isRewriting}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRewriting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Rewriting…
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              {hasRewrites ? "Regenerate Hooks" : "Rewrite Hook"}
            </>
          )}
        </button>
      </div>
    </section>
  );
}
