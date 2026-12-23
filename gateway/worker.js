// The door between the app and the server: checks the password, then passes requests to OpenCode and InstaBox.
// Secrets (set by the owner, never in the repo): APP_PASSWORD, INSTABOX_KEY, MACHINE_ID, OPENCODE_URL, OPENCODE_PASSWORD.
const DAY = 86400000;
const enc = new TextEncoder();

async function sign(text, secret) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, enc.encode(text));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

async function signedIn(request, env) {
  const found = /(?:^|;\s*)s=(\d+)\.([0-9a-f]+)/.exec(request.headers.get("cookie") ?? "");
  return !!found && +found[1] > Date.now() && same(found[2], await sign(found[1], env.APP_PASSWORD));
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
    if (!env.APP_PASSWORD || env.APP_PASSWORD.length < 12) return json({ error: "Set APP_PASSWORD (at least 12 characters)" }, 503);
    const origin = request.headers.get("origin");
    if (origin && origin !== url.origin) return json({ error: "wrong origin" }, 403);

    if (path === "/api/login" && request.method === "POST") {
      const { password = "" } = await request.json().catch(() => ({}));
      if (!same(await sign(String(password), "login"), await sign(env.APP_PASSWORD, "login"))) {
        await new Promise((done) => setTimeout(done, 1500));
        return json({ error: "Wrong password" }, 401);
      }
      const until = String(Date.now() + 30 * DAY);
      const secure = url.protocol === "https:" ? "; Secure" : "";
      return json({ ok: true }, 200, { "set-cookie": `s=${until}.${await sign(until, env.APP_PASSWORD)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${secure}` });
    }
    if (!(await signedIn(request, env))) return json({ error: "locked" }, 401);
    if (path === "/api/logout") return json({ ok: true }, 200, { "set-cookie": "s=; Path=/; Max-Age=0" });
    if (path === "/api/me") return json({ machine: env.MACHINE_ID ?? "" });

    if (path.startsWith("/api/oc/")) {
      const auth = env.OPENCODE_PASSWORD ? { authorization: "Basic " + btoa("opencode:" + env.OPENCODE_PASSWORD) } : {};
      return forward(request, env.OPENCODE_URL.replace(/\/$/, "") + path.slice(7) + url.search, auth);
    }
    if (path.startsWith("/api/ib/v1/")) {
      const headers = { authorization: "Bearer " + env.INSTABOX_KEY };
      if (request.method !== "GET") headers["idempotency-key"] = crypto.randomUUID();
      if (request.headers.get("x-confirm-delete")) headers["x-confirm-delete"] = request.headers.get("x-confirm-delete");
      return forward(request, "https://api.instabox.sh" + path.slice(7) + url.search, headers);
    }
    return json({ error: "not found" }, 404);
  },
};
