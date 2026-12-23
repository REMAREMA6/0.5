// The door between the app and the server: checks the password, then passes requests to OpenCode and InstaBox.
// Secrets (set by the owner, never in the repo): INSTABOX_KEY, MACHINE_ID, OPENCODE_URL, OPENCODE_PASSWORD.
// The app password is chosen in the app on first open. Only a salted hash of it is kept.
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

/** Holds the one password. A single copy exists, so two people cannot both claim it. */
export class Auth {
  constructor(state) { this.state = state; }
  fetch(request) { return this.state.blockConcurrencyWhile(() => this.handle(request)); }
  async handle(request) {
    const { op, password = "", next = "", reset = "", set } = await request.json();
    const store = this.state.storage;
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

/** Splits a private link into the address and its token. */
function readLink(text) {
  let u;
  try { u = new URL(text.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  return { url: u.origin + u.pathname.replace(/\/$/, ""), token: u.searchParams.get("_token") ?? "" };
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
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!env.AUTH) return json({ error: "The password store is missing" }, 503);
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "wrong origin" }, 403);
    const input = async () => (await request.json().catch(() => ({}))) ?? {};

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
    if (path === "/api/me") return json({ machine: env.MACHINE_ID ?? "" });

    const links = await (await auth(env, { op: "links" })).json();
    const shown = () => json({ opencode: links.url ?? env.OPENCODE_URL ?? "", token: !!links.token, instabox: !!(links.instabox || env.INSTABOX_KEY) });
    if (path === "/api/connection" && request.method === "GET") return shown();
    if (path === "/api/connection" && request.method === "POST") {
      const { link = "", instabox = "" } = await input();
      const set = {};
      if (String(link).trim()) {
        const read = readLink(String(link));
        if (!read) return json({ error: "Paste the full https link" }, 400);
        Object.assign(set, read);
      }
      if (String(instabox).trim()) set.instabox = String(instabox).trim();
      Object.assign(links, await (await auth(env, { op: "links", set })).json());
      return shown();
    }

    if (path.startsWith("/api/oc/")) {
      const headers = links.token ? { authorization: "Bearer " + links.token } : env.OPENCODE_PASSWORD ? { authorization: "Basic " + btoa("opencode:" + env.OPENCODE_PASSWORD) } : {};
      return forward(request, (links.url ?? env.OPENCODE_URL).replace(/\/$/, "") + path.slice(7) + url.search, headers);
    }
    if (path.startsWith("/api/ib/v1/")) {
      const key = links.instabox || env.INSTABOX_KEY;
      if (!key) return json({ error: "Add your InstaBox key: menu, then Connection" }, 400);
      const headers = { authorization: "Bearer " + key };
      if (request.method !== "GET") headers["idempotency-key"] = crypto.randomUUID();
      if (request.headers.get("x-confirm-delete")) headers["x-confirm-delete"] = request.headers.get("x-confirm-delete");
      return forward(request, "https://api.instabox.sh" + path.slice(7) + url.search, headers);
    }
    return json({ error: "not found" }, 404);
  },
};
