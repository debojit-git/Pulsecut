"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clapperboard,
  Flame,
  Play,
  Scissors,
  Square,
  CheckSquare,
} from "lucide-react";
import type { EditFix, FixSeverity } from "@/lib/types";

interface FixChecklistProps {
  fixes: EditFix[];
  completedIds: Set<string>;
  selectedFixId: string | null;
  onToggleComplete: (id: string) => void;
  onJumpToTimestamp: (seconds: number, fixId: string) => void;
}

const SEVERITY_CONFIG: Record<
  FixSeverity,
  {
    label: string;
    border: string;
    badge: string;
    icon: typeof Flame;
  }
> = {
  critical: {
    label: "Critical Cut",
    border: "border-rose-500/35 hover:border-rose-500/60",
    badge: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
    icon: Flame,
  },
  warning: {
    label: "Tighten / Interrupt",
    border: "border-amber-500/30 hover:border-amber-500/55",
    badge: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
    icon: AlertTriangle,
  },
  strength: {
    label: "Keep This Beat",
    border: "border-emerald-500/30 hover:border-emerald-500/55",
    badge: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
    icon: CheckCircle2,
  },
};

const CATEGORY_LABELS: Record<EditFix["category"], string> = {
  hook: "Hook",
  tangent: "Tangent",
  pacing: "Pacing",
  pattern_interrupt: "Pattern Interrupt",
  payoff: "Payoff",
  clarity: "Clarity",
  cta: "CTA / Outro",
};

export function FixChecklist({
  fixes,
  completedIds,
  selectedFixId,
  onToggleComplete,
  onJumpToTimestamp,
}: FixChecklistProps) {
  const [filter, setFilter] = useState<"all" | FixSeverity>("all");

  const filtered = filter === "all" ? fixes : fixes.filter((f) => f.severity === filter);
  const actionable = fixes.filter((f) => f.severity !== "strength");
  const doneActionable = actionable.filter((f) => completedIds.has(f.id)).length;
  const progressPct =
    actionable.length > 0 ? Math.round((doneActionable / actionable.length) * 100) : 100;

  return (
    <section className="rounded-2xl border border-[#202431] bg-[#0f1117] p-5 shadow-2xl shadow-black/40">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30">
            <Scissors className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#f2f4f8]">
              Timestamped Edit Fix Checklist
            </h2>
            <p className="text-xs text-[#687185]">
              {doneActionable} of {actionable.length} retention fixes checked off ({progressPct}%)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-xl border border-[#202431] bg-[#0a0c11] p-1">
          {(["all", "critical", "warning", "strength"] as const).map((tab) => {
            const active = filter === tab;
            const count =
              tab === "all" ? fixes.length : fixes.filter((f) => f.severity === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-medium capitalize transition ${
                  active
                    ? "bg-[#1e2332] text-[#f2f4f8] shadow-sm"
                    : "text-[#687185] hover:text-[#cbd2e0]"
                }`}
              >
                {tab} <span className="font-[family-name:var(--font-mono)] opacity-70">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Checklist Progress Bar */}
      <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-[#1a1e29]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="space-y-3">
        {filtered.map((fix) => {
          const cfg = SEVERITY_CONFIG[fix.severity];
          const Icon = cfg.icon;
          const isDone = completedIds.has(fix.id);
          const isSelected = selectedFixId === fix.id;

          return (
            <article
              key={fix.id}
              id={`fix-card-${fix.id}`}
              className={`rounded-xl border bg-[#0b0d13] p-4 transition-all ${cfg.border} ${
                isSelected ? "ring-2 ring-indigo-500/70 bg-[#101421]" : ""
              } ${isDone ? "opacity-60" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  {fix.severity !== "strength" ? (
                    <button
                      type="button"
                      onClick={() => onToggleComplete(fix.id)}
                      className="mt-0.5 shrink-0 text-[#687185] transition hover:text-emerald-400"
                      aria-label={isDone ? "Mark fix incomplete" : "Mark fix complete"}
                    >
                      {isDone ? (
                        <CheckSquare className="h-4.5 w-4.5 text-emerald-400" />
                      ) : (
                        <Square className="h-4.5 w-4.5" />
                      )}
                    </button>
                  ) : (
                    <div className="mt-0.5 shrink-0 text-emerald-400">
                      <CheckCircle2 className="h-4.5 w-4.5" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToTimestamp(fix.timestampSeconds, fix.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-indigo-500/35 bg-indigo-500/10 px-2 py-0.5 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-indigo-300 transition hover:bg-indigo-500/20"
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        {fix.timestampLabel}
                      </button>

                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ${cfg.badge}`}
                      >
                        <Icon className="h-2.5 w-2.5" />
                        {cfg.label}
                      </span>

                      <span className="rounded-md bg-[#181c28] px-2 py-0.5 text-[10px] font-medium text-[#9aa3b5]">
                        {CATEGORY_LABELS[fix.category]}
                      </span>

                      {fix.durationToCutSeconds > 0 && (
                        <span className="font-[family-name:var(--font-mono)] text-[10px] text-rose-300">
                          Cut ~{fix.durationToCutSeconds}s
                        </span>
                      )}
                    </div>

                    <h3
                      className={`text-sm font-semibold leading-snug text-[#f2f4f8] ${
                        isDone ? "line-through decoration-emerald-400/70" : ""
                      }`}
                    >
                      {fix.headline}
                    </h3>
                  </div>
                </div>

                {fix.predictedLiftPercent > 0 && (
                  <span className="shrink-0 rounded-full bg-emerald-500/10 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/25">
                    +{fix.predictedLiftPercent}% lift
                  </span>
                )}
              </div>

              <div className="mt-3 grid gap-2.5 pl-7 sm:grid-cols-2">
                <div className="rounded-lg border border-[#1a1f2c] bg-[#10131b] p-2.5">
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#687185]">
                    Why viewers leave
                  </div>
                  <p className="text-xs leading-relaxed text-[#b2bac9]">{fix.whyViewersLeave}</p>
                </div>
                <div className="rounded-lg border border-[#1a1f2c] bg-[#10131b] p-2.5">
                  <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-indigo-300/90">
                    Recommended edit
                  </div>
                  <p className="text-xs leading-relaxed text-[#e4e8f1]">{fix.recommendedFix}</p>
                </div>
              </div>

              {fix.patternInterruptIdea && (
                <div className="mt-2.5 ml-7 flex items-start gap-2 rounded-lg border border-dashed border-[#272e42] bg-[#0e1118] px-3 py-2 text-xs text-[#9aa3b5]">
                  <Clapperboard className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>
                    <strong className="font-medium text-[#d4dae6]">Pattern interrupt:</strong>{" "}
                    {fix.patternInterruptIdea}
                  </span>
                </div>
              )}
            </article>
          );
        })}

        {filtered.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#262c3d] py-8 text-center text-xs text-[#687185]">
            No items match the selected filter.
          </div>
        )}
      </div>
    </section>
  );
}
