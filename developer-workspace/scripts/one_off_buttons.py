import pathlib
def sub(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old)
    p.write_text(s.replace(old, new))
F = "app/src/SchemaForm.tsx"
sub(F, '''  const set = (k: string, v: unknown) => onChange({ ...obj, [k]: v });''', '''  // A needed field with only one possible value is filled in, so nobody has to pick it.
  const fixed = Object.fromEntries(Object.entries(s.properties ?? {}).filter(([k, c]) => s.required?.includes(k) && c.enum?.length === 1).map(([k, c]) => [k, c.enum![0]]));
  const set = (k: string, v: unknown) => onChange({ ...fixed, ...obj, [k]: v });''')
sub(F, "value={obj[k]} onChange={(v) => set(k, v)} name={k} />;", "value={obj[k] ?? fixed[k]} onChange={(v) => set(k, v)} name={k} />;")
sub(F, '["prompt", "template", "text", "content", "cmd", "command"]', '["prompt", "template", "text", "content", "cmd", "command", "patch", "detail"]')
sub(F, ': <input aria-label={name} className={inputClass} value={text} onChange={(e) => onChange(e.target.value)} />;', ': <input aria-label={name} type={name === "key" ? "password" : "text"} autoComplete="off" className={inputClass} value={text} onChange={(e) => onChange(e.target.value)} />;')
sub(F, 's.type === "array" && s.items?.type === "string"', 's.type === "array" && (!s.items || s.items.type === "string" || s.items.anyOf?.some((a) => a.type === "string")) && ((value as unknown[]) ?? []).every((v) => typeof v === "string")')
sub(F, '''  return <textarea aria-label={name} rows={3} placeholder="JSON" className={inputClass} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} />;''', '''  return <JsonBox name={name} value={value} onChange={onChange} />;''')
sub(F, "/** A form for any setting", '''/** Anything without its own fields is typed as JSON and sent as what it says, not as a piece of text. */
function JsonBox({ name, value, onChange }: { name: string; value: unknown; onChange: (v: unknown) => void }) {
  const [typed, setTyped] = useState(() => (value === undefined ? "" : typeof value === "string" ? value : JSON.stringify(value, null, 2)));
  const take = (t: string) => { setTyped(t); try { onChange(JSON.parse(t)); } catch { onChange(t || undefined); } };
  return <textarea aria-label={name} rows={3} placeholder="JSON" className={inputClass} value={typed} onChange={(e) => take(e.target.value)} />;
}

/** A form for any setting''')
E = "app/src/engine.ts"
sub(E, '''  const used = new Set<string>();''', '''  const used = new Set<string>();
  if (template.startsWith("/v1/orgs/{id}") && !params.id) {
    const { orgs } = await request<{ orgs: { id: string }[] }>("GET", "/ib/v1/orgs");
    params = { ...params, id: orgs[0]?.id ?? "" };
  }''')
L = "app/src/live-data.ts"
sub(L, "row(w.directory ?? w)) }", "row(w.directory ?? w, { directory: w.directory ?? w })) }")
O = "app/src/ops.tsx"
sub(O, '''function FileSheet(''', '''/** Saves a file from the server onto this device. */
function DownloadSheet({ title, onClose }: { title: string; onClose: () => void }) {
  const [path, setPath] = useState("");
  const [answer, setAnswer] = useState("");
  const get = async () => {
    if (!server.live) return toast("Sample, nothing read");
    setAnswer("");
    try {
      const r = await fetch(`/api/ib/v1/machines/${server.machine}/files/content?path=${encodeURIComponent(path)}`);
      if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await r.blob());
      a.download = path.split("/").pop() || "file";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setAnswer(`Downloaded ${a.download}`);
    } catch (e) { setAnswer((e as Error).message); }
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="mb-2 block text-sm">path<input className={inputClass} placeholder="/data/home/file.txt" value={path} onChange={(e) => { setPath(e.target.value); setAnswer(""); }} /></label>
      <Button tone="go" disabled={!path} onClick={get}>Download</Button>
      {answer && <p role="status" className="mt-3 break-all text-sm">{answer}</p>}
    </Sheet>
  );
}

/** Values a question starts with when the server insists on one. */
const starts: Record<string, Record<string, string>> = { "GET /vcs/diff": { mode: "git" }, "GET /file": { path: "." } };

/** The server's refusals, in words that say what to do. */
function plainly(message: string) {
  if (message.includes("use a sign-in session")) return "InstaBox only allows this when you are signed in on its own site.";
  const missing = message.match(/Missing key[^\\[]*\\[\\\\?"(\\w+)/);
  return missing ? `Fill in ${missing[1]}` : message;
}

function FileSheet(''')
sub(O, '''  const [params, setParams] = useState<Record<string, string>>(initial);
  const [body, setBody] = useState<unknown>(current);''', '''  // A row's details go into the request body where the server expects them there.
  const inBody = Object.entries(initial).filter(([k]) => k in (info?.b?.properties ?? {}));
  const [params, setParams] = useState<Record<string, string>>(() => ({ ...starts[op], ...Object.fromEntries(Object.entries(initial).filter(([k]) => !(k in (info?.b?.properties ?? {})))) }));
  const [body, setBody] = useState<unknown>(current ?? (inBody.length ? Object.fromEntries(inBody) : undefined));
  // The machine and the team are known already; anything else named in the address gets a box.
  const own = /^\\S+ \\/v1\\/(machines|orgs)\\/\\{id\\}/.test(op);
  const fields = [...new Set([...[...op.matchAll(/\\{(\\w+)\\}/g)].map((x) => x[1]), ...(info?.q ?? [])])].filter((q) => !(own && q === "id"));''')
sub(O, 'run(op, params, current === undefined ? body : (changed(current, body) ?? {}))', 'run(op, params, current === undefined ? (info?.b ? (body ?? {}) : body) : (changed(current, body) ?? {}))')
sub(O, '(e) => setAnswer(e.message));\n  if (op', '(e) => setAnswer(plainly(e.message)));\n  if (op')
sub(O, '''  if (op === "PUT /v1/machines/{id}/files") return''', '''  if (op === "GET /v1/machines/{id}/files/content") return <DownloadSheet title={title} onClose={onClose} />;
  if (op === "PUT /v1/machines/{id}/files") return''')
sub(O, '{info?.q.map((q) => (', '{fields.map((q) => (')
C = "app/src/OpenCode.tsx"
sub(C, 'named: true, item: "" })}>Add</Button>', 'named: keyed, item: "" })}>Add</Button>')
sub("app/src/Panels.tsx", "<div key={r.label} ", "<div key={Object.values(r.params)[0] ?? r.label} ")
T = "developer-workspace/scripts/live/test.py"
sub(T, '    pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name="Lock the app").click()', '''    pg.get_by_role("tab", name="MCP servers").click(); pg.get_by_role("button", name="Add a server").click(); box = pg.get_by_role("dialog")
    box.get_by_label("name", exact=True).fill("test-mcp"); box.get_by_text("config").first.click(); box.get_by_label("command", exact=True).fill("true"); box.get_by_role("button", name="Run").click()
    expect(box.get_by_role("status")).to_contain_text("test-mcp", timeout=60000); ok("mcp-server-added"); box.get_by_label("Close").click()
    pg.get_by_label("Menu").click(); pg.locator("nav:visible").get_by_role("button", name="Lock the app").click()''')
