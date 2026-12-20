import { GoogleGenAI } from "@google/genai";
import { writeFile, unlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  HOOK_REWRITE_SYSTEM_PROMPT,
  RETENTION_DEBUGGER_SYSTEM_PROMPT,
} from "./prompts";
import {
  HOOK_REWRITE_JSON_SCHEMA,
  HookRewriteResponseSchema,
  RETENTION_ANALYSIS_JSON_SCHEMA,
  RetentionAnalysisSchema,
  type HookRewriteOption,
  type RetentionAnalysis,
} from "./types";

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-4-hydrogen";

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim());
}

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

function extractJsonText(raw: string | null | undefined): string {
  if (!raw) {
    throw new Error("Gemini returned an empty response.");
  }
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function analyzeScriptWithGemini(params: {
  videoTitle: string;
  targetAudience?: string;
  script: string;
  durationSeconds?: number;
}): Promise<RetentionAnalysis> {
  const ai = getClient();
  const prompt = [
    `Video Title: ${params.videoTitle || "Untitled Draft"}`,
    `Target Audience: ${params.targetAudience || "General YouTube viewers"}`,
    params.durationSeconds
      ? `Declared Total Duration: ${params.durationSeconds} seconds`
      : "Infer total duration accurately from the timestamps or word count (~155 WPM).",
    "",
    "Draft Script / Timestamped Transcript:",
    params.script,
  ].join("\n");

  const interaction = await ai.interactions.create({
    model: DEFAULT_GEMINI_MODEL,
    system_instruction: RETENTION_DEBUGGER_SYSTEM_PROMPT,
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: RETENTION_ANALYSIS_JSON_SCHEMA as unknown as Record<string, unknown>,
    },
    store: true,
  });

  const parsed = JSON.parse(extractJsonText(interaction.output_text));
  const validated = RetentionAnalysisSchema.parse({
    ...parsed,
    targetAudience: params.targetAudience || "General YouTube viewers",
    mode: "live-gemini",
    sourceType: "script",
    modelUsed: DEFAULT_GEMINI_MODEL,
    interactionId: interaction.id,
    analyzedAt: new Date().toISOString(),
  });

  return validated;
}

export async function analyzeVideoWithGemini(params: {
  fileBuffer: Buffer;
  fileName: string;
  mimeType: string;
  videoTitle: string;
  targetAudience?: string;
}): Promise<RetentionAnalysis> {
  const ai = getClient();
  const safeExt = path.extname(params.fileName) || ".mp4";
  const tempPath = path.join(os.tmpdir(), `pulsecut-${randomUUID()}${safeExt}`);
  let uploadedFileName: string | undefined;

  try {
    await writeFile(tempPath, params.fileBuffer);

    const uploaded = await ai.files.upload({
      file: tempPath,
      config: {
        mimeType: params.mimeType || "video/mp4",
        displayName: params.fileName || "pulsecut-draft.mp4",
      },
    });
    uploadedFileName = uploaded.name;

    let currentFile = await ai.files.get({ name: uploaded.name || "" });
    let attempts = 0;
    while (currentFile.state === "PROCESSING" && attempts < 40) {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      currentFile = await ai.files.get({ name: uploaded.name || "" });
      attempts++;
    }

    if (currentFile.state === "FAILED") {
      throw new Error("Gemini Files API failed to process the uploaded video.");
    }
    if (!currentFile.uri) {
      throw new Error("Uploaded video did not return a valid file URI.");
    }

    const promptText = [
      `Analyze this draft video (${params.fileName}) for viewer retention BEFORE publish.`,
      `Video Title: ${params.videoTitle || params.fileName}`,
      `Target Audience: ${params.targetAudience || "General YouTube viewers"}`,
      "Watch both visual framing/motion/scene cuts AND listen to pacing, filler words, energy, and spoken hook.",
      "Flag exact timestamps where viewers are likely to leave, and provide concrete edit fixes and pattern interrupts.",
    ].join("\n");

    const interaction = await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      system_instruction: RETENTION_DEBUGGER_SYSTEM_PROMPT,
      input: [
        {
          type: "video",
          uri: currentFile.uri,
          mime_type: currentFile.mimeType || params.mimeType || "video/mp4",
        },
        {
          type: "text",
          text: promptText,
        },
      ],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: RETENTION_ANALYSIS_JSON_SCHEMA as unknown as Record<string, unknown>,
      },
      store: true,
    });

    const parsed = JSON.parse(extractJsonText(interaction.output_text));
    const validated = RetentionAnalysisSchema.parse({
      ...parsed,
      targetAudience: params.targetAudience || "General YouTube viewers",
      mode: "live-gemini",
      sourceType: "video",
      modelUsed: DEFAULT_GEMINI_MODEL,
      interactionId: interaction.id,
      analyzedAt: new Date().toISOString(),
    });

    return validated;
  } finally {
    await unlink(tempPath).catch(() => {});
    if (uploadedFileName) {
      await ai.files.delete({ name: uploadedFileName }).catch(() => {});
    }
  }
}

export async function rewriteHooksWithGemini(params: {
  videoTitle: string;
  targetAudience?: string;
  currentHook: string;
  biggestLeak?: string;
  executiveSummary?: string;
  previousInteractionId?: string;
}): Promise<{ hooks: HookRewriteOption[]; interactionId?: string }> {
  const ai = getClient();

  const prompt = [
    `Video Title: ${params.videoTitle}`,
    `Target Audience: ${params.targetAudience || "YouTube viewers"}`,
    `Current Opening / Hook:\n${params.currentHook}`,
    params.biggestLeak ? `Biggest Hook Leak: ${params.biggestLeak}` : "",
    params.executiveSummary ? `Overall Context: ${params.executiveSummary}` : "",
    "",
    "Write 3 punchier, camera-ready alternative opening hooks (Curiosity Gap, Cold-Open Result, Contrarian Snap).",
  ]
    .filter(Boolean)
    .join("\n");

  const interaction = await ai.interactions.create({
    model: DEFAULT_GEMINI_MODEL,
    system_instruction: HOOK_REWRITE_SYSTEM_PROMPT,
    input: prompt,
    ...(params.previousInteractionId
      ? { previous_interaction_id: params.previousInteractionId }
      : {}),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: HOOK_REWRITE_JSON_SCHEMA as unknown as Record<string, unknown>,
    },
    store: false,
  });

  const parsed = JSON.parse(extractJsonText(interaction.output_text));
  const validated = HookRewriteResponseSchema.parse({
    hooks: parsed.hooks,
    mode: "live-gemini",
    modelUsed: DEFAULT_GEMINI_MODEL,
    interactionId: interaction.id,
  });

  return { hooks: validated.hooks, interactionId: validated.interactionId };
}
