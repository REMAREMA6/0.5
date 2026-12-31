import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import BRIDGE from "./terminal-bridge.js";

test("the Worker carries the same translator as bridge/", () => {
  assert.equal(BRIDGE, readFileSync(new URL("../bridge/terminal-bridge.mjs", import.meta.url), "utf8"));
});

test("the translator names no OpenCode version or program path", () => {
  assert.doesNotMatch(BRIDGE, /\b[1-9]\d*\.\d+\.\d+\b|\.opencode\/bin|opencode-ai/);
});
