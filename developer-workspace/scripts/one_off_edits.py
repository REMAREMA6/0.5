import subprocess


def sub(p, a, b):
    s = open(p, encoding="utf-8").read()
    assert s.count(a) == 1, (p, a, s.count(a))
    open(p, "w", encoding="utf-8").write(s.replace(a, b))


W = "gateway/worker.js"
s = open(W, encoding="utf-8").read()
i = s.index('    const { url, headers } = target(this.env, (await store.get("links")) ?? {});')
j = s.index("      const title", i)
s = s[:i] + r'''    const links = (await store.get("links")) ?? {};
    // Perch chats are named pc_..., so each task is asked about where it runs.
    const at = (id) => (id.startsWith("pc_") ? perch(links) : target(this.env, links));
    const get = async ({ url, headers }, path) => { const r = await fetch(url + path, { headers, redirect: "manual" }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
    const states = new Map();
    const state = (to) => { if (!states.has(to.url)) states.set(to.url, Promise.all([get(to, "/session/status"), get(to, "/permission")]).catch((error) => this.note("could not ask the server: " + error.message).then(() => []))); return states.get(to.url); };
    const done = [], news = [];
    for (const [id, task] of Object.entries(watch)) {
      const read = (path) => get(at(id), path);
      const [busy, waiting] = await state(at(id));
''' + s[j:]
i = s.index('    const ran = await api("POST", at + "/exec"')
j = s.index('    return json({ step: "ready" });')
s = s[:i] + r'''    const { port: number, cmd, saved } = ENGINES[engine];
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
''' + s[j:]
open(W, "w", encoding="utf-8").write(s)
sub(W, "async function start(env, links) {", "async function start(env, links, engine) {")
sub(W, "/** Wakes the machine, starts OpenCode", r'''const up = (port, path, begin) => `up() { curl -s -o /dev/null http://127.0.0.1:${port}${path}; }; up || { ${begin} </dev/null & for i in $(seq 30); do sleep 1; up && break; done; }; up`;
const ENGINES = {
  opencode: { port: 4096, saved: (l) => ({ url: l.url, token: l.token }), cmd: up(4096, "", "cd $HOME && nohup opencode serve --hostname 0.0.0.0 --port 4096 >/tmp/opencode-05.log 2>&1") },
  perch: { port: 4097, saved: (l) => ({ url: l.pcUrl, token: l.pcToken }), cmd: "[ -f $HOME/.05/perch-bridge.mjs ] || exit 3; " + up(4097, "/health", "cd $HOME && nohup node $HOME/.05/perch-bridge.mjs >/tmp/perch-05.log 2>&1") },
};
const perch = (links) => ({ url: links.pcUrl ?? "http://127.0.0.1:1", headers: { authorization: "Bearer " + (links.pcToken ?? "") } });

/** Wakes the machine, starts OpenCode''')
sub(W, 'if (path === "/api/start" && request.method === "POST") return start(env, links);', r'''if (path === "/api/start" && request.method === "POST") return start(env, links, "opencode");
    if (path === "/api/pc-start" && request.method === "POST") return start(env, links, "perch");
    if (path.startsWith("/api/pc/")) {
      const to = perch(links);
      const answer = await forward(request, to.url + path.slice(7) + url.search, to.headers);
      const sent = request.method === "POST" && /^\/api\/pc\/session\/([^/]+)\/prompt_async$/.exec(path);
      if (sent && answer.ok) await auth(env, { op: "push-watch", set: sent[1] });
      return answer;
    }''')

E = "app/src/engine.ts"
sub(E, 'export const server = { live: false, machine: "" };', r'''export const server = { live: false, machine: "" };

/** Which agent the chat talks to. Both answer in the same shapes. */
export type Engine = "opencode" | "perch";
const kept = () => { try { return localStorage.getItem("engine") === "perch" ? "perch" : "opencode"; } catch { return "opencode"; } };
export const engine = { name: kept() as Engine, get base() { return this.name === "perch" ? "/pc" : "/oc"; } };''')
sub(E, 'request<T>(method, "/oc" + path, body)', "request<T>(method, engine.base + path, body)")

L = "app/src/Live.tsx"
sub(L, 'import { oc, request, server } from "./engine";', 'import { engine, oc, request, server, type Engine } from "./engine";\nimport { Perch } from "./Perch";')
sub(L, 'const [agent, setAgent] = useState(saved("agent") || "build");\n  const [model, setModel] = useState(saved("model"));', 'const key = engine.name === "perch" ? "perch-" : "";\n  const [agent, setAgent] = useState(saved(key + "agent") || (key ? "auto_review" : "build"));\n  const [model, setModel] = useState(saved(key + "model"));')
sub(L, 'save("agent", e.target.value)', 'save(key + "agent", e.target.value)')
sub(L, 'save("model", e.target.value)', 'save(key + "model", e.target.value)')
sub(L, 'new EventSource("/api/oc/event")', "new EventSource(`/api${engine.base}/event`)")
sub(L, 'useState<"chat" | "instabox" | "opencode">("chat")', 'useState<"chat" | "instabox" | "opencode" | "perch">("chat")')
sub(L, 'const [id, setId] = useState(() => new URLSearchParams(location.search).get("chat") ?? "");', 'const [id, setId] = useState(() => new URLSearchParams(location.search).get("chat") ?? "");\n  const [using, setUsing] = useState<Engine>(() => { const chat = new URLSearchParams(location.search).get("chat"); if (chat) engine.name = chat.startsWith("pc_") ? "perch" : "opencode"; return engine.name; });')
sub(L, 'request<{ step: string }>("POST", "/start")', 'request<{ step: string }>("POST", using === "perch" ? "/pc-start" : "/start")')
sub(L, 'setLink(r.step === "waking" ? "Waking your machine…" : "Starting OpenCode…");', 'setLink(r.step === "waking" ? "Waking your machine…" : using === "perch" ? "Starting Perch…" : "Starting OpenCode…");')
sub(L, "  }, [open, reloadList]);\n  useEffect(() => { if (open) reloadList(); }, [open, reloadList]);", "  }, [open, reloadList, using]);\n  useEffect(() => { if (open) reloadList(); }, [open, reloadList, using]);")
sub(L, '  const item = "flex', '  const use = (name: Engine) => { engine.name = name; save("engine", name); setUsing(name); setSessions([]); setLink(""); go("chat", ""); };\n  const item = "flex')
sub(L, '<button className={item + " bg-card"} onClick={() => go("chat", "")}>New chat</button>', '<div role="group" aria-label="Agent in use" className="grid grid-cols-2 gap-1">\n        {([["opencode", "OpenCode"], ["perch", "Perch"]] as const).map(([name, label]) => <button key={name} aria-pressed={using === name} onClick={() => use(name)} className={`min-h-11 rounded-lg border text-sm ${using === name ? "border-accent bg-card" : "border-line text-dim"}`}>{label}</button>)}\n      </div>\n      <button className={item + " bg-card"} onClick={() => go("chat", "")}>New chat</button>')
sub(L, '<button className={item} onClick={() => go("opencode")}>OpenCode</button>', '<button className={item} onClick={() => go(using)}>{using === "perch" ? "Perch" : "OpenCode"} settings</button>')
sub(L, 'view === "instabox" ? "InstaBox" : "OpenCode"}', 'view === "instabox" ? "InstaBox" : view === "perch" ? "Perch" : "OpenCode"}')
sub(L, "<Chat key={round}", "<Chat key={using + round}")
sub(L, '{view === "opencode" && <OpenCode />}', '{view === "opencode" && <OpenCode />}\n        {view === "perch" && <Perch onOpen={(chat) => go("chat", chat)} onChanged={reloadList} />}')
subprocess.run(["git", "add", "gateway"], check=True)
