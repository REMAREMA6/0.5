// Connections: sign-ins and keys for other services. They stay here; neither the app nor the server ever reads them back.
// The server uses a service through /api/use/<name>/... with its own agent key.

export const PROVIDERS = {
  cloudflare: { label: "Cloudflare", auth: "https://dash.cloudflare.com/oauth2/auth", token: "https://dash.cloudflare.com/oauth2/token", api: "https://api.cloudflare.com", scope: "offline_access", pkce: true },
  vercel: { label: "Vercel", auth: "https://vercel.com/integrations/{slug}/new", token: "https://api.vercel.com/v2/oauth/access_token", api: "https://api.vercel.com", scope: "", slug: true },
  github: { label: "GitHub", auth: "https://github.com/login/oauth/authorize", token: "https://github.com/login/oauth/access_token", api: "https://api.github.com", scope: "repo workflow read:user", pkce: true },
  google: { label: "Google", auth: "https://accounts.google.com/o/oauth2/v2/auth", token: "https://oauth2.googleapis.com/token", api: "https://www.googleapis.com", hosts: ".googleapis.com", scope: "https://www.googleapis.com/auth/drive", pkce: true, extra: { access_type: "offline", prompt: "consent" } },
};

// Model providers. Their addresses are fixed here, so only the key is asked for, once, for chat and voice alike.
// "as" is what OpenCode calls the provider.
export const MODELS = {
  // Go serves three styles of model under one address; upstream() picks the right one by the request.
  "opencode-go": { label: "OpenCode Go", as: "opencode-go", base: "https://opencode.ai/inference/go", get: "https://opencode.ai/auth", own: true },
  nvidia: { label: "NVIDIA", as: "nvidia", base: "https://integrate.api.nvidia.com/v1", get: "https://build.nvidia.com/settings/api-keys" },
  kilo: { label: "Kilo", as: "kilo", base: "https://api.kilo.ai/api/gateway", get: "https://app.kilo.ai" },
  groq: { label: "Groq", as: "groq", base: "https://api.groq.com/openai/v1", get: "https://console.groq.com/keys" },
  gemini: { label: "Gemini", as: "google", base: "https://generativelanguage.googleapis.com/v1beta", get: "https://aistudio.google.com/apikey", header: "x-goog-api-key" },
};

const upstream = (path) => (path.startsWith("/messages") ? ["/anthropic/v1", "x-api-key"] : path.startsWith("/models/") ? ["/google/v1beta", "x-goog-api-key"] : ["/openai/v1", ""]);

const enc = new TextEncoder();
const random = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
const challenge = async (verifier) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(verifier))))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const callback = (origin, name) => `${origin}/api/connect/${name}/callback`;

async function exchange(provider, fields) {
  const r = await fetch(provider.token, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json", "user-agent": "0.5" }, body: new URLSearchParams(fields) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.access_token) throw new Error(data.error_description || data.error?.message || data.error || `refused (${r.status})`);
  return { token: data.access_token, refresh: data.refresh_token, until: data.expires_in ? Date.now() + data.expires_in * 1000 : 0, team: data.team_id || "" };
}

/** Runs inside the single store, so two requests never refresh the same token at once. */
export async function connections(store, { act, origin, name = "", data = {} }) {
  const all = (await store.get("connections")) ?? {};
  const keep = () => store.put("connections", all);
  const provider = PROVIDERS[name];

  if (act === "list") {
    return reply({
      oauth: Object.entries(PROVIDERS).map(([id, p]) => ({ id, label: p.label, callback: callback(origin, id), slug: !!p.slug, scope: all[id]?.scope ?? p.scope, ready: !!all[id]?.clientId, connected: !!all[id]?.tokens })),
      keys: Object.entries(all).filter(([id, c]) => c.key && !MODELS[id]).map(([id, c]) => ({ id, base: c.base })),
      models: Object.entries(MODELS).map(([id, m]) => ({ id, label: m.label, get: m.get, saved: !!all[id]?.key })),
    });
  }
  if (act === "app") {
    if (!provider) return reply({ error: "Unknown service" }, 404);
    const clientId = String(data.clientId ?? "").trim(), clientSecret = String(data.clientSecret ?? "").trim(), slug = String(data.slug ?? "").trim();
    if (!clientId || !clientSecret || (provider.slug && !/^[a-z0-9-]+$/.test(slug))) return reply({ error: "Fill in every box" }, 400);
    all[name] = { clientId, clientSecret, slug, scope: String(data.scope ?? provider.scope).trim() };
    await keep();
    return reply({ ok: true });
  }
  if (act === "key") {
    const id = String(data.name ?? "").trim().toLowerCase(), key = String(data.key ?? "").trim();
    let base;
    try { base = new URL(MODELS[id]?.base ?? String(data.base ?? "").trim()); } catch { return reply({ error: "That address is not valid" }, 400); }
    if (!/^[a-z0-9-]{1,40}$/.test(id) || PROVIDERS[id]) return reply({ error: "Use a different name: small letters, numbers and dashes" }, 400);
    if (base.protocol !== "https:" || !key) return reply({ error: "Give an https address and a key" }, 400);
    all[id] = { base: base.origin + base.pathname.replace(/\/$/, ""), key };
    await keep();
    return reply({ ok: true });
  }
  if (act === "remove") { delete all[name]; await keep(); return reply({ ok: true }); }

  if (act === "begin") {
    const c = all[name];
    if (!provider || !c?.clientId) return reply({ error: "Add the app's ID and secret first" }, 400);
    if (typeof data.scope === "string" && data.scope.trim()) { c.scope = data.scope.trim(); await keep(); }
    const state = random(), verifier = random();
    await store.put("pending", { state, verifier, name, until: Date.now() + 600000 });
    const url = new URL(provider.auth.replace("{slug}", c.slug));
    const q = url.searchParams;
    q.set("state", state);
    if (!provider.slug) {
      q.set("client_id", c.clientId);
      q.set("redirect_uri", callback(origin, name));
      q.set("response_type", "code");
      if (c.scope) q.set("scope", c.scope);
      for (const [k, v] of Object.entries(provider.extra ?? {})) q.set(k, v);
      if (provider.pkce) { q.set("code_challenge", await challenge(verifier)); q.set("code_challenge_method", "S256"); }
    }
    return reply({ url: url.href });
  }
  if (act === "finish") {
    const pending = await store.get("pending");
    const c = all[name];
    if (!provider || !c || !pending || pending.name !== name || pending.state !== data.state || pending.until < Date.now() || !data.code) return reply({ error: "That sign-in expired. Tap Connect again." }, 400);
    await store.put("pending", null);
    try {
      c.tokens = await exchange(provider, { grant_type: "authorization_code", code: data.code, client_id: c.clientId, client_secret: c.clientSecret, redirect_uri: callback(origin, name), ...(provider.pkce ? { code_verifier: pending.verifier } : {}) });
    } catch (e) { return reply({ error: `${provider.label}: ${e.message}` }, 502); }
    await keep();
    return reply({ ok: true });
  }
  if (act === "token") {
    const c = all[name];
    if (c?.key) return reply({ token: c.key, base: MODELS[name]?.base ?? c.base, header: MODELS[name]?.header, own: MODELS[name]?.own });
    if (!provider || !c?.tokens) return reply({ error: `${name} is not connected. Connect it in 0.5 under Connections.` }, 404);
    let t = c.tokens;
    if (t.until && t.until < Date.now() + 60000) {
      try {
        const fresh = await exchange(provider, { grant_type: "refresh_token", refresh_token: t.refresh ?? "", client_id: c.clientId, client_secret: c.clientSecret });
        t = c.tokens = { ...fresh, refresh: fresh.refresh ?? t.refresh, team: t.team };
        await keep();
      } catch (e) { return reply({ error: `${provider.label} needs connecting again: ${e.message}` }, 401); }
    }
    return reply({ token: t.token, base: provider.api, hosts: provider.hosts, team: t.team });
  }
  return reply({ error: "not found" }, 404);
}

/** Sends the server's request on to the service, adding the sign-in. Only that service's own host is reachable. */
export async function use(request, url, ask) {
  const found = /^\/api\/use\/([a-z0-9-]+)(\/.*)?$/.exec(url.pathname);
  if (!found) return reply({ error: "not found" }, 404);
  const [, name, rest = "/"] = found;
  const answer = await ask({ act: "token", name });
  if (!answer.ok) return answer;
  const { token, base, hosts, header: fixed, own } = await answer.json();
  let path = rest, root = base, header = fixed;
  if (own) { const [prefix, signs] = upstream(rest); path = prefix + rest; header = signs; }
  // Google has many hosts: /api/use/google/gmail.googleapis.com/gmail/v1/...
  const host = hosts && /^\/([a-z0-9-]+(?:\.[a-z0-9-]+)*)(\/.*)?$/.exec(rest);
  if (host && host[1].endsWith(hosts)) { root = "https://" + host[1]; path = host[2] ?? "/"; }
  const to = new URL(root + path + url.search);
  if (to.origin !== new URL(root).origin) return reply({ error: "wrong host" }, 400);
  const headers = new Headers({ "user-agent": "0.5", ...(header ? { [header]: token } : { authorization: "Bearer " + token }) });
  for (const h of [...(own ? ["user-agent", "anthropic-version", "anthropic-beta", // The organisation belongs to the OpenCode sign-in, which is kept apart from a saved key.
    ...[...request.headers.keys()].filter((k) => k !== "x-opencode-org-id" && (k.startsWith("x-opencode-") || k.startsWith("x-session-")))] : []), "content-type", "accept", "x-github-api-version", "idempotency-key", "x-goog-user-project", "range"]) if (request.headers.get(h)) headers.set(h, request.headers.get(h));
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();
  const r = await fetch(to.href, { method: request.method, headers, body, redirect: "manual" });
  const out = new Headers({ "cache-control": "no-store" });
  for (const h of ["content-type", "location", "link", "content-range"]) if (r.headers.get(h)) out.set(h, r.headers.get(h));
  return new Response(r.body, { status: r.status, headers: out });
}

/**
 * Puts the saved model providers into OpenCode, pointed back here, so the real keys never reach the server.
 * It only writes when something differs, and not while a task runs, because OpenCode reloads after a change.
 */
export async function giveModels(engine, origin, agentKey, saved) {
  const ask = async (path, method = "GET", body) => {
    const r = await fetch(engine.url + path, { method, headers: { ...engine.headers, "content-type": "application/json" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`OpenCode refused (${r.status})`);
    return r.json();
  };
  const now = await ask("/global/config");
  const off = new Set(now.disabled_providers ?? []), provider = {};
  for (const [id, m] of Object.entries(MODELS)) {
    const has = now.provider?.[m.as]?.options ?? {}, baseURL = `${origin}/api/use/${id}`, ours = has.baseURL === baseURL;
    if (!saved.includes(id)) { if (ours) off.add(m.as); continue; }
    off.delete(m.as);
    // Gemini's library signs with its own header, so the server's key is also given the usual way.
    // A newer OpenCode puts its own sign-in in Authorization, so the key also travels in a header of 0.5's own.
    if (!ours || has.apiKey !== agentKey || has.headers?.["x-05-key"] !== agentKey) provider[m.as] = { options: { baseURL, apiKey: agentKey, headers: { "x-05-key": agentKey, ...(m.header || m.own ? { authorization: "Bearer " + agentKey } : {}) } } };
  }
  const disabled = [...off];
  if (!Object.keys(provider).length && String(disabled) === String(now.disabled_providers ?? [])) return;
  if (Object.keys(await ask("/session/status")).length) return;
  await ask("/global/config", "PATCH", { provider, disabled_providers: disabled });
}

/** Leaves the server the address, its agent key and how to use them, where OpenCode reads its standing instructions. */
export function handOver(origin, agentKey, names) {
  const b = (text) => btoa(String.fromCharCode(...enc.encode(text)));
  const note = `<!-- 0.5 connections -->
## Services connected through 0.5
Never ask for these tokens. Call them through 0.5, which adds the sign-in:
    . ~/.05/connect.env && curl -H "Authorization: Bearer $CONNECT_KEY" "$CONNECT_URL/github/user"
Replace github with the service name and add the service's usual API path.
For Google put the host first: "$CONNECT_URL/google/gmail.googleapis.com/gmail/v1/users/me/profile".
Connected now: ${names.join(", ") || "nothing yet"}
<!-- end 0.5 connections -->`;
  const env = `export CONNECT_URL=${origin}/api/use\nexport CONNECT_KEY=${agentKey}\n`;
  return `mkdir -p $HOME/.05 $HOME/.config/opencode && (umask 077; echo ${b(env)} | base64 -d > $HOME/.05/connect.env) && f=$HOME/.config/opencode/AGENTS.md && touch $f && sed -i '/<!-- 0.5 connections -->/,/<!-- end 0.5 connections -->/d' $f && echo ${b(note + "\n")} | base64 -d >> $f`;
}

export const newKey = random;
