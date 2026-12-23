import pathlib
def sub(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old)
    p.write_text(s.replace(old, new))
E = "app/src/engine.ts"
sub(E, "/** Runs one operation", '''/** Told after anything changes, so lists on screen read again. */
export const changes = new EventTarget();

/** One file on the machine: reads it, or replaces it when text is given. A file that is not there reads as empty. */
export async function file(path: string, text?: string): Promise<string> {
  const write = text !== undefined;
  const r = await fetch(`/api/ib/v1/machines/${server.machine}/files${write ? "" : "/content"}?path=${encodeURIComponent(path)}`, write ? { method: "PUT", headers: { "content-type": "application/octet-stream" }, body: text } : {});
  const answer = await r.text();
  if (!write && r.status === 404) return "";
  if (!r.ok) throw new Error(`${r.status} ${answer.slice(0, 300)}`);
  return answer;
}

/** Runs one operation''')
sub(E, "body, headers);\n  return", 'body, headers);\n  if (method !== "GET") changes.dispatchEvent(new Event("change"));\n  return')
L = "app/src/live-data.ts"
sub(L, "import { request, server }", "import { changes, request, server }")
sub(L, '''    if (path && server.live) request<T>("GET", path.replace("{machine}", server.machine)).then(setData, (e: Error) => setError(e.message));
''', '''    if (!path || !server.live) return;
    const read = () => request<T>("GET", path.replace("{machine}", server.machine)).then((d) => { setData(d); setError(""); }, (e: Error) => setError(e.message));
    read();
    changes.addEventListener("change", read);
    return () => changes.removeEventListener("change", read);
''')
O = "app/src/ops.tsx"
sub(O, 'import { run } from "./engine";', 'import { file, run, server } from "./engine";')
sub(O, 'import { Button, inputClass, Sheet } from "./ui";', 'import { Button, inputClass, Sheet, toast } from "./ui";')
sub(O, "export function OpSheet(", '''/** The server takes a file's text as it is, so it has its own form. Open first, so nothing is overwritten unseen. */
function FileSheet({ title, onClose }: { title: string; onClose: () => void }) {
  const [path, setPath] = useState("");
  const [text, setText] = useState<string>();
  const [answer, setAnswer] = useState("");
  const fail = (e: Error) => setAnswer(e.message);
  const open = () => { if (!server.live) return toast("Sample, nothing read"); setAnswer(""); file(path).then(setText, fail); };
  const save = () => file(path, text).then(() => setAnswer("Saved"), fail);
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="mb-2 block text-sm">path<input className={inputClass} value={path} onChange={(e) => { setPath(e.target.value); setText(undefined); setAnswer(""); }} /></label>
      <Button disabled={!path} onClick={open}>Open</Button>
      {text !== undefined && (
        <>
          <textarea aria-label="File text" rows={8} className={inputClass + " mt-3 font-mono text-xs"} value={text} onChange={(e) => setText(e.target.value)} />
          <Button tone="go" onClick={save}>Save</Button>
        </>
      )}
      {answer && <pre role="status" className="mt-3 max-h-64 overflow-auto rounded-lg bg-bg p-3 text-xs">{answer}</pre>}
    </Sheet>
  );
}

export function OpSheet(''')
sub(O, "  return (\n    <Sheet title={title} onClose={onClose}>\n      {info?.s", '  if (op === "PUT /v1/machines/{id}/files") return <FileSheet title={title} onClose={onClose} />;\n  return (\n    <Sheet title={title} onClose={onClose}>\n      {info?.s')
sub(O, "(a) => (a === null ? onClose() : setAnswer(a))", '(a) => { if (a === null) return onClose(); if (bad) toast("Done"); setAnswer(a); }')
