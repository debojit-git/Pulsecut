import assert from "node:assert/strict";
import test from "node:test";
import { runDemoRetentionAnalysis } from "../src/lib/demo-analyzer";

test("orders timestamped cues chronologically and keeps duration through the last cue", () => {
  const analysis = runDemoRetentionAnalysis({
    videoTitle: "Out-of-order transcript",
    script: [
      "[1:00] Here is where the final payoff finally lands.",
      "[0:30] The setup begins with some context for the audience.",
    ].join("\n"),
    durationSeconds: 45,
    sourceType: "script",
  });

  const starts = analysis.segments.map((segment) => segment.startSeconds);
  assert.deepEqual(starts, [30, 60]);
  assert.ok(
    analysis.totalDurationSeconds >=
      Math.max(...analysis.segments.map((segment) => segment.endSeconds)),
    "total duration must include the final timestamped segment",
  );
});
