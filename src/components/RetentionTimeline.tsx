"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, AlertTriangle, CheckCircle2, Flame } from "lucide-react";
import type { EditFix, RetentionAnalysis, RetentionSegment, RiskLevel } from "@/lib/types";
import { formatTimestamp } from "@/lib/format";

interface RetentionTimelineProps {
  analysis: RetentionAnalysis;
  activeTimestamp: number;
  selectedFixId: string | null;
  onSeek: (seconds: number, fixId?: string) => void;
}

const RISK_STYLES: Record<RiskLevel, { bar: string; hover: string; label: string; dot: string }> = {
  low: {
    bar: "bg-emerald-500/80",
    hover: "hover:bg-emerald-400",
    label: "Strong Engagement",
    dot: "bg-emerald-400",
  },
  medium: {
    bar: "bg-amber-500/85",
    hover: "hover:bg-amber-400",
    label: "Slow Momentum",
    dot: "bg-amber-400",
  },
  high: {
    bar: "bg-rose-500/90",
    hover: "hover:bg-rose-400",
    label: "High Drop-Off Risk",
    dot: "bg-rose-400",
  },
};

function getSegmentWidth(seg: RetentionSegment, total: number): number {
  const dur = Math.max(1, seg.endSeconds - seg.startSeconds);
  return Math.max(4, (dur / Math.max(1, total)) * 100);
}

export function RetentionTimeline({
  analysis,
  activeTimestamp,
  selectedFixId,
  onSeek,
}: RetentionTimelineProps) {
  const total = Math.max(1, analysis.totalDurationSeconds);
  const playheadPct = Math.min(100, Math.max(0, (activeTimestamp / total) * 100));

  const activeSegment =
    analysis.segments.find(
      (s) => activeTimestamp >= s.startSeconds && activeTimestamp <= s.endSeconds,
    ) ?? analysis.segments[0];

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    onSeek(Math.round(ratio * total));
  };

  return (
    <section className="rounded-2xl border border-[#202431] bg-[#0f1117] p-5 shadow-2xl shadow-black/40">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-tight text-[#f2f4f8]">
              Retention Risk Timeline
            </h2>
            <p className="text-xs text-[#687185]">
              Click any zone or marker to inspect exact drop-off triggers &amp; jump playhead
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#9aa3b5]">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Strong
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-400" />
            Slow
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-400" />
            Drop-Off Risk
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <span className="h-0.5 w-4 border-t border-dashed border-[#687185]" />
            Niche Benchmark
          </span>
        </div>
      </div>

      {/* Predicted Retention Curve (Recharts) */}
      <div className="h-48 w-full rounded-xl border border-[#1b1f2b] bg-[#0a0c11] px-2 pt-3 pb-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={analysis.retentionCurve}
            margin={{ top: 6, right: 12, left: -18, bottom: 0 }}
            onClick={(state) => {
              if (state?.activePayload?.[0]?.payload?.seconds !== undefined) {
                onSeek(state.activePayload[0].payload.seconds);
              }
            }}
          >
            <defs>
              <linearGradient id="pulsecutRetentionFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#1a1e29" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: "#687185", fontSize: 11, fontFamily: "var(--font-mono)" }}
              axisLine={{ stroke: "#202431" }}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fill: "#687185", fontSize: 11, fontFamily: "var(--font-mono)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const pt = payload[0].payload as RetentionAnalysis["retentionCurve"][number];
                return (
                  <div className="rounded-lg border border-[#2e3447] bg-[#12151e]/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
                    <div className="mb-1 flex items-center justify-between gap-4 font-[family-name:var(--font-mono)] text-[#f2f4f8]">
                      <span>{pt.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          pt.riskLevel === "high"
                            ? "bg-rose-500/20 text-rose-300"
                            : pt.riskLevel === "medium"
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {pt.riskLevel} risk
                      </span>
                    </div>
                    <div className="space-y-0.5 text-[#9aa3b5]">
                      <div className="flex justify-between gap-4">
                        <span>Predicted:</span>
                        <span className="font-[family-name:var(--font-mono)] font-semibold text-indigo-300">
                          {pt.predictedRetention}%
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span>Benchmark:</span>
                        <span className="font-[family-name:var(--font-mono)] text-[#cbd2e0]">
                          {pt.benchmarkRetention}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <ReferenceLine
              x={formatTimestamp(activeTimestamp)}
              stroke="#818cf8"
              strokeWidth={1.5}
              strokeOpacity={0.75}
            />
            <Area
              type="monotone"
              dataKey="benchmarkRetention"
              stroke="#687185"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              fill="transparent"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="predictedRetention"
              stroke="#818cf8"
              strokeWidth={2.5}
              fill="url(#pulsecutRetentionFill)"
              activeDot={{ r: 5, fill: "#a5b4fc", stroke: "#0f1117", strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Horizontal NLE Risk Track */}
      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-[family-name:var(--font-mono)] text-[#687185]">
          <span>0:00</span>
          <span className="text-indigo-300">
            Playhead {formatTimestamp(activeTimestamp)} / {analysis.totalDurationLabel}
          </span>
          <span>{analysis.totalDurationLabel}</span>
        </div>

        <div
          className="relative cursor-pointer select-none pt-5 pb-1"
          onClick={handleBarClick}
        >
          {/* Flagged Fix Markers */}
          {analysis.fixes.map((fix: EditFix) => {
            const leftPct = Math.min(98.5, Math.max(1.5, (fix.timestampSeconds / total) * 100));
            const isSelected = selectedFixId === fix.id;
            const iconColor =
              fix.severity === "critical"
                ? "text-rose-400 bg-rose-500/20 border-rose-500/60"
                : fix.severity === "warning"
                  ? "text-amber-300 bg-amber-500/20 border-amber-500/60"
                  : "text-emerald-300 bg-emerald-500/20 border-emerald-500/60";
            return (
              <button
                key={fix.id}
                type="button"
                title={`${fix.timestampLabel} — ${fix.headline}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onSeek(fix.timestampSeconds, fix.id);
                }}
                style={{ left: `${leftPct}%` }}
                className={`absolute top-0 z-20 flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full border transition-transform ${iconColor} ${
                  isSelected ? "scale-125 ring-2 ring-white/70" : "hover:scale-110"
                }`}
              >
                {fix.severity === "critical" ? (
                  <Flame className="h-2.5 w-2.5" />
                ) : fix.severity === "warning" ? (
                  <AlertTriangle className="h-2.5 w-2.5" />
                ) : (
                  <CheckCircle2 className="h-2.5 w-2.5" />
                )}
              </button>
            );
          })}

          {/* Segmented Timeline Bar */}
          <div className="relative flex h-9 w-full overflow-hidden rounded-lg border border-[#252a3a] bg-[#0a0c11] p-0.5 gap-0.5">
            {analysis.segments.map((seg) => {
              const style = RISK_STYLES[seg.riskLevel];
              const isCurrent =
                activeTimestamp >= seg.startSeconds && activeTimestamp <= seg.endSeconds;
              return (
                <button
                  key={seg.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSeek(seg.startSeconds);
                  }}
                  style={{ width: `${getSegmentWidth(seg, total)}%` }}
                  title={`${seg.startLabel}–${seg.endLabel} | ${seg.title} (${seg.retentionScore}/100)`}
                  className={`group relative h-full min-w-[14px] rounded-[5px] transition-all ${style.bar} ${style.hover} ${
                    isCurrent ? "ring-1 ring-white/80 brightness-110" : "opacity-85"
                  }`}
                >
                  <span className="pointer-events-none hidden truncate px-2 text-[10px] font-semibold text-[#06070a]/90 md:block">
                    {seg.startLabel}
                  </span>
                </button>
              );
            })}

            {/* Playhead indicator */}
            <div
              className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.85)] transition-all duration-150"
              style={{ left: `${playheadPct}%` }}
            />
          </div>
        </div>

        {/* Active Segment Readout */}
        {activeSegment && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#202431] bg-[#141720] px-3.5 py-2.5 text-xs">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`h-2.5 w-2.5 shrink-0 rounded-full ${RISK_STYLES[activeSegment.riskLevel].dot}`}
              />
              <span className="font-[family-name:var(--font-mono)] text-[#9aa3b5]">
                {activeSegment.startLabel}–{activeSegment.endLabel}
              </span>
              <span className="truncate font-medium text-[#f2f4f8]">
                {activeSegment.title}
              </span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-[family-name:var(--font-mono)] text-[#9aa3b5]">
              <span>{activeSegment.wpm} WPM</span>
              <span className="text-[#f2f4f8]">Score {activeSegment.retentionScore}/100</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
