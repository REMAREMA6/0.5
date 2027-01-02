// The door between the app and the server: checks the password, then passes requests to OpenCode and InstaBox.
// Secrets (set by the owner, never in the repo): INSTABOX_KEY, MACHINE_ID, OPENCODE_URL, OPENCODE_PASSWORD.
// The app password is chosen in the app on first open. Only a salted hash of it is kept.
import { connections, giveModels, handOver, MODELS, newKey, use } from "./connect.js";
import BRIDGE from "./terminal-bridge.js";
const DAY = 86400000;
const enc = new TextEncoder();
const hex = (bytes) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));

async function sign(text, secret) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(text)));
}
async function hash(password, salt) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(salt), iterations: 100000 }, key, 256));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const P256 = { name: "ECDSA", namedCurve: "P-256" };

// What lets a phone install the app and hear from it while it is closed.
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#181a1b"/><text x="256" y="320" font-family="serif" font-size="200" text-anchor="middle" fill="#4fb3a1">0.5</text></svg>';
const MANIFEST = JSON.stringify({ name: "0.5", short_name: "0.5", start_url: "/", display: "standalone", background_color: "#181a1b", theme_color: "#181a1b", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] });
const SERVICE_WORKER = `
self.addEventListener("install", () => self.skipWaiting());
const tell = (said) => fetch("/api/push/phone?said=" + encodeURIComponent(said), { method: "POST" }).catch(() => {});
self.addEventListener("push", (event) => event.waitUntil((async () => {
  const news = await fetch("/api/push/last").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const open = await clients.matchAll({ type: "window" });
  if (!news.test && open.some((c) => c.visibilityState === "visible")) return tell("arrived, app was open so nothing shown");
  try {
  await self.registration.showNotification(news.title || "0.5", { body: news.body || "Something new is waiting.", tag: news.chat || "0.5", data: news.chat || "" });
    await tell("shown: " + (news.title || "0.5"));
  } catch (error) { await tell("could not show: " + error.message); }
})()));
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const to = event.notification.data ? "/?chat=" + encodeURIComponent(event.notification.data) : "/";
  event.waitUntil((async () => {
    const [open] = await clients.matchAll({ type: "window" });
    if (open) { await open.focus(); return open.navigate(to).catch(() => {}); }
    return clients.openWindow(to);
  })());
});
`;
const FILES = { "/manifest.webmanifest": [MANIFEST, "application/manifest+json"], "/sw.js": [SERVICE_WORKER, "text/javascript"], "/icon.svg": [ICON, "image/svg+xml"] };

/** Where OpenCode is and how to get in. */
const target = (env, links) => ({
  url: (links.url ?? env.OPENCODE_URL ?? "").replace(/\/$/, ""),
  headers: links.token ? { authorization: "Bearer " + links.token } : env.OPENCODE_PASSWORD ? { authorization: "Basic " + btoa("opencode:" + env.OPENCODE_PASSWORD) } : {},
});

/** Where the chat goes: the translator in front of the terminal's own OpenCode service, once it has been set up. */
const chat = (env, links) => (links.tUrl ? { url: links.tUrl, headers: { authorization: "Bearer " + (links.tToken ?? "") } } : target(env, links));

/** Holds the one password. A single copy exists, so two people cannot both claim it. */
export class Auth {
  constructor(state, env) { this.state = state; this.env = env ?? {}; }
  fetch(request) { return this.state.blockConcurrencyWhile(() => this.handle(request)); }
  async handle(request) {
    const input = await request.json();
    const { op, password = "", next = "", reset = "", set } = input;
    const store = this.state.storage;
    if (op === "connections") return connections(store, input);
    if (op.startsWith("push-")) return this.push(op, set);
    let rec = await store.get("owner");
    // A new PASSWORD_RESET value forgets the old password.
    if (rec && rec.reset !== reset) rec = undefined;
    const save = async (chosen) => {
      if (chosen.length < 8) return json({ error: "Use 8 characters or more" }, 400);
      const salt = random();
      const fresh = { salt, hash: await hash(chosen, salt), key: random(), reset, fails: 0, until: 0 };
      await store.put("owner", fresh);
      return json({ key: fresh.key });
    };
    // The addresses and keys the owner typed into the app. Never sent back to the browser.
    if (op === "links") {
      const links = { ...(await store.get("links")), ...set };
      if (set) await store.put("links", links);
      return json(links);
    }
    if (op === "setup") return rec ? json({ error: "A password is already set" }, 409) : save(password);
    if (!rec) return json({ setup: true }, 404);
    if (op === "key") return json({ key: rec.key });
    if (rec.until > Date.now()) return json({ error: "Too many tries. Wait 5 minutes." }, 429);
    if (!same(await hash(password, rec.salt), rec.hash)) {
      rec.fails += 1;
      if (rec.fails >= 10) { rec.fails = 0; rec.until = Date.now() + 300000; }
      await store.put("owner", rec);
      return json({ error: "Wrong password" }, 401);
    }
    if (op === "change") return save(next);
    if (rec.fails) await store.put("owner", { ...rec, fails: 0 });
    return json({ key: rec.key });
  }
}

// Notifications. The signing key is made here and never leaves.
Object.assign(Auth.prototype, {
  async vapid() {
    let keys = await this.state.storage.get("vapid");
    if (!keys) {
      const pair = await crypto.subtle.generateKey(P256, true, ["sign", "verify"]);
      keys = { private: await crypto.subtle.exportKey("jwk", pair.privateKey), public: b64(await crypto.subtle.exportKey("raw", pair.publicKey)) };
      await this.state.storage.put("vapid", keys);
    }
    return keys;
  },
  /** Rings every phone. The words are fetched by the phone itself, so nothing private goes to the push company. */
  async ring(news) {
    const store = this.state.storage;
    await store.put("news", news);
    const keys = await this.vapid();
    const key = await crypto.subtle.importKey("jwk", keys.private, P256, false, ["sign"]);
    const part = (o) => b64(enc.encode(JSON.stringify(o)));
    const phones = (await store.get("phones")) ?? [];
    const gone = [];
    const answers = await Promise.all(phones.map(async (endpoint) => {
      const head = part({ typ: "JWT", alg: "ES256" }) + "." + part({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: "https://app.0-5.workers.dev" });
      const jwt = head + "." + b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head)));
      const r = await fetch(endpoint, { method: "POST", headers: { authorization: `vapid t=${jwt}, k=${keys.public}`, ttl: "86400", urgency: "high" } }).catch(() => null);
      if (r && (r.status === 404 || r.status === 410)) gone.push(endpoint);
      return r?.status ?? 0;
    }));
    if (gone.length) await store.put("phones", phones.filter((p) => !gone.includes(p)));
    await this.note(`sent "${news.title}: ${news.body}" to ${phones.length} phone(s), push service answered ${answers.join(", ") || "-"}`);
    return answers;
  },
  /** The last things that happened to notifications, to find where one got lost. Holds no addresses or keys. */
  async note(what) {
    const log = (await this.state.storage.get("pushlog")) ?? [];
    await this.state.storage.put("pushlog", [...log, `${new Date().toISOString()} ${what}`].slice(-30));
  },
  async push(op, set) {
    const store = this.state.storage;
    if (op === "push-key") return json({ key: (await this.vapid()).public });
    if (op === "push-news") return json((await store.get("news")) ?? {});
    if (op === "push-log") return json((await store.get("pushlog")) ?? []);
    if (op === "push-phone") { await this.note("phone says: " + String(set).slice(0, 120)); return json({ ok: true }); }
    if (op === "push-add") {
      const phones = ((await store.get("phones")) ?? []).filter((p) => p !== set);
      await store.put("phones", [...phones, set].slice(-5));
      const [status] = (await this.ring({ title: "0.5", body: "Notifications are on.", test: true })).slice(-1);
      return status >= 200 && status < 300 ? json({ ok: true }) : json({ error: `The phone's push service refused (${status})` }, 502);
    }
    if (op === "push-watch") {
      if (!((await store.get("phones")) ?? []).length) return json({ ok: true });
      await this.note("watching a task");
      await store.put("watch", { ...(await store.get("watch")), [set]: { since: Date.now(), asked: "", missed: 0 } });
      await store.setAlarm(Date.now() + this.every());
      return json({ ok: true });
    }
    return json({ error: "not found" }, 404);
  },
  every() { return +this.env.PUSH_EVERY || 15000; },
  /** Looks in on running tasks while the app may be closed. */
  async alarm() {
    const store = this.state.storage;
    const watch = (await store.get("watch")) ?? {};
    const links = (await store.get("links")) ?? {};
    // Perch chats are named pc_..., so each task is asked about where it runs.
    const at = (id) => (id.startsWith("pc_") ? perch(links) : chat(this.env, links));
    const get = async ({ url, headers }, path) => { const r = await fetch(url + path, { headers, redirect: "manual" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    const states = new Map();
    const state = (to) => { if (!states.has(to.url)) states.set(to.url, Promise.all([get(to, "/session/status"), get(to, "/permission")]).catch((error) => this.note("could not ask the server: " + error.message).then(() => []))); return states.get(to.url); };
    const done = [], news = [];
    for (const [id, task] of Object.entries(watch)) {
      const read = (path) => get(at(id), path);
      const [busy, waiting] = await state(at(id));
      const title = async () => (await read("/session/" + encodeURIComponent(id)).catch(() => ({}))).title || "Your task";
      if (!busy) {
        if (++task.missed >= 20) { done.push(id); news.push({ title: "Lost contact with the server", body: "Open 0.5 to check on your task.", chat: id }); }
        continue;
      }
      task.missed = 0;
      const ask = waiting.find((p) => p.sessionID === id);
      if (ask) {
        if (task.asked !== ask.id) { task.asked = ask.id; news.push({ title: "Needs your approval", body: await title(), chat: id }); }
      } else if (busy[id]?.type === "retry" && (busy[id].action || busy[id].next - Date.now() > 60000)) {
        if (!task.stuck) { task.stuck = true; news.push({ title: "Task is stuck", body: busy[id].message || "The model refused. Open 0.5.", chat: id }); }
      } else if (!busy[id]) { done.push(id); news.push({ title: "Task finished", body: await title(), chat: id }); }
      if (Date.now() - task.since > 6 * 3600000) done.push(id);
    }
    // Read again: a new task may have been added while we were asking.
    const now = (await store.get("watch")) ?? {};
    for (const [id, task] of Object.entries(watch)) if (now[id]?.since === task.since) now[id] = task;
    for (const id of done) if (now[id]?.since === watch[id].since) delete now[id];
    await store.put("watch", now);
    for (const item of news) await this.ring(item);
    if (Object.keys(now).length) await store.setAlarm(Date.now() + this.every());
  },
});

const auth = (env, body) => env.AUTH.get(env.AUTH.idFromName("owner")).fetch("https://auth/", { method: "POST", body: JSON.stringify({ ...body, reset: env.PASSWORD_RESET ?? "" }) });

async function signedIn(request, key) {
  const found = /(?:^|;\s*)s=(\d+)\.([0-9a-f]+)/.exec(request.headers.get("cookie") ?? "");
  return !!found && +found[1] > Date.now() && same(found[2], await sign(found[1], key));
}

/** Passes on the answer from the password keeper, adding the sign-in cookie when it gives a key. */
async function enter(url, answer) {
  const body = await answer.json();
  if (!answer.ok) return json(body, answer.status);
  const until = String(Date.now() + 30 * DAY);
  const secure = url.protocol === "https:" ? "; Secure" : "";
  return json({ ok: true }, 200, { "set-cookie": `s=${until}.${await sign(until, body.key)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${secure}` });
}

const up = (port, path, begin) => `up() { curl -s -o /dev/null http://127.0.0.1:${port}${path}; }; up || { ${begin} </dev/null & for i in $(seq 30); do sleep 1; up && break; done; }; up`;
const ENGINES = {
  opencode: { port: 4096, saved: (l) => ({ url: l.url, token: l.token }), cmd: up(4096, "", "eval \"$(grep -E '^export [A-Z0-9_]+_API_KEY=' $HOME/.bashrc)\"; cd $HOME && nohup opencode serve --hostname 0.0.0.0 --port 4096 >/tmp/opencode-05.log 2>&1") },
  perch: { port: 4097, saved: (l) => ({ url: l.pcUrl, token: l.pcToken }), cmd: "[ -f $HOME/.05/perch-bridge.mjs ] || exit 3; " + up(4097, "/health", "cd $HOME && nohup node $HOME/.05/perch-bridge.mjs >/tmp/perch-05.log 2>&1") },
};
/** Puts the newest translator on the machine and starts it. A changed one replaces the one that is running. */
const bridge = () => {
  const bytes = new TextEncoder().encode(BRIDGE);
  const text = btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
  const file = "$HOME/.05/terminal-bridge.mjs";
  return `mkdir -p $HOME/.05 && echo ${text} | base64 -d > ${file}.new; cmp -s ${file}.new ${file} || { mv ${file}.new ${file}; pkill -f "^node /.*terminal-bridge[.]mjs"; sleep 1; }; ` + up(4098, "/health", `cd $HOME && nohup node ${file} >/tmp/terminal-05.log 2>&1`);
};
const perch = (links) => ({ url: links.pcUrl ?? "http://127.0.0.1:1", headers: { authorization: "Bearer " + (links.pcToken ?? "") } });

/** Gives OpenCode the model keys saved in 0.5. A server that is asleep or slow gets them the next time it starts. */
async function shareModels(env, origin) {
  const links = await (await auth(env, { op: "links" })).json();
  const agent = links.agent ?? newKey();
  if (!links.agent) await auth(env, { op: "links", set: { agent } });
  const { models } = await (await auth(env, { op: "connections", act: "list", origin })).json();
  const to = target(env, links);
  if (to.url) await giveModels(to, origin, agent, models.filter((m) => m.saved).map((m) => m.id)).catch(() => {});
}

/** Calls InstaBox with the owner's key. */
const instabox = (env, key) => async (method, path, body) => {
  const headers = { authorization: "Bearer " + key };
  if (method !== "GET") headers["idempotency-key"] = crypto.randomUUID();
  if (body) headers["content-type"] = "application/json";
  const r = await fetch((env.IB_BASE || "https://api.instabox.sh") + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`InstaBox ${r.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
};

// Keys kept on the server itself, as "export NAME='key'" lines in .bashrc. Only their names are ever read back.
const KEY_NAME = /^[A-Z][A-Z0-9_]{0,60}_API_KEY$/;
const KEY_VALUE = /^[\x21-\x7e]{1,2000}$/;
const base64 = (text) => btoa(Array.from(enc.encode(text), (b) => String.fromCharCode(b)).join(""));
const NAMES = "grep -oE '^export [A-Z0-9_]+_API_KEY=' $HOME/.bashrc 2>/dev/null | sed 's/^export //;s/=$//' | sort -u; true";
const writeKey = (name, key) => [
  'f="$HOME/.bashrc"; touch "$f" && t=$(mktemp) || exit 1',
  `grep -v "^export ${name}=" "$f" > "$t"; [ $? -le 1 ] || exit 1`,
  ...(key === undefined ? [] : ['[ -s "$t" ] && [ -n "$(tail -c1 "$t")" ] && echo >> "$t"', `echo ${base64(`export ${name}='${key.replaceAll("'", "'\\''")}'\n`)} | base64 -d >> "$t"`]),
  'cat "$t" > "$f" || exit 1; rm -f "$t"',
].join("\n");
/** Waits on the machine until no task is running, then restarts both OpenCode servers so they read the keys. */
const restartWhenIdle = () => {
  const script = [
    'while s=$(curl -sf -m 10 http://127.0.0.1:4098/session/status) && [ "$s" != "{}" ]; do sleep 5; done',
    'rm -f "$HOME/.05/restart.pid"',
    'bash -ic "opencode service restart"',
    'pkill -f "[s]erve --hostname 0.0.0.0 --port 4096" && sleep 2',
    ENGINES.opencode.cmd,
  ].join("\n");
  return `mkdir -p $HOME/.05 && echo ${base64(script)} | base64 -d > $HOME/.05/restart-opencode.sh || exit 1
[ -f $HOME/.05/restart.pid ] && kill $(cat $HOME/.05/restart.pid) 2>/dev/null
nohup bash $HOME/.05/restart-opencode.sh >/tmp/restart-05.log 2>&1 </dev/null & echo $! > $HOME/.05/restart.pid`;
};

/** Lists, saves and removes the keys in the server's .bashrc. */
async function serverKeys(request, env, links, input) {
  const key = links.instabox || env.INSTABOX_KEY;
  if (!key) return json({ error: "Add your InstaBox key first" }, 400);
  const saving = request.method === "POST";
  let change;
  if (saving) {
    const { act, name = "", key: value = "" } = await input();
    if (!["save", "remove"].includes(act)) return json({ error: "not found" }, 404);
    if (!KEY_NAME.test(name)) return json({ error: "Use capital letters, numbers and _, ending in _API_KEY" }, 400);
    if (act === "save" && !KEY_VALUE.test(value)) return json({ error: "Paste the key on one line, without spaces" }, 400);
    change = writeKey(name, act === "save" ? value : undefined);
  }
  const api = instabox(env, key);
  try {
    const { machines } = await api("GET", "/v1/machines");
    const machine = machines.find((m) => m.id === env.MACHINE_ID) ?? machines[0];
    if (machine?.state !== "running") return json({ error: "The server is not running. Wake it first." }, 409);
    const run = async (cmd) => {
      const ran = await api("POST", `/v1/machines/${machine.id}/exec`, { cmd, timeoutSeconds: 30 });
      if (ran.exitCode !== 0) throw new Error("The server could not do that");
      return ran.stdout ?? "";
    };
    let waiting = false;
    if (saving) {
      await run(change);
      const to = chat(env, links);
      const busy = await fetch(to.url + "/session/status", { headers: to.headers, redirect: "manual" }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
      waiting = Object.keys(busy ?? {}).length > 0;
      await run(restartWhenIdle());
    }
    const names = (await run(NAMES)).split("\n").filter((n) => KEY_NAME.test(n));
    return json({ names, waiting });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}

/** Wakes the machine, starts OpenCode if it is not running, and fetches a private link to it. */
async function start(env, links, engine, origin) {
  const key = links.instabox || env.INSTABOX_KEY;
  if (!key) return json({ error: "Add your InstaBox key: menu, then Connection" }, 400);
  const api = instabox(env, key);
  try {
    const { machines } = await api("GET", "/v1/machines");
    const machine = machines.find((m) => m.id === env.MACHINE_ID) ?? machines[0];
    if (!machine) return json({ error: "No InstaBox machine found" }, 404);
    const at = "/v1/machines/" + machine.id;
    if (machine.state !== "running") {
      if (machine.desiredState !== "running") await api("POST", at + "/resume");
      return json({ step: "waking" });
    }
    const { port: number, cmd, saved } = ENGINES[engine];
    const agent = links.agent ?? newKey();
    if (!links.agent) await auth(env, { op: "links", set: { agent } });
    const { oauth, keys, models } = await (await auth(env, { op: "connections", act: "list", origin })).json();
    // Written before the engine starts, so it reads the instructions. A failure here must not stop the chat.
    await api("POST", at + "/exec", { cmd: handOver(origin, agent, [...oauth.filter((c) => c.connected), ...keys, ...models.filter((m) => m.saved)].map((c) => c.id)), timeoutSeconds: 30 }).catch(() => {});
    const ran = await api("POST", at + "/exec", { cmd, timeoutSeconds: 60 });
    if (ran.exitCode === 3) return json({ error: "Perch is not set up on this machine yet" }, 400);
    if (ran.exitCode !== 0) return json({ step: "starting" });
    const link = saved(links);
    const works = link.token && (await fetch(link.url + "/session/status", { headers: { authorization: "Bearer " + link.token }, redirect: "manual" })).ok;
    if (!works) {
      const { ports } = await api("GET", at + "/ports");
      if (ports.some((p) => p.port === number)) await api("DELETE", at + "/ports/" + number);
      const made = await api("POST", at + "/ports", { port: number, access: "private" });
      await auth(env, { op: "links", set: engine === "perch" ? { pcUrl: made.url, pcToken: made.token } : { url: made.url, token: made.token } });
    }
    if (engine === "opencode") {
      await shareModels(env, origin);
      const talk = await api("POST", at + "/exec", { cmd: bridge(), timeoutSeconds: 60 });
      if (talk.exitCode !== 0) return json({ step: "starting" });
      const heard = links.tToken && (await fetch(links.tUrl + "/health", { headers: { authorization: "Bearer " + links.tToken }, redirect: "manual" })).ok;
      if (!heard) {
        const { ports } = await api("GET", at + "/ports");
        if (ports.some((p) => p.port === 4098)) await api("DELETE", at + "/ports/4098");
        const made = await api("POST", at + "/ports", { port: 4098, access: "private" });
        await auth(env, { op: "links", set: { tUrl: made.url, tToken: made.token } });
      }
    }
    return json({ step: "ready" });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}

/** Whisper on Groq, with the key the owner saved in Connections under the name "groq". */
async function groqWords(key, bytes, type) {
  const form = new FormData();
  const ending = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : type.includes("wav") ? "wav" : "webm";
  form.append("file", new Blob([bytes], { type }), "voice." + ending);
  form.append("model", "whisper-large-v3-turbo");
  form.append("language", "en");
  const r = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", { method: "POST", headers: { authorization: "Bearer " + key }, body: form, signal: AbortSignal.timeout(30000) });
  const out = await r.json().catch(() => ({}));
  if (!r.ok || typeof out.text !== "string") throw new Error(out.error?.message || `refused (${r.status})`);
  return out.text.trim();
}

/** Turns a voice note into words: Groq when its key is saved, otherwise (or if Groq fails) the owner's own Cloudflare account. */
async function transcribe(request, env) {
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length) return json({ error: "Nothing was recorded" }, 400);
  if (bytes.length > 10e6) return json({ error: "That recording is too long" }, 413);
  const saved = await auth(env, { op: "connections", act: "token", name: "groq" });
  let note;
  if (saved.ok) {
    try { return json({ text: await groqWords((await saved.json()).token, bytes, request.headers.get("content-type") || "audio/webm") }); }
    catch (e) { note = "Groq did not work: " + String(e.message).slice(0, 150); }
  }
  if (!env.AI) return json({ error: note ?? "Voice typing is not set up" }, 503);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  try {
    const out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(binary), language: "en", vad_filter: true });
    return json({ text: (out.text ?? "").trim(), note });
  } catch (e) {
    return json({ error: "Could not write that down: " + String(e.message).slice(0, 150) }, 502);
  }
}

/** OpenCode's settings answers carry the model keys. They are taken out before anything reaches the phone. */
const SETTINGS = /^\/(global\/config|config|config\/providers|provider)$/;
const SECRET = /^(key|apikey|x-05-key|x-api-key|authorization)$/i;
const hide = (value) => (Array.isArray(value) ? value.map(hide) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([k, v]) => !(SECRET.test(k) && typeof v === "string")).map(([k, v]) => [k, hide(v)])) : value);
async function withoutKeys(answer) {
  if (!answer.ok) return answer;
  try { return new Response(JSON.stringify(hide(await answer.json())), { status: answer.status, headers: answer.headers }); }
  catch { return json({ error: "OpenCode sent settings that could not be read" }, 502); }
}

async function forward(request, url, headers) {
  const h = new Headers(headers);
  for (const name of ["content-type", "accept"]) if (request.headers.get(name)) h.set(name, request.headers.get(name));
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
  try {
    const r = await fetch(url, { method: request.method, headers: h, body, redirect: "manual" });
    const out = new Headers({ "cache-control": "no-store" });
    if (r.headers.get("content-type")) out.set("content-type", r.headers.get("content-type"));
    return new Response(r.body, { status: r.status, headers: out });
  } catch {
    return json({ error: "unreachable" }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (FILES[path]) return new Response(FILES[path][0], { headers: { "content-type": FILES[path][1], "cache-control": "no-cache" } });
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!env.AUTH) return json({ error: "The password store is missing" }, 503);
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "wrong origin" }, 403);
    const input = async () => (await request.json().catch(() => ({}))) ?? {};
    const conn = (body) => auth(env, { op: "connections", origin: url.origin, ...body });

    // The server comes with its own key, not the owner's cookie.
    if (path.startsWith("/api/use/")) {
      const { agent } = await (await auth(env, { op: "links" })).json();
      const given = request.headers.get("x-05-key") ?? (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
      if (!agent || !same(given, agent)) return json({ error: "wrong key" }, 401);
      return use(request, url, conn);
    }
    // The service sends the browser back here. The cookie is not sent on that trip, so the one-time state proves it.
    const back = /^\/api\/connect\/([a-z]+)\/callback$/.exec(path);
    if (back && request.method === "GET") {
      const answer = await conn({ act: "finish", name: back[1], data: { code: url.searchParams.get("code"), state: url.searchParams.get("state") } });
      const said = answer.ok ? "connected=" + back[1] : "connect_error=" + encodeURIComponent((await answer.json()).error);
      return new Response(null, { status: 302, headers: { location: "/?" + said } });
    }

    if (request.method === "POST" && (path === "/api/setup" || path === "/api/login")) {
      const { password = "" } = await input();
      return enter(url, await auth(env, { op: path.slice(5), password: String(password) }));
    }
    const stored = await auth(env, { op: "key" });
    if (!stored.ok) return json({ error: "locked", setup: true }, 401);
    if (!(await signedIn(request, (await stored.json()).key))) return json({ error: "locked" }, 401);
    if (path === "/api/logout") return json({ ok: true }, 200, { "set-cookie": "s=; Path=/; Max-Age=0" });
    if (path === "/api/password" && request.method === "POST") {
      const { password = "", next = "" } = await input();
      const answer = await auth(env, { op: "change", password: String(password), next: String(next) });
      // A wrong current password must not look like being signed out.
      return answer.status === 401 ? json({ error: "Current password is wrong" }, 400) : enter(url, answer);
    }
    if (path === "/api/transcribe" && request.method === "POST") return transcribe(request, env);
    if (path === "/api/me") return json({ machine: env.MACHINE_ID ?? "" });

    const links = await (await auth(env, { op: "links" })).json();
    const shown = () => json({ opencode: links.url ?? env.OPENCODE_URL ?? "", token: !!links.token, instabox: !!(links.instabox || env.INSTABOX_KEY) });
    if (path === "/api/connection" && request.method === "GET") return shown();
    if (path === "/api/connection" && request.method === "POST") {
      const { instabox = "" } = await input();
      const set = {};
      if (String(instabox).trim()) set.instabox = String(instabox).trim();
      Object.assign(links, await (await auth(env, { op: "links", set })).json());
      return shown();
    }

    if (path === "/api/server-keys" && ["GET", "POST"].includes(request.method)) return serverKeys(request, env, links, input);
    if (path === "/api/connections" && request.method === "GET") return conn({ act: "list" });
    if (path === "/api/connections" && request.method === "POST") {
      const { act, name, data } = await input();
      if (!["app", "key", "remove", "begin"].includes(act)) return json({ error: "not found" }, 404);
      const answer = await conn({ act, name, data });
      // A model key saved or removed shows up in the model list straight away.
      if (answer.ok && ((act === "key" && MODELS[String(data?.name)]) || (act === "remove" && MODELS[name]))) await shareModels(env, url.origin);
      return answer;
    }

    if (path === "/api/start" && request.method === "POST") return start(env, links, "opencode", url.origin);
    if (path === "/api/pc-start" && request.method === "POST") return start(env, links, "perch", url.origin);
    if (path.startsWith("/api/pc/")) {
      const to = perch(links);
      const answer = await forward(request, to.url + path.slice(7) + url.search, to.headers);
      const sent = request.method === "POST" && /^\/api\/pc\/session\/([^/]+)\/prompt_async$/.exec(path);
      if (sent && answer.ok) await auth(env, { op: "push-watch", set: sent[1] });
      return answer;
    }
    if (path === "/api/push/key") return auth(env, { op: "push-key" });
    if (path === "/api/push/last") return auth(env, { op: "push-news" });
    if (path === "/api/push/log") return auth(env, { op: "push-log" });
    if (path === "/api/push/phone" && request.method === "POST") return auth(env, { op: "push-phone", set: url.searchParams.get("said") ?? "" });
    if (path === "/api/push/subscribe" && request.method === "POST") {
      const { endpoint = "" } = await input();
      const ok = String(endpoint).startsWith("https://") || (url.protocol === "http:" && String(endpoint).startsWith("http://127.0.0.1"));
      return ok ? auth(env, { op: "push-add", set: String(endpoint) }) : json({ error: "bad address" }, 400);
    }

    if (path.startsWith("/api/tm/")) {
      const to = chat(env, links);
      const answer = await forward(request, to.url + path.slice(7) + url.search, to.headers);
      const sent = request.method === "POST" && /^\/api\/tm\/session\/([^/]+)\/prompt_async$/.exec(path);
      if (sent && answer.ok) await auth(env, { op: "push-watch", set: sent[1] });
      return answer;
    }
    if (path.startsWith("/api/oc/")) {
      const to = target(env, links);
      const raw = await forward(request, to.url + path.slice(7) + url.search, to.headers);
      const answer = SETTINGS.test(path.slice(7).replace(/\/+$/, "")) ? await withoutKeys(raw) : raw;
      const sent = request.method === "POST" && /^\/api\/oc\/session\/([^/]+)\/prompt_async$/.exec(path);
      if (sent && answer.ok) await auth(env, { op: "push-watch", set: sent[1] });
      return answer;
    }
    if (path.startsWith("/api/ib/v1/")) {
      const key = links.instabox || env.INSTABOX_KEY;
      if (!key) return json({ error: "Add your InstaBox key: menu, then Connection" }, 400);
      const headers = { authorization: "Bearer " + key };
      if (request.method !== "GET") headers["idempotency-key"] = crypto.randomUUID();
      if (request.headers.get("x-confirm-delete")) headers["x-confirm-delete"] = request.headers.get("x-confirm-delete");
      return forward(request, (env.IB_BASE || "https://api.instabox.sh") + path.slice(7) + url.search, headers);
    }
    return json({ error: "not found" }, 404);
  },
};
