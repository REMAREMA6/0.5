// node --test gateway/*.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { memoryAuth } from "./memory.mjs";
import worker from "./worker.js";

const env = { AUTH: memoryAuth(), ASSETS: { fetch: () => new Response("app") } };
const sent = [];
let answer = () => ({});
globalThis.fetch = async (url, init) => { sent.push({ url: String(url), ...init }); return new Response(JSON.stringify(answer(String(url), init)), { headers: { "content-type": "application/json" } }); };
const call = (path, init) => worker.fetch(new Request("https://app.test" + path, init), env);
let cookie;
const post = (path, body) => call(path, { method: "POST", headers: { cookie }, body: JSON.stringify(body) });
const act = (body) => post("/api/connections", body);

test("connections need the owner signed in, and never give secrets back", async () => {
  assert.equal((await call("/api/connections")).status, 401);
  cookie = (await post("/api/setup", { password: "a-test-password" })).headers.get("set-cookie").split(";")[0];
  await act({ act: "app", name: "github", data: { clientId: "id1", clientSecret: "SECRET1" } });
  await act({ act: "key", data: { name: "sanity", base: "https://api.sanity.io/", key: "SECRET2" } });
  const text = await (await call("/api/connections", { headers: { cookie } })).text();
  assert.ok(text.includes("sanity") && !text.includes("SECRET"));
  assert.equal((await act({ act: "key", data: { name: "x", base: "http://plain.test", key: "k" } })).status, 400);
  assert.equal((await act({ act: "token", name: "sanity" })).status, 404);
});
test("sign-in: a wrong state is refused, the right one stores the token once", async () => {
  const { url } = await (await act({ act: "begin", name: "github" })).json();
  const q = new URL(url).searchParams;
  assert.equal(q.get("redirect_uri"), "https://app.test/api/connect/github/callback");
  assert.ok(q.get("code_challenge"));
  const picked = await (await act({ act: "begin", name: "github", data: { scope: "repo delete_repo" } })).json();
  assert.equal(new URL(picked.url).searchParams.get("scope"), "repo delete_repo");
  q.set("state", new URL(picked.url).searchParams.get("state"));
  assert.match((await call("/api/connect/github/callback?code=c&state=wrong")).headers.get("location"), /connect_error/);
  answer = () => ({ access_token: "GHTOKEN" });
  const good = "/api/connect/github/callback?code=c&state=" + q.get("state");
  assert.equal((await call(good)).headers.get("location"), "/?connected=github");
  assert.match((await call(good)).headers.get("location"), /connect_error/);
});
test("the server's key is made on start and reaches only the service's own host", async () => {
  answer = (u) => (u.endsWith("/v1/machines") ? { machines: [{ id: "m1", state: "running" }] } : { exitCode: 1 });
  await post("/api/connection", { instabox: "ib" });
  sent.length = 0;
  await post("/api/start", {});
  const handed = JSON.parse(sent.find((s) => s.body?.includes("connect.env")).body).cmd;
  const envFile = atob(/echo (\S+) \| base64 -d > \$HOME\/\.05\/connect\.env/.exec(handed)[1]);
  const key = /CONNECT_KEY=(\w+)/.exec(envFile)[1];
  const use = (path, k = key) => call(path, { headers: { authorization: "Bearer " + k, cookie: "x=1" } });
  assert.equal((await use("/api/use/github/user", "nope")).status, 401);
  answer = () => ({});
  sent.length = 0;
  await use("/api/use/github/user?a=1");
  assert.equal(sent[0].url, "https://api.github.com/user?a=1");
  assert.equal(sent[0].headers.get("authorization"), "Bearer GHTOKEN");
  assert.equal(sent[0].headers.get("cookie"), null);
  await use("/api/use/github//evil.test/x");
  assert.ok(sent[1].url.startsWith("https://api.github.com/"));
  await use("/api/use/sanity/v1/x");
  assert.equal(sent[2].url, "https://api.sanity.io/v1/x");
  assert.equal((await use("/api/use/google/drive/v3/files")).status, 404);
});
test("an expired token is refreshed before use", async () => {
  await act({ act: "app", name: "google", data: { clientId: "g", clientSecret: "s" } });
  const state = new URL((await (await act({ act: "begin", name: "google" })).json()).url).searchParams.get("state");
  answer = () => ({ access_token: "OLD", refresh_token: "R", expires_in: 1 });
  await call(`/api/connect/google/callback?code=c&state=${state}`);
  const key = (await (await env.AUTH.get("owner").fetch("https://auth/", { method: "POST", body: '{"op":"links"}' })).json()).agent;
  answer = (u) => (u.includes("oauth2.googleapis.com") ? { access_token: "NEW", expires_in: 3600 } : {});
  sent.length = 0;
  await call("/api/use/google/gmail.googleapis.com/gmail/v1/users/me/profile", { headers: { authorization: "Bearer " + key } });
  assert.equal(sent[1].url, "https://gmail.googleapis.com/gmail/v1/users/me/profile");
  assert.equal(sent[1].headers.get("authorization"), "Bearer NEW");
});
test("voice goes to Groq when its key is saved, and to Cloudflare if Groq fails", async () => {
  env.AI = { run: async () => ({ text: "from cloudflare" }) };
  const say = async () => (await call("/api/transcribe", { method: "POST", headers: { cookie, "content-type": "audio/webm" }, body: "sound" })).json();
  assert.equal((await say()).text, "from cloudflare");
  await act({ act: "key", data: { name: "groq", base: "https://api.groq.com/openai/v1", key: "GROQKEY" } });
  answer = () => ({ text: " from groq " });
  sent.length = 0;
  assert.deepEqual(await say(), { text: "from groq" });
  assert.equal(sent[0].url, "https://api.groq.com/openai/v1/audio/transcriptions");
  assert.equal(sent[0].headers.authorization, "Bearer GROQKEY");
  assert.equal(sent[0].body.get("model"), "whisper-large-v3-turbo");
  answer = () => ({ error: { message: "bad key" } });
  const back = await say();
  assert.equal(back.text, "from cloudflare");
  assert.match(back.note, /bad key/);
});
