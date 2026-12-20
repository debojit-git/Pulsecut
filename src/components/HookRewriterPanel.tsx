"use client";

import { useState } from "react";
import { Check, Copy, Sparkles, Video, X } from "lucide-react";
import type { HookRewriteOption } from "@/lib/types";

interface HookRewriterPanelProps {
  hooks: HookRewriteOption[];
  mode?: "live-gemini" | "demo-fallback";
  onClose: () => void;
}

const ANGLE_BADGE: Record<HookRewriteOption["angle"], string> = {
  "Curiosity Gap": "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30",
  "Cold-Open Result": "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  "Contrarian Snap": "bg-amber-500/15 text-amber-300 ring-amber-500/30",
};

export function HookRewriterPanel({ hooks, mode, onClose }: HookRewriterPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (hook: HookRewriteOption) => {
    try {
      await navigator.clipboard.writeText(hook.hookScript);
      setCopiedId(hook.id);
      setTimeout(() => setCopiedId((prev) => (prev === hook.id ? null : prev)), 1800);
    } catch {
      // Clipboard API may be blocked in some contexts
    }
  };

  return (
    <section className="rounded-2xl border border-indigo-500/30 bg-gradient-to-b from-indigo-950/30 to-[#0f1117] p-5 shadow-2xl shadow-black/40">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold tracking-tight text-[#f2f4f8]">
                Rewritten Hook Alternatives
              </h2>
              {mode === "demo-fallback" && (
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300 ring-1 ring-amber-500/30">
                  Demo Sample
                </span>
              )}
            </div>
            <p className="text-xs text-[#8d96aa]">
              Three camera-ready intros engineered to validate your title faster
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-[#687185] transition hover:bg-[#1b1f2b] hover:text-[#f2f4f8]"
          aria-label="Close hook rewrites"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-3.5 lg:grid-cols-3">
        {hooks.map((hook) => {
          const isCopied = copiedId === hook.id;
          return (
            <article
              key={hook.id}
              className="flex flex-col justify-between rounded-xl border border-[#242a3b] bg-[#0b0d13] p-4 transition hover:border-indigo-500/40"
            >
              <div>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${ANGLE_BADGE[hook.angle]}`}
                  >
                    {hook.angle}
                  </span>
                  <span className="font-[family-name:var(--font-mono)] text-[11px] font-semibold text-emerald-300">
                    +{hook.predictedRetentionLiftPercent}% est. lift
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-[#f2f4f8]">
                  &ldquo;{hook.hookScript}&rdquo;
                </p>

                <div className="mt-3 rounded-lg border border-[#1d2230] bg-[#11141d] p-2.5 text-[11px] leading-relaxed text-[#9aa3b5]">
                  <div className="mb-0.5 flex items-center gap-1.5 font-medium text-indigo-300">
                    <Video className="h-3 w-3" />
                    First-frame visual cue
                  </div>
                  {hook.visualDirection}
                </div>

                <p className="mt-2.5 text-[11px] leading-relaxed text-[#687185]">
                  {hook.whyItWorks}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#1d2230] pt-3">
                <span className="font-[family-name:var(--font-mono)] text-[11px] text-[#687185]">
                  ~{hook.estimatedDurationSeconds}s · {hook.estimatedWpm} WPM
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(hook)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2a3144] bg-[#141824] px-2.5 py-1.5 text-[11px] font-medium text-[#e4e8f1] transition hover:border-indigo-500/50 hover:bg-indigo-500/15"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
