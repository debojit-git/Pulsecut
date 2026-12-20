import { z } from "zod";

export const RiskLevelSchema = z.enum(["low", "medium", "high"]);
export type RiskLevel = z.infer<typeof RiskLevelSchema>;

export const FixSeveritySchema = z.enum(["critical", "warning", "strength"]);
export type FixSeverity = z.infer<typeof FixSeveritySchema>;

export const FixCategorySchema = z.enum([
  "hook",
  "tangent",
  "pacing",
  "pattern_interrupt",
  "payoff",
  "clarity",
  "cta",
]);
export type FixCategory = z.infer<typeof FixCategorySchema>;

export const RetentionSegmentSchema = z.object({
  id: z.string(),
  startSeconds: z.number().min(0),
  endSeconds: z.number().min(0),
  startLabel: z.string(),
  endLabel: z.string(),
  title: z.string(),
  riskLevel: RiskLevelSchema,
  retentionScore: z.number().min(0).max(100),
  wpm: z.number().min(0),
  summary: z.string(),
});
export type RetentionSegment = z.infer<typeof RetentionSegmentSchema>;

export const EditFixSchema = z.object({
  id: z.string(),
  timestampSeconds: z.number().min(0),
  endSeconds: z.number().min(0).optional(),
  timestampLabel: z.string(),
  durationToCutSeconds: z.number().min(0).default(0),
  severity: FixSeveritySchema,
  category: FixCategorySchema,
  headline: z.string(),
  whyViewersLeave: z.string(),
  recommendedFix: z.string(),
  patternInterruptIdea: z.string().optional(),
  predictedLiftPercent: z.number().min(0).max(30).default(0),
});
export type EditFix = z.infer<typeof EditFixSchema>;

export const HookAuditSchema = z.object({
  score: z.number().min(0).max(100),
  clarityScore: z.number().min(0).max(100),
  curiosityGapScore: z.number().min(0).max(100),
  pacingScore: z.number().min(0).max(100),
  payoffTimingScore: z.number().min(0).max(100),
  wpm: z.number().min(0),
  firstPayoffSeconds: z.number().min(0),
  openingExcerpt: z.string(),
  verdict: z.string(),
  biggestLeak: z.string(),
});
export type HookAudit = z.infer<typeof HookAuditSchema>;

export const RetentionCurvePointSchema = z.object({
  seconds: z.number().min(0),
  label: z.string(),
  predictedRetention: z.number().min(0).max(100),
  benchmarkRetention: z.number().min(0).max(100),
  riskLevel: RiskLevelSchema,
});
export type RetentionCurvePoint = z.infer<typeof RetentionCurvePointSchema>;

export const RetentionAnalysisSchema = z.object({
  videoTitle: z.string(),
  targetAudience: z.string().optional(),
  totalDurationSeconds: z.number().min(1),
  totalDurationLabel: z.string(),
  overallScore: z.number().min(0).max(100),
  avgWpm: z.number().min(0),
  estimatedRetentionAt30s: z.number().min(0).max(100),
  estimatedCompletionRate: z.number().min(0).max(100),
  potentialLiftPercent: z.number().min(0).max(40),
  executiveSummary: z.string(),
  hookAudit: HookAuditSchema,
  segments: z.array(RetentionSegmentSchema).min(1),
  fixes: z.array(EditFixSchema).min(1),
  retentionCurve: z.array(RetentionCurvePointSchema).min(2),
  mode: z.enum(["live-gemini", "demo-fallback"]).default("live-gemini"),
  sourceType: z.enum(["video", "script"]).default("script"),
  modelUsed: z.string().optional(),
  interactionId: z.string().optional(),
  analyzedAt: z.string(),
});
export type RetentionAnalysis = z.infer<typeof RetentionAnalysisSchema>;

export const HookRewriteOptionSchema = z.object({
  id: z.string(),
  angle: z.enum(["Curiosity Gap", "Cold-Open Result", "Contrarian Snap"]),
  hookScript: z.string(),
  visualDirection: z.string(),
  estimatedDurationSeconds: z.number().min(5).max(35),
  estimatedWpm: z.number().min(80).max(260),
  predictedRetentionLiftPercent: z.number().min(1).max(35),
  whyItWorks: z.string(),
});
export type HookRewriteOption = z.infer<typeof HookRewriteOptionSchema>;

export const HookRewriteResponseSchema = z.object({
  hooks: z.array(HookRewriteOptionSchema).min(3).max(3),
  mode: z.enum(["live-gemini", "demo-fallback"]).default("live-gemini"),
  modelUsed: z.string().optional(),
  interactionId: z.string().optional(),
});
export type HookRewriteResponse = z.infer<typeof HookRewriteResponseSchema>;

export const RETENTION_ANALYSIS_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "videoTitle",
    "totalDurationSeconds",
    "totalDurationLabel",
    "overallScore",
    "avgWpm",
    "estimatedRetentionAt30s",
    "estimatedCompletionRate",
    "potentialLiftPercent",
    "executiveSummary",
    "hookAudit",
    "segments",
    "fixes",
    "retentionCurve",
  ],
  properties: {
    videoTitle: { type: "string" },
    totalDurationSeconds: { type: "number" },
    totalDurationLabel: { type: "string" },
    overallScore: { type: "number" },
    avgWpm: { type: "number" },
    estimatedRetentionAt30s: { type: "number" },
    estimatedCompletionRate: { type: "number" },
    potentialLiftPercent: { type: "number" },
    executiveSummary: { type: "string" },
    hookAudit: {
      type: "object",
      additionalProperties: false,
      required: [
        "score",
        "clarityScore",
        "curiosityGapScore",
        "pacingScore",
        "payoffTimingScore",
        "wpm",
        "firstPayoffSeconds",
        "openingExcerpt",
        "verdict",
        "biggestLeak",
      ],
      properties: {
        score: { type: "number" },
        clarityScore: { type: "number" },
        curiosityGapScore: { type: "number" },
        pacingScore: { type: "number" },
        payoffTimingScore: { type: "number" },
        wpm: { type: "number" },
        firstPayoffSeconds: { type: "number" },
        openingExcerpt: { type: "string" },
        verdict: { type: "string" },
        biggestLeak: { type: "string" },
      },
    },
    segments: {
      type: "array",
      minItems: 3,
      maxItems: 10,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id",
          "startSeconds",
          "endSeconds",
          "startLabel",
          "endLabel",
          "title",
          "riskLevel",
          "retentionScore",
          "wpm",
          "summary",
        ],
        properties: {
          id: { type: "string" },
          startSeconds: { type: "number" },
          endSeconds: { type: "number" },
          startLabel: { type: "string" },
          endLabel: { type: "string" },
          title: { type: "string" },
          riskLevel: { type: "string", enum: ["low", "medium", "high"] },
          retentionScore: { type: "number" },
          wpm: { type: "number" },
          summary: { type: "string" },
        },
      },
    },
    fixes: {
      type: "array",
      minItems: 4,
      maxItems: 10,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id",
          "timestampSeconds",
          "timestampLabel",
          "durationToCutSeconds",
          "severity",
          "category",
          "headline",
          "whyViewersLeave",
          "recommendedFix",
          "patternInterruptIdea",
          "predictedLiftPercent",
        ],
        properties: {
          id: { type: "string" },
          timestampSeconds: { type: "number" },
          endSeconds: { type: "number" },
          timestampLabel: { type: "string" },
          durationToCutSeconds: { type: "number" },
          severity: { type: "string", enum: ["critical", "warning", "strength"] },
          category: {
            type: "string",
            enum: [
              "hook",
              "tangent",
              "pacing",
              "pattern_interrupt",
              "payoff",
              "clarity",
              "cta",
            ],
          },
          headline: { type: "string" },
          whyViewersLeave: { type: "string" },
          recommendedFix: { type: "string" },
          patternInterruptIdea: { type: "string" },
          predictedLiftPercent: { type: "number" },
        },
      },
    },
    retentionCurve: {
      type: "array",
      minItems: 6,
      maxItems: 24,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "seconds",
          "label",
          "predictedRetention",
          "benchmarkRetention",
          "riskLevel",
        ],
        properties: {
          seconds: { type: "number" },
          label: { type: "string" },
          predictedRetention: { type: "number" },
          benchmarkRetention: { type: "number" },
          riskLevel: { type: "string", enum: ["low", "medium", "high"] },
        },
      },
    },
  },
} as const;

export const HOOK_REWRITE_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["hooks"],
  properties: {
    hooks: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id",
          "angle",
          "hookScript",
          "visualDirection",
          "estimatedDurationSeconds",
          "estimatedWpm",
          "predictedRetentionLiftPercent",
          "whyItWorks",
        ],
        properties: {
          id: { type: "string" },
          angle: {
            type: "string",
            enum: ["Curiosity Gap", "Cold-Open Result", "Contrarian Snap"],
          },
          hookScript: { type: "string" },
          visualDirection: { type: "string" },
          estimatedDurationSeconds: { type: "number" },
          estimatedWpm: { type: "number" },
          predictedRetentionLiftPercent: { type: "number" },
          whyItWorks: { type: "string" },
        },
      },
    },
  },
} as const;
