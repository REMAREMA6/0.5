import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import BRIDGE from "./terminal-bridge.js";
import { use } from "./connect.js";

test("the Worker carries the same translator as bridge/", () => {
  assert.equal(BRIDGE, readFileSync(new URL("../bridge/terminal-bridge.mjs", import.meta.url), "utf8"));
});

test("the translator names no OpenCode version or program path", () => {
  assert.doesNotMatch(BRIDGE, /\b[1-9]\d*\.\d+\.\d+\b|\.opencode\/bin|opencode-ai/);
});

test("a saved Go key still works when the server signs with its own OpenCode account", async () => {
  const sent = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => (sent.push(new Headers(init.headers)), new Response("{}"));
  try {
    const request = new Request("https://app.test/api/use/opencode-go/chat/completions", { method: "POST", headers: { authorization: "Bearer account-token", "x-opencode-org-id": "org", "x-opencode-session": "s", "x-05-key": "agent" }, body: "{}" });
    await use(request, new URL(request.url), async () => Response.json({ token: "go-key", base: "https://go.test", own: true }));
  } finally { globalThis.fetch = real; }
  assert.equal(sent[0].get("x-opencode-org-id"), null);
  assert.equal(sent[0].get("x-05-key"), null);
  assert.equal(sent[0].get("x-opencode-session"), "s");
  assert.ok(![...sent[0].values()].some((v) => v.includes("account-token")));
});
