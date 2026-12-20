import { NextResponse } from "next/server";
import { DEFAULT_GEMINI_MODEL, isGeminiConfigured } from "@/lib/gemini";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    geminiConfigured: isGeminiConfigured(),
    model: DEFAULT_GEMINI_MODEL,
    mode: isGeminiConfigured() ? "live-gemini" : "demo-fallback",
  });
}
