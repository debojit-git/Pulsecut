import assert from "node:assert/strict";
import test from "node:test";
import { parseTimestampToSeconds } from "../src/lib/format";

test("parses valid MM:SS and HH:MM:SS timestamps", () => {
  assert.equal(parseTimestampToSeconds("01:35"), 95);
  assert.equal(parseTimestampToSeconds("[1:02:03]"), 3723);
});

test("rejects timestamps with out-of-range minute or second fields", () => {
  assert.equal(parseTimestampToSeconds("1:75"), -1);
  assert.equal(parseTimestampToSeconds("1:60:00"), -1);
  assert.equal(parseTimestampToSeconds("1:02:75"), -1);
});

test("rejects malformed timestamp components", () => {
  assert.equal(parseTimestampToSeconds("one:20"), -1);
  assert.equal(parseTimestampToSeconds("1:2:3:4"), -1);
});
