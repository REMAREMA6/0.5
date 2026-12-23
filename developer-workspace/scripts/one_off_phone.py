import pathlib
def sub(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old)
    p.write_text(s.replace(old, new))
W = "gateway/worker.js"
sub(W, '''/** Holds the one password.''', '''const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
const P256 = { name: "ECDSA", namedCurve: "P-256" };

// What lets a phone install the app and hear from it while it is closed.
const ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#181a1b"/><text x="256" y="320" font-family="serif" font-size="200" text-anchor="middle" fill="#4fb3a1">0.5</text></svg>';
const MANIFEST = JSON.stringify({ name: "0.5", short_name: "0.5", start_url: "/", display: "standalone", background_color: "#181a1b", theme_color: "#181a1b", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }] });
const SERVICE_WORKER = `
self.addEventListener("push", (event) => event.waitUntil((async () => {
  const news = await fetch("/api/push/last").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const open = await clients.matchAll({ type: "window" });
  if (!news.test && open.some((c) => c.visibilityState === "visible")) return;
  await self.registration.showNotification(news.title || "0.5", { body: news.body || "Something new is waiting.", tag: news.chat || "0.5", data: news.chat || "" });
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
  url: (links.url ?? env.OPENCODE_URL ?? "").replace(/\\/$/, ""),
  headers: links.token ? { authorization: "Bearer " + links.token } : env.OPENCODE_PASSWORD ? { authorization: "Basic " + btoa("opencode:" + env.OPENCODE_PASSWORD) } : {},
});

/** Holds the one password.''')
sub(W, "  constructor(state) { this.state = state; }", '''  constructor(state, env) { this.state = state; this.env = env ?? {}; }''')
sub(W, '''    const store = this.state.storage;
    let rec''', '''    const store = this.state.storage;
    if (op.startsWith("push-")) return this.push(op, set);
    let rec''')
sub(W, '''const auth = (env, body)''', '''// Notifications. The signing key is made here and never leaves.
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
    return answers;
  },
  async push(op, set) {
    const store = this.state.storage;
    if (op === "push-key") return json({ key: (await this.vapid()).public });
    if (op === "push-news") return json((await store.get("news")) ?? {});
    if (op === "push-add") {
      const phones = ((await store.get("phones")) ?? []).filter((p) => p !== set);
      await store.put("phones", [...phones, set].slice(-5));
      const [status] = (await this.ring({ title: "0.5", body: "Notifications are on.", test: true })).slice(-1);
      return status >= 200 && status < 300 ? json({ ok: true }) : json({ error: `The phone's push service refused (${status})` }, 502);
    }
    if (op === "push-watch") {
      if (!((await store.get("phones")) ?? []).length) return json({ ok: true });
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
    const { url, headers } = target(this.env, (await store.get("links")) ?? {});
    const read = async (path) => { const r = await fetch(url + path, { headers, redirect: "manual" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    let busy, waiting;
    try { [busy, waiting] = await Promise.all([read("/session/status"), read("/permission")]); } catch {}
    const done = [], news = [];
    for (const [id, task] of Object.entries(watch)) {
      const title = async () => (await read("/session/" + encodeURIComponent(id)).catch(() => ({}))).title || "Your task";
      if (!busy) {
        if (++task.missed >= 20) { done.push(id); news.push({ title: "Lost contact with the server", body: "Open 0.5 to check on your task.", chat: id }); }
        continue;
      }
      task.missed = 0;
      const ask = waiting.find((p) => p.sessionID === id);
      if (ask) {
        if (task.asked !== ask.id) { task.asked = ask.id; news.push({ title: "Needs your approval", body: await title(), chat: id }); }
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

const auth = (env, body)''')
sub(W, '''    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);''', '''    if (FILES[path]) return new Response(FILES[path][0], { headers: { "content-type": FILES[path][1], "cache-control": "no-cache" } });
    if (!path.startsWith("/api/")) return env.ASSETS.fetch(request);''')
sub(W, '''    if (path === "/api/start" && request.method === "POST") return start(env, links);''', '''    if (path === "/api/start" && request.method === "POST") return start(env, links);
    if (path === "/api/push/key") return auth(env, { op: "push-key" });
    if (path === "/api/push/last") return auth(env, { op: "push-news" });
    if (path === "/api/push/subscribe" && request.method === "POST") {
      const { endpoint = "" } = await input();
      const ok = String(endpoint).startsWith("https://") || (url.protocol === "http:" && String(endpoint).startsWith("http://127.0.0.1"));
      return ok ? auth(env, { op: "push-add", set: String(endpoint) }) : json({ error: "bad address" }, 400);
    }''')
sub(W, '''      const headers = links.token ? { authorization: "Bearer " + links.token } : env.OPENCODE_PASSWORD ? { authorization: "Basic " + btoa("opencode:" + env.OPENCODE_PASSWORD) } : {};
      return forward(request, (links.url ?? env.OPENCODE_URL).replace(/\\/$/, "") + path.slice(7) + url.search, headers);''', '''      const to = target(env, links);
      const answer = await forward(request, to.url + path.slice(7) + url.search, to.headers);
      const sent = request.method === "POST" && /^\\/api\\/oc\\/session\\/([^/]+)\\/prompt_async$/.exec(path);
      if (sent && answer.ok) await auth(env, { op: "push-watch", set: sent[1] });
      return answer;''')

M = "gateway/memory.mjs"
sub(M, "export function memoryAuth() {", "export function memoryAuth(env = {}) {")
sub(M, '''put: async (k, v) => void data.set(k, structuredClone(v)) },''', '''put: async (k, v) => void data.set(k, structuredClone(v)), setAlarm: async (at) => { clearTimeout(timer); timer = setTimeout(() => auth.alarm(), Math.max(0, at - Date.now())); } },''')
sub(M, "const auth = new Auth(state);", "const auth = new Auth(state, env);")
sub(M, "  let turn = Promise.resolve();", "  let turn = Promise.resolve();\n  let timer;")

pathlib.Path("app/src/notify.ts").write_text('''import { request } from "./engine";

/** Asks the phone for permission and tells the gateway where to ring. */
export async function turnOnNotifications() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) throw new Error("This browser cannot show notifications. On iPhone, first add 0.5 to the home screen.");
  if (await Notification.requestPermission() !== "granted") throw new Error("Notifications are blocked. Allow them for this site in the browser settings.");
  await navigator.serviceWorker.register("/sw.js");
  const worker = await navigator.serviceWorker.ready;
  const { key } = await request<{ key: string }>("GET", "/push/key");
  const bytes = Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const phone = await worker.pushManager.getSubscription() ?? await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
  await request("POST", "/push/subscribe", { endpoint: phone.endpoint });
}
''')
L = "app/src/Live.tsx"
sub(L, 'import { partsFor } from "./attach";', 'import { partsFor } from "./attach";\nimport { turnOnNotifications } from "./notify";')
sub(L, '''  const [id, setId] = useState("");
  const [drawer''', '''  // A tapped notification opens its chat.
  const [id, setId] = useState(() => new URLSearchParams(location.search).get("chat") ?? "");
  const [drawer''')
sub(L, '''      <button className={item} onClick={() => { setDrawer(false); setLinking(true); }}>Connection</button>''', '''      <button className={item} onClick={() => { setDrawer(false); turnOnNotifications().then(() => setNote("Notifications are on"), (e) => setNote(e.message)); }}>Turn on notifications</button>
      <button className={item} onClick={() => { setDrawer(false); setLinking(true); }}>Connection</button>''')

T = "developer-workspace/scripts/live/test.py"
sub(T, "import pathlib\n", "import pathlib, threading\nfrom http.server import BaseHTTPRequestHandler, HTTPServer\n")
sub(T, '    new_chat(); send("remove the file");', '''    assert pg.request.get("http://127.0.0.1:4500/manifest.webmanifest").json()["display"] == "standalone" and "showNotification" in pg.request.get("http://127.0.0.1:4500/sw.js").text(); ok("installable")
    rings = []
    class Phone(BaseHTTPRequestHandler):
        def do_POST(self): rings.append(self.headers["authorization"]); self.send_response(201); self.end_headers()
        def log_message(self, *a): pass
    phone = HTTPServer(("127.0.0.1", 4700), Phone); threading.Thread(target=phone.serve_forever, daemon=True).start()
    def news(title):
        for _ in range(120):
            got = pg.request.get("http://127.0.0.1:4500/api/push/last").json()
            if got.get("title") == title: return got
            pg.wait_for_timeout(500)
        raise AssertionError(f"no notification: {title}, last {got}, rings {len(rings)}")
    assert pg.request.post("http://127.0.0.1:4500/api/push/subscribe", data={"endpoint": "http://127.0.0.1:4700/phone"}).ok and rings[0].startswith("vapid t="); ok("notifications-on")
    new_chat(); send("say hello again"); assert news("Task finished")["chat"].startswith("ses_"); ok("notified-finished")
    new_chat(); send("remove one more"); news("Needs your approval"); pg.get_by_role("button", name="Allow once").click(); news("Task finished"); ok("notified-approval")
    new_chat(); send("remove the file");''')
