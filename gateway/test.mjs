// node --test gateway/test.mjs  (no network: outgoing requests are captured)
import assert from "node:assert/strict";
import test from "node:test";
import worker from "./worker.js";

const env = { APP_PASSWORD: "a-long-test-password", INSTABOX_KEY: "test-key", MACHINE_ID: "m1", OPENCODE_URL: "https://opencode.test", OPENCODE_PASSWORD: "pw", ASSETS: { fetch: () => new Response("app") } };
let sent;
globalThis.fetch = async (url, init) => { sent = { url, ...init }; return new Response("{}", { headers: { "content-type": "application/json" } }); };
const call = (path, init = {}, e = env) => worker.fetch(new Request("https://app.test" + path, init), e);
const login = (password) => call("/api/login", { method: "POST", body: JSON.stringify({ password }) });

test("wrong password is refused", async () => assert.equal((await login("nope")).status, 401));
test("nothing gets through without signing in", async () => {
  sent = undefined;
  for (const p of ["/api/me", "/api/oc/session", "/api/ib/v1/machines"]) assert.equal((await call(p)).status, 401);
  assert.equal(sent, undefined);
});
test("a short or missing password closes the door", async () => assert.equal((await call("/api/me", {}, { ...env, APP_PASSWORD: "short" })).status, 503));
test("signed in: keys are added by the gateway, not the app", async () => {
  const cookie = (await login(env.APP_PASSWORD)).headers.get("set-cookie").split(";")[0];
  await call("/api/oc/session?limit=1", { headers: { cookie } });
  assert.equal(sent.url, "https://opencode.test/session?limit=1");
  assert.match(sent.headers.get("authorization"), /^Basic /);
  await call("/api/ib/v1/machines/m1/resume", { method: "POST", headers: { cookie } });
  assert.equal(sent.url, "https://api.instabox.sh/v1/machines/m1/resume");
  assert.equal(sent.headers.get("authorization"), "Bearer test-key");
  assert.ok(sent.headers.get("idempotency-key"));
  assert.equal((await call("/api/oc/session", { method: "POST", headers: { cookie, origin: "https://evil.test" } })).status, 403);
});
test("a forged cookie is refused", async () => assert.equal((await call("/api/me", { headers: { cookie: "s=9999999999999.abcd" } })).status, 401));
