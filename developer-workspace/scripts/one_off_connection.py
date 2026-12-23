import pathlib
def edit(path, pairs):
    p=pathlib.Path(path); t=p.read_text()
    for a,b in pairs:
        assert a in t, a; t=t.replace(a,b,1)
    p.write_text(t)
edit("gateway/worker.js",[
('    if (op === "setup")', '''    // The addresses and keys the owner typed into the app. Never sent back to the browser.
    if (op === "links") {
      const links = { ...(await store.get("links")), ...set };
      if (set) await store.put("links", links);
      return json(links);
    }
    if (op === "setup")'''),
('next = "", reset = "" } = await request.json();','next = "", reset = "", set } = await request.json();'),
('async function forward(', '''/** Splits a private link into the address and its token. */
function readLink(text) {
  let u;
  try { u = new URL(text.trim()); } catch { return null; }
  if (u.protocol !== "https:") return null;
  return { url: u.origin + u.pathname.replace(/\\/$/, ""), token: u.searchParams.get("_token") ?? "" };
}

async function forward('''),
('    if (path.startsWith("/api/oc/")) {\n      const headers = env.OPENCODE_PASSWORD ? { authorization: "Basic " + btoa("opencode:" + env.OPENCODE_PASSWORD) } : {};\n      return forward(request, env.OPENCODE_URL.replace(/\\/$/, "") + path.slice(7) + url.search, headers);\n    }\n',
'''    const links = await (await auth(env, { op: "links" })).json();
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
      return forward(request, (links.url ?? env.OPENCODE_URL).replace(/\\/$/, "") + path.slice(7) + url.search, headers);
    }
'''),
('const headers = { authorization: "Bearer " + env.INSTABOX_KEY };','const key = links.instabox || env.INSTABOX_KEY;\n      if (!key) return json({ error: "Add your InstaBox key: menu, then Connection" }, 400);\n      const headers = { authorization: "Bearer " + key };'),
])
edit("app/src/Live.tsx",[
('function Chat(','''function Connection({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [now, setNow] = useState<{ opencode: string; token: boolean; instabox: boolean }>();
  const [link, setLink] = useState("");
  const [instabox, setInstabox] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { request<NonNullable<typeof now>>("GET", "/connection").then(setNow, (x) => setError(reason(x))); }, []);
  return (
    <Sheet title="Connection" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); request("POST", "/connection", { link, instabox }).then(() => { toast("Saved"); onSaved(); }, (x) => setError(reason(x))); }}>
        <p className="break-words text-sm text-dim">OpenCode: {now?.opencode || "not set"}{now?.token ? " (token saved)" : ""}</p>
        <input aria-label="OpenCode link" type="password" autoComplete="off" placeholder="Private OpenCode link (with ?_token=)" value={link} onChange={(e) => setLink(e.target.value)} className={inputClass} />
        <p className="text-sm text-dim">InstaBox key: {now?.instabox ? "saved" : "not set"}</p>
        <input aria-label="InstaBox key" type="password" autoComplete="off" placeholder="InstaBox key" value={instabox} onChange={(e) => setInstabox(e.target.value)} className={inputClass} />
        <Button tone="go">Save</Button>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      </form>
    </Sheet>
  );
}

function Chat('''),
('const [changing, setChanging] = useState(false);','const [changing, setChanging] = useState(false);\n  const [linking, setLinking] = useState(false);'),
('      <button className={item} onClick={() => { setDrawer(false); setChanging(true); }}>Change password</button>','      <button className={item} onClick={() => { setDrawer(false); setLinking(true); }}>Connection</button>\n      <button className={item} onClick={() => { setDrawer(false); setChanging(true); }}>Change password</button>'),
('      {changing && <ChangePassword','      {linking && <Connection onClose={() => setLinking(false)} onSaved={() => location.reload()} />}\n      {changing && <ChangePassword'),
('{error && <p role="alert" className="break-words text-sm text-bad">{error}</p>}\n          <div ref={end}','{error && <p role="alert" className="break-words text-sm text-bad">{error.includes("URL is private") ? "Your OpenCode link is private. Open the menu, then Connection, and paste the link." : error}</p>}\n          <div ref={end}'),
])
t=pathlib.Path("gateway/test.mjs"); t.write_text(t.read_text()+'''test("the owner can give the private link and key inside the app", async () => {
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
''')
