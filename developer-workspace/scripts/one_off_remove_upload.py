import pathlib
def sub(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old)
    p.write_text(s.replace(old, new))
E = "app/src/engine.ts"
sub(E, "export async function file(path: string, text?: string): Promise<string> {", "export async function file(path: string, text?: string | Blob): Promise<string> {")
sub(E, "/** Runs one operation", '''export async function exists(path: string): Promise<boolean> {
  const r = await fetch(`/api/ib/v1/machines/${server.machine}/files?path=${encodeURIComponent(path)}`);
  if (r.status !== 404 && !r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.ok;
}

/** OpenCode can add to its saved settings but not take away, so the file is changed directly. */
export async function removeSaved(key: string, item: string) {
  const { config: folder } = await request<{ config: string }>("GET", "/oc/path");
  for (const name of ["opencode.jsonc", "opencode.json", "config.json"]) {
    const text = await file(`${folder}/${name}`);
    if (!text) continue;
    let saved: any;
    try { saved = JSON.parse(text); } catch { throw new Error(`${name} has comments. Edit it under InstaBox, Files.`); }
    const part = saved[key];
    if (Array.isArray(part) ? !part.includes(item) : !part || !(item in part)) throw new Error(`${item} is not in ${name}, so it is set somewhere else`);
    if (Array.isArray(part)) saved[key] = part.filter((x) => x !== item); else delete part[item];
    // Written without $schema, then saved through OpenCode, which puts it back and reads the whole file again.
    const { $schema = "https://opencode.ai/config.json", ...rest } = saved;
    await file(`${folder}/${name}`, JSON.stringify(rest, null, 2));
    await request("PATCH", "/oc/global/config", { $schema });
    changes.dispatchEvent(new Event("change"));
    return;
  }
  throw new Error("No settings file found");
}

/** Runs one operation''')
O = "app/src/ops.tsx"
sub(O, 'import { file, run, server } from "./engine";', 'import { changes, exists, file, run, server } from "./engine";')
sub(O, "export function OpSheet(", '''function UploadSheet({ title, onClose }: { title: string; onClose: () => void }) {
  const [folder, setFolder] = useState("/data/home");
  const [picked, setPicked] = useState<File>();
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const target = picked ? `${folder.replace(/\\/+$/, "")}/${picked.name}` : "";
  const reset = () => { setReplace(false); setAnswer(""); };
  const send = async () => {
    if (!server.live) return toast("Sample, nothing sent");
    setBusy(true); setAnswer("");
    try {
      if (!replace && await exists(target)) return setReplace(true);
      await file(target, picked);
      setReplace(false); setAnswer(`Uploaded to ${target}`);
      changes.dispatchEvent(new Event("change"));
    } catch (e) { setAnswer((e as Error).message); } finally { setBusy(false); }
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="mb-2 block text-sm">folder on the server<input className={inputClass} value={folder} onChange={(e) => { setFolder(e.target.value); reset(); }} /></label>
      <label className="mb-3 block text-sm">file<input type="file" className={inputClass + " py-2"} onChange={(e) => { setPicked(e.target.files?.[0]); reset(); }} /></label>
      {replace && <p role="alert" className="mb-2 break-all text-sm text-bad">{target} is already there. Replacing it cannot be undone.</p>}
      <Button tone={replace ? "bad" : "go"} disabled={!picked || !folder || busy} onClick={send}>{busy ? "Sending\\u2026" : replace ? "Replace" : "Upload"}</Button>
      {answer && <p role="status" className="mt-3 break-all text-sm">{answer}</p>}
    </Sheet>
  );
}

export function OpSheet(''')
sub(O, '  return (\n    <Sheet title={title} onClose={onClose}>\n      {info?.s', '  if (op === "POST /v1/machines/{id}/files/upload-url") return <UploadSheet title={title} onClose={onClose} />;\n  return (\n    <Sheet title={title} onClose={onClose}>\n      {info?.s')
C = "app/src/OpenCode.tsx"
sub(C, 'import { run } from "./engine";', 'import { removeSaved, run } from "./engine";')
sub(C, '  const keyed = ["agent", "command", "mcp", "provider"].includes(at);\n', '''  const keyed = ["agent", "command", "mcp", "provider"].includes(at);
  const { config } = useConfig();
  const [removing, setRemoving] = useState("");
  // Only what is written in the settings can be taken out, so built-in entries get no button.
  const saved = (item: string) => (keyed ? !!config?.[at]?.[item] : Array.isArray(config?.[at]) && config[at].includes(item));
  const remove = () => removeSaved(at, removing).then(() => toast("Removed"), (e) => toast(e.message)).finally(() => setRemoving(""));
''')
sub(C, '''<span className="font-mono text-sm">{i}</span><Button onClick={() => setOpen({ title: `Edit ${i}`, named: false, item: i.replace(/^\\//, "") })}>Edit</Button></div>)}''',
'''<span className="min-w-0 flex-1 break-all font-mono text-sm">{i}</span><Button onClick={() => setOpen({ title: `Edit ${i}`, named: false, item: i.replace(/^\\//, "") })}>Edit</Button>{saved(i) && <Button tone="bad" onClick={() => setRemoving(i)}>Remove</Button>}</div>)}
      {removing && (
        <Sheet title={`Remove ${removing}`} onClose={() => setRemoving("")}>
          <p className="mb-2 text-sm text-bad">This takes it out of the saved settings. It cannot be undone.</p>
          <Button tone="bad" onClick={remove}>Confirm</Button>
        </Sheet>
      )}''')
