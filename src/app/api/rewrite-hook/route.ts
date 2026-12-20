import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runDemoHookRewrites } from "@/lib/demo-analyzer";
import {
  DEFAULT_GEMINI_MODEL,
  isGeminiConfigured,
  rewriteHooksWithGemini,
} from "@/lib/gemini";

export const runtime = "nodejs";

const RewriteHookSchema = z.object({
  videoTitle: z.string().min(1).max(200),
  targetAudience: z.string().max(180).optional().default(""),
  currentHook: z.string().min(1).max(2000),
  biggestLeak: z.string().max(500).optional(),
  executiveSummary: z.string().max(800).optional(),
  previousInteractionId: z.string().optional(),
  forceDemo: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = RewriteHookSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid hook rewrite request." },
        { status: 400 },
      );
    }

    const data = parsed.data;
    if (!isGeminiConfigured() || data.forceDemo) {
      return NextResponse.json({
        hooks: runDemoHookRewrites({
          videoTitle: data.videoTitle,
          targetAudience: data.targetAudience,
          currentHook: data.currentHook,
        }),
        mode: "demo-fallback",
        modelUsed: "demo-heuristics (add GEMINI_API_KEY for live Gemini 4 Hydrogen)",
      });
    }

    const result = await rewriteHooksWithGemini({
      videoTitle: data.videoTitle,
      targetAudience: data.targetAudience,
      currentHook: data.currentHook,
      biggestLeak: data.biggestLeak,
      executiveSummary: data.executiveSummary,
      previousInteractionId: data.previousInteractionId,
    });

    return NextResponse.json({
      hooks: result.hooks,
      mode: "live-gemini",
      modelUsed: DEFAULT_GEMINI_MODEL,
      interactionId: result.interactionId,
    });
  } catch (error) {
    console.error("[PulseCut /api/rewrite-hook]", error);
    const message =
      error instanceof Error ? error.message : "Failed to rewrite video hook.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
