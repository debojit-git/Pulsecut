"use client";

import React, { useRef, useState } from "react";
import {
  FileText,
  Film,
  Loader2,
  Sparkles,
  Upload,
  X,
  Zap,
} from "lucide-react";
import { SAMPLE_DRAFTS, type SampleDraft } from "@/lib/samples";
import { countWords, formatTimestamp } from "@/lib/format";

export type InputMode = "script" | "video";

interface InputWorkspaceProps {
  mode: InputMode;
  onModeChange: (mode: InputMode) => void;
  videoTitle: string;
  onVideoTitleChange: (v: string) => void;
  targetAudience: string;
  onTargetAudienceChange: (v: string) => void;
  script: string;
  onScriptChange: (v: string) => void;
  selectedFile: File | null;
  onSelectFile: (file: File | null) => void;
  videoDuration: number;
  onLoadSample: (sample: SampleDraft) => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  progressStage: string;
  geminiConfigured: boolean;
  error: string | null;
}

export function InputWorkspace({
  mode,
  onModeChange,
  videoTitle,
  onVideoTitleChange,
  targetAudience,
  onTargetAudienceChange,
  script,
  onScriptChange,
  selectedFile,
  onSelectFile,
  videoDuration,
  onLoadSample,
  onAnalyze,
  isAnalyzing,
  progressStage,
  geminiConfigured,
  error,
}: InputWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const wordCount = countWords(script);
  const canSubmit =
    !isAnalyzing &&
    (mode === "script" ? script.trim().length >= 15 : selectedFile !== null);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("video/")) {
      onSelectFile(file);
      onModeChange("video");
    }
  };

  return (
    <section className="rounded-2xl border border-[#202431] bg-[#0f1117] p-5 shadow-2xl shadow-black/40">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {/* Input Mode Switch */}
        <div className="inline-flex rounded-xl border border-[#222736] bg-[#0a0c11] p-1">
          <button
            type="button"
            onClick={() => onModeChange("script")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === "script"
                ? "bg-[#1d2232] text-[#f2f4f8] shadow-sm"
                : "text-[#687185] hover:text-[#cbd2e0]"
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Script / Transcript
          </button>
          <button
            type="button"
            onClick={() => onModeChange("video")}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === "video"
                ? "bg-[#1d2232] text-[#f2f4f8] shadow-sm"
                : "text-[#687185] hover:text-[#cbd2e0]"
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Upload Draft Video
          </button>
        </div>

        {/* One-Click Sample Drafts */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-[#687185]">Try sample:</span>
          {SAMPLE_DRAFTS.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => onLoadSample(sample)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#252a3a] bg-[#141722] px-2.5 py-1 text-[11px] font-medium text-[#cbd2e0] transition hover:border-indigo-500/50 hover:bg-indigo-500/10 hover:text-white"
            >
              <span>{sample.label}</span>
              <span className="font-[family-name:var(--font-mono)] text-[10px] text-[#687185]">
                {sample.badge}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-[#8a93a6]">
            Working Video Title
          </span>
          <input
            type="text"
            value={videoTitle}
            onChange={(e) => onVideoTitleChange(e.target.value)}
            placeholder="e.g., I Tested a $4,000 AI Camera Against My iPhone"
            className="w-full rounded-xl border border-[#232838] bg-[#0a0c11] px-3.5 py-2 text-xs text-[#f2f4f8] placeholder-[#525a6e] outline-none transition focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-medium text-[#8a93a6]">
            Target Audience
          </span>
          <input
            type="text"
            value={targetAudience}
            onChange={(e) => onTargetAudienceChange(e.target.value)}
            placeholder="e.g., Solo filmmakers & YouTube creators"
            className="w-full rounded-xl border border-[#232838] bg-[#0a0c11] px-3.5 py-2 text-xs text-[#f2f4f8] placeholder-[#525a6e] outline-none transition focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20"
          />
        </label>
      </div>

      {mode === "script" ? (
        <div>
          <textarea
            value={script}
            onChange={(e) => onScriptChange(e.target.value)}
            rows={7}
            placeholder={`Paste your draft script or timestamped transcript...\n\n[0:00] Hey guys, welcome back to the channel...\n[0:22] Before we show the test, let me unbox the cables...`}
            className="w-full resize-y rounded-xl border border-[#232838] bg-[#0a0c11] p-3.5 font-[family-name:var(--font-mono)] text-xs leading-relaxed text-[#e4e8f1] placeholder-[#4f576a] outline-none transition focus:border-indigo-500/70 focus:ring-2 focus:ring-indigo-500/20"
          />
          <div className="mt-2 flex items-center justify-between text-[11px] text-[#687185]">
            <span>Tip: Include `[mm:ss]` cues for tighter timestamp mapping.</span>
            <span className="font-[family-name:var(--font-mono)]">{wordCount} words</span>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition ${
            isDragging
              ? "border-indigo-400 bg-indigo-500/10"
              : selectedFile
                ? "border-emerald-500/40 bg-emerald-500/5"
                : "border-[#252b3d] bg-[#0a0c11] hover:border-[#39425c]"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/mov"
            className="hidden"
            onChange={(e) => onSelectFile(e.target.files?.[0] ?? null)}
          />

          {selectedFile ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30">
                  <Film className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#f2f4f8]">{selectedFile.name}</div>
                  <div className="font-[family-name:var(--font-mono)] text-[11px] text-[#8a93a6]">
                    {(selectedFile.size / (1024 * 1024)).toFixed(1)} MB
                    {videoDuration > 0 ? ` · ${formatTimestamp(videoDuration)}` : ""}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSelectFile(null)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#2a3144] bg-[#141722] px-2.5 py-1.5 text-[11px] font-medium text-[#cbd2e0] hover:border-rose-500/50 hover:text-rose-300"
              >
                <X className="h-3.5 w-3.5" />
                Remove
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-xs font-medium text-[#f2f4f8]">
                Drop your rough cut here (`.mp4`, `.mov`, `.webm` up to 100 MB)
              </p>
              <p className="max-w-md text-[11px] text-[#687185]">
                {geminiConfigured
                  ? "Uploaded directly to Gemini Files API for native multimodal video + audio retention analysis."
                  : "Demo mode active — add GEMINI_API_KEY in .env.local to enable native multimodal Gemini video analysis."}
              </p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 rounded-lg border border-[#2a3144] bg-[#141722] px-3.5 py-1.5 text-xs font-medium text-[#e4e8f1] transition hover:border-indigo-500/60 hover:bg-indigo-500/15"
              >
                Browse Video File
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] text-[#8a93a6]">
          {isAnalyzing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
              <span className="text-indigo-200">{progressStage}</span>
            </>
          ) : (
            <>
              <Zap className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {geminiConfigured
                  ? "Connected to Gemini 4 Hydrogen (Interactions API)"
                  : "Demo Mode ready — instant heuristic preview (no API key needed)"}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onAnalyze}
          disabled={!canSubmit}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-400 hover:to-violet-400 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Debugging Retention…
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Debug Retention
            </>
          )}
        </button>
      </div>
    </section>
  );
}
