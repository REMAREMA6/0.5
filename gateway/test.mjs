// node --test gateway/test.mjs  (no network: outgoing requests are captured)
import assert from "node:assert/strict";
import test from "node:test";
import { memoryAuth } from "./memory.mjs";
import worker from "./worker.js";

const env = { AUTH: memoryAuth(), INSTABOX_KEY: "test-key", MACHINE_ID: "m1", OPENCODE_URL: "https://opencode.test", OPENCODE_PASSWORD: "pw", ASSETS: { fetch: () => new Response("app") } };
let sent;
globalThis.fetch = async (url, init) => { sent = { url, ...init }; return new Response("{}", { headers: { "content-type": "application/json" } }); };
const call = (path, init = {}, e = env) => worker.fetch(new Request("https://app.test" + path, init), e);
const post = (path, body, cookie = "", e = env) => call(path, { method: "POST", headers: { cookie }, body: JSON.stringify(body) }, e);
const cookieOf = (r) => r.headers.get("set-cookie").split(";")[0];
const first = "first-test-pass", second = "second-test-pass";
let cookie;

test("before a password exists, the app asks for one and nothing gets through", async () => {
  const r = await call("/api/me");
  assert.equal(r.status, 401);
  assert.equal((await r.json()).setup, true);
  assert.equal((await post("/api/setup", { password: "short" })).status, 400);
});
test("the first password is set once", async () => {
  const r = await post("/api/setup", { password: first });
  assert.equal(r.status, 200);
  cookie = cookieOf(r);
  assert.equal((await post("/api/setup", { password: "someone-else" })).status, 409);
});
test("wrong password is refused, and nothing gets through without signing in", async () => {
  assert.equal((await post("/api/login", { password: "nope" })).status, 401);
  sent = undefined;
  for (const p of ["/api/me", "/api/oc/session", "/api/ib/v1/machines"]) assert.equal((await call(p)).status, 401);
  assert.equal((await call("/api/me", { headers: { cookie: "s=9999999999999.abcd" } })).status, 401);
  assert.equal(sent, undefined);
});
test("signed in: keys are added by the gateway, not the app", async () => {
  await call("/api/oc/session?limit=1", { headers: { cookie } });
  assert.equal(sent.url, "https://opencode.test/session?limit=1");
  assert.match(sent.headers.get("authorization"), /^Basic /);
  await post("/api/ib/v1/machines/m1/resume", {}, cookie);
  assert.equal(sent.url, "https://api.instabox.sh/v1/machines/m1/resume");
  assert.equal(sent.headers.get("authorization"), "Bearer test-key");
  assert.ok(sent.headers.get("idempotency-key"));
  assert.equal((await call("/api/oc/session", { method: "POST", headers: { cookie, origin: "https://evil.test" } })).status, 403);
});
test("changing the password signs out old sessions", async () => {
  assert.equal((await post("/api/password", { password: "nope", next: second }, cookie)).status, 400);
  const r = await post("/api/password", { password: first, next: second }, cookie);
  assert.equal(r.status, 200);
  assert.equal((await call("/api/me", { headers: { cookie } })).status, 401);
  assert.equal((await call("/api/me", { headers: { cookie: cookieOf(r) } })).status, 200);
  assert.equal((await post("/api/login", { password: first })).status, 401);
  assert.equal((await post("/api/login", { password: second })).status, 200);
});
test("ten wrong tries lock the door for a while", async () => {
  for (let i = 0; i < 10; i++) await post("/api/login", { password: "nope" });
  assert.equal((await post("/api/login", { password: second })).status, 429);
});
test("a reset value lets the owner choose again", async () => {
  const e = { ...env, PASSWORD_RESET: "1" };
  assert.equal((await (await call("/api/me", {}, e)).json()).setup, true);
  assert.equal((await post("/api/setup", { password: first }, "", e)).status, 200);
});
test("the owner can give the private link and key inside the app", async () => {
  const e = { ...env, AUTH: memoryAuth(), INSTABOX_KEY: undefined };
  const c = cookieOf(await post("/api/setup", { password: first }, "", e));
  assert.equal((await call("/api/ib/v1/machines", { headers: { cookie: c } }, e)).status, 400);
  assert.equal((await post("/api/connection", { link: "not a link" }, c, e)).status, 400);
  const saved = await (await post("/api/connection", { link: "https://box.test/?_token=abc", instabox: "ib-test" }, c, e)).json();
  assert.deepEqual(saved, { opencode: "https://box.test", token: true, instabox: true });
  await call("/api/oc/session", { headers: { cookie: c } }, e);
  assert.equal(sent.url, "https://box.test/session");
  assert.equal(sent.headers.get("authorization"), "Bearer abc");
  await call("/api/ib/v1/machines", { headers: { cookie: c } }, e);
  assert.equal(sent.headers.get("authorization"), "Bearer ib-test");
  assert.equal((await call("/api/connection", {}, e)).status, 401);
});
