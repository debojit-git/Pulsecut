import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runDemoRetentionAnalysis } from "@/lib/demo-analyzer";
import {
  analyzeScriptWithGemini,
  analyzeVideoWithGemini,
  isGeminiConfigured,
} from "@/lib/gemini";

export const runtime = "nodejs";
export const maxDuration = 180;

const ScriptRequestSchema = z.object({
  videoTitle: z.string().max(180).optional().default(""),
  targetAudience: z.string().max(180).optional().default(""),
  script: z.string().min(15, "Please paste at least a short draft script or transcript."),
  durationSeconds: z.number().positive().max(7200).optional(),
  forceDemo: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    const geminiReady = isGeminiConfigured();

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("video");
      const videoTitle = String(formData.get("videoTitle") || "").trim();
      const targetAudience = String(formData.get("targetAudience") || "").trim();
      const durationRaw = Number(formData.get("durationSeconds") || 0);
      const scriptFallback = String(formData.get("script") || "").trim();
      const forceDemo = formData.get("forceDemo") === "true";

      if (!(file instanceof File) || file.size === 0) {
        return NextResponse.json(
          { error: "Please select a video file (.mp4, .mov, or .webm) to analyze." },
          { status: 400 },
        );
      }

      const maxBytes = 100 * 1024 * 1024; // 100 MB
      if (file.size > maxBytes) {
        return NextResponse.json(
          { error: "Video exceeds the 100 MB demo upload limit. Please trim or compress the rough cut." },
          { status: 413 },
        );
      }

      if (!geminiReady || forceDemo) {
        const analysis = runDemoRetentionAnalysis({
          videoTitle: videoTitle || file.name.replace(/\.[^.]+$/, ""),
          targetAudience,
          script: scriptFallback || undefined,
          durationSeconds: durationRaw > 0 ? durationRaw : 155,
          sourceType: "video",
          fileName: file.name,
        });
        return NextResponse.json(analysis);
      }

      const arrayBuffer = await file.arrayBuffer();
      const analysis = await analyzeVideoWithGemini({
        fileBuffer: Buffer.from(arrayBuffer),
        fileName: file.name,
        mimeType: file.type || "video/mp4",
        videoTitle: videoTitle || file.name.replace(/\.[^.]+$/, ""),
        targetAudience,
      });

      return NextResponse.json(analysis);
    }

    const body = await request.json();
    const parsed = ScriptRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload." },
        { status: 400 },
      );
    }

    const { videoTitle, targetAudience, script, durationSeconds, forceDemo } = parsed.data;

    if (!geminiReady || forceDemo) {
      const analysis = runDemoRetentionAnalysis({
        videoTitle: videoTitle || "Untitled Draft Script",
        targetAudience,
        script,
        durationSeconds,
        sourceType: "script",
      });
      return NextResponse.json(analysis);
    }

    const analysis = await analyzeScriptWithGemini({
      videoTitle: videoTitle || "Untitled Draft Script",
      targetAudience,
      script,
      durationSeconds,
    });

    return NextResponse.json(analysis);
  } catch (error) {
    console.error("[PulseCut /api/analyze]", error);
    const message =
      error instanceof Error ? error.message : "Failed to analyze draft video or script.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
