import pathlib
def cut(path, start, end, new):
    p=pathlib.Path(path); t=p.read_text(); a=t.index(start); b=t.index(end,a)
    p.write_text(t[:a]+new+t[b:])
def edit(path, old, new):
    p=pathlib.Path(path); t=p.read_text(); assert old in t, old; p.write_text(t.replace(old,new,1))
W="gateway/worker.js"; L="app/src/Live.tsx"
cut(W,"/** Splits a private link","async function forward(",'''/** Wakes the machine, starts OpenCode if it is not running, and fetches a private link to it. */
async function start(env, links) {
  const key = links.instabox || env.INSTABOX_KEY;
  if (!key) return json({ error: "Add your InstaBox key: menu, then Connection" }, 400);
  const api = async (method, path, body) => {
    const headers = { authorization: "Bearer " + key };
    if (method !== "GET") headers["idempotency-key"] = crypto.randomUUID();
    if (body) headers["content-type"] = "application/json";
    const r = await fetch((env.IB_BASE || "https://api.instabox.sh") + path, { method, headers, body: body && JSON.stringify(body) });
    const text = await r.text();
    if (!r.ok) throw new Error(`InstaBox ${r.status}: ${text.slice(0, 200)}`);
    return text ? JSON.parse(text) : {};
  };
  try {
    const { machines } = await api("GET", "/v1/machines");
    const machine = machines.find((m) => m.id === env.MACHINE_ID) ?? machines[0];
    if (!machine) return json({ error: "No InstaBox machine found" }, 404);
    const at = "/v1/machines/" + machine.id;
    if (machine.state !== "running") {
      if (machine.desiredState !== "running") await api("POST", at + "/resume");
      return json({ step: "waking" });
    }
    const ran = await api("POST", at + "/exec", { cmd: "up() { curl -s -o /dev/null http://127.0.0.1:4096; }; up || { cd $HOME && nohup opencode serve --hostname 0.0.0.0 --port 4096 >/tmp/opencode-05.log 2>&1 </dev/null & for i in $(seq 30); do sleep 1; up && break; done; }; up", timeoutSeconds: 60 });
    if (ran.exitCode !== 0) return json({ step: "starting" });
    const works = links.token && (await fetch(links.url + "/session/status", { headers: { authorization: "Bearer " + links.token }, redirect: "manual" })).ok;
    if (!works) {
      const { ports } = await api("GET", at + "/ports");
      if (ports.some((p) => p.port === 4096)) await api("DELETE", at + "/ports/4096");
      const port = await api("POST", at + "/ports", { port: 4096, access: "private" });
      await auth(env, { op: "links", set: { url: port.url, token: port.token } });
    }
    return json({ step: "ready" });
  } catch (e) {
    return json({ error: e.message }, 502);
  }
}

''')
cut(W,'      const { link = "", instabox','      Object.assign(links,','''      const { instabox = "" } = await input();
      const set = {};
      if (String(instabox).trim()) set.instabox = String(instabox).trim();
''')
edit(W,'    if (path.startsWith("/api/oc/")) {','    if (path === "/api/start" && request.method === "POST") return start(env, links);\n\n    if (path.startsWith("/api/oc/")) {')
edit(W,'"https://api.instabox.sh" + path.slice(7)','(env.IB_BASE || "https://api.instabox.sh") + path.slice(7)')
edit(L,'  const [link, setLink] = useState("");\n','')
edit(L,'{ link, instabox }','{ instabox }')
cut(L,'        <p className="break-words text-sm text-dim">OpenCode:','        <p className="text-sm text-dim">InstaBox key:','        <p className="break-words text-sm text-dim">0.5 wakes your machine, starts OpenCode and connects by itself. It only needs the key.</p>\n')
edit(L,'placeholder="InstaBox key"','placeholder="InstaBox proxy key"')
edit(L,'error.includes("URL is private") ? "Your OpenCode link is private. Open the menu, then Connection, and paste the link." : error','error.includes("URL is private") ? "Not connected yet." : error')
edit(L,'  useEffect(check, [check]);\n','''  useEffect(check, [check]);
  const [link, setLink] = useState("");
  const [round, setRound] = useState(0);
  // Wake, start and connect by itself. Asks again while the machine is still coming up.
  useEffect(() => {
    if (!open) return;
    let stop = false, timer = 0, tries = 0;
    const step = () => request<{ step: string }>("POST", "/start").then((r) => {
      if (stop) return;
      if (r.step === "ready") { setLink(""); setRound((n) => n + 1); reloadList(); return; }
      setLink(r.step === "waking" ? "Waking your machine…" : "Starting OpenCode…");
      if (++tries < 40) timer = window.setTimeout(step, 5000);
    }, (e) => { if (!stop) setLink(reason(e)); });
    step();
    return () => { stop = true; clearTimeout(timer); };
  }, [open, reloadList]);
''')
edit(L,'{machine !== "on" && view === "chat" && <div','{link && view === "chat" && <p role="status" className="mx-4 break-words rounded-xl border border-warn p-3 text-sm">{link}</p>}\n        {!link && machine !== "on" && view === "chat" && <div')
edit(L,'<Chat key="chat"','<Chat key={round}')
p=pathlib.Path("gateway/test.mjs"); t=p.read_text(); t=t[:t.index('test("the owner can give')]
p.write_text(t+'''test("with only the key, the gateway wakes, starts and connects by itself", async () => {
  const e = { ...env, AUTH: memoryAuth(), INSTABOX_KEY: undefined, IB_BASE: "https://proxy.test/ib", MACHINE_ID: "m1" };
  const c = cookieOf(await post("/api/setup", { password: first }, "", e));
  assert.equal((await post("/api/start", {}, c, e)).status, 400);
  assert.equal((await (await post("/api/connection", { instabox: "test-ib" }, c, e)).json()).instabox, true);
  const calls = [];
  let state = "suspended";
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    calls.push(`${init.method ?? "GET"} ${url}`);
    if (url.endsWith("/v1/machines")) return Response.json({ machines: [{ id: "m1", state, desiredState: state }] });
    if (url.endsWith("/exec")) return Response.json({ exitCode: 0 });
    if (url.endsWith("/ports") && init.method === "POST") return Response.json({ url: "https://box.test", token: "abc" });
    if (url.endsWith("/ports")) return Response.json({ ports: [{ port: 4096 }] });
    return new Response("{}");
  };
  assert.equal((await (await post("/api/start", {}, c, e)).json()).step, "waking");
  assert.ok(calls.includes("POST https://proxy.test/ib/v1/machines/m1/resume"));
  state = "running";
  assert.equal((await (await post("/api/start", {}, c, e)).json()).step, "ready");
  assert.ok(calls.includes("DELETE https://proxy.test/ib/v1/machines/m1/ports/4096"));
  globalThis.fetch = real;
  await call("/api/oc/session", { headers: { cookie: c } }, e);
  assert.equal(sent.url, "https://box.test/session");
  assert.equal(sent.headers.get("authorization"), "Bearer abc");
});
''')
