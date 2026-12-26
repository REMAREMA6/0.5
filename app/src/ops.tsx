import { useState } from "react";
import { changed } from "./changed";
import api from "./api.json";
import { SchemaForm, type Schema } from "./SchemaForm";
import { changes, exists, file, run, server } from "./engine";
import { Button, inputClass, Sheet, toast } from "./ui";

export type Op = { m: string; p: string; s: string; q: string[]; b: Schema | null };
export const opencodeOps = api.oc as unknown as Op[];
export const instaboxOps = api.ib as unknown as Op[];
export const configSchema = api.config as unknown as Schema;

/** "Label", "METHOD /path". The form that opens is built from the server's own description. */
export type Action = [label: string, op: string];

const find = (op: string) => {
  const [m, p] = op.split(" ");
  return (p.startsWith("/v1/") ? instaboxOps : opencodeOps).find((o) => o.m === m && o.p === p);
};

/** The server takes a file's text as it is, so it has its own form. Open first, so nothing is overwritten unseen. */
/** Saves a file from the server onto this device. */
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
  const missing = message.match(/Missing key[^\[]*\[\\?"(\w+)/);
  return missing ? `Fill in ${missing[1]}` : message;
}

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

function UploadSheet({ title, onClose }: { title: string; onClose: () => void }) {
  const [folder, setFolder] = useState("/data/home");
  const [picked, setPicked] = useState<File>();
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState("");
  const target = picked ? `${folder.replace(/\/+$/, "")}/${picked.name}` : "";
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
      <Button tone={replace ? "bad" : "go"} disabled={!picked || !folder || busy} onClick={send}>{busy ? "Sending\u2026" : replace ? "Replace" : "Upload"}</Button>
      {answer && <p role="status" className="mt-3 break-all text-sm">{answer}</p>}
    </Sheet>
  );
}

export function OpSheet({ title, op, onClose, initial = {}, current }: { title: string; op: string; onClose: () => void; initial?: Record<string, string>; current?: unknown }) {
  const info = find(op);
  // A row's details go into the request body where the server expects them there.
  const inBody = Object.entries(initial).filter(([k]) => k in (info?.b?.properties ?? {}));
  const [params, setParams] = useState<Record<string, string>>(() => ({ ...starts[op], ...Object.fromEntries(Object.entries(initial).filter(([k]) => !(k in (info?.b?.properties ?? {})))) }));
  const [body, setBody] = useState<unknown>(current ?? (inBody.length ? Object.fromEntries(inBody) : undefined));
  // The machine and the team are known already; anything else named in the address gets a box.
  const own = /^\S+ \/v1\/(machines|orgs)\/\{id\}/.test(op);
  const fields = [...new Set([...[...op.replace(/\*$/, "{path}").matchAll(/\{(\w+)\}/g)].map((x) => x[1]), ...(info?.q ?? [])])].filter((q) => !(own && q === "id"));
  const bad = op.startsWith("DELETE");
  const [answer, setAnswer] = useState("");
  const go = () => run(op, params, current === undefined ? (info?.b ? (body ?? {}) : body) : (changed(current, body) ?? {})).then((a) => { if (a === null) return onClose(); if (bad) toast("Done"); setAnswer(a); }, (e) => setAnswer(plainly(e.message)));
  if (op === "GET /v1/machines/{id}/files/content") return <DownloadSheet title={title} onClose={onClose} />;
  if (op === "PUT /v1/machines/{id}/files") return <FileSheet title={title} onClose={onClose} />;
  if (op === "POST /v1/machines/{id}/files/upload-url") return <UploadSheet title={title} onClose={onClose} />;
  return (
    <Sheet title={title} onClose={onClose}>
      {info?.s && <p className="mb-3 text-sm text-dim">{info.s}</p>}
      {fields.map((q) => (
        <label key={q} className="mb-2 block text-sm">{q}
          <input className={inputClass} value={params[q] ?? ""} onChange={(e) => setParams({ ...params, [q]: e.target.value })} />
        </label>
      ))}
      {info?.b && <div className="mb-3"><SchemaForm schema={info.b} value={body} onChange={setBody} /></div>}
      {bad && <p className="mb-2 text-sm text-bad">This cannot be undone.</p>}
      <Button tone={bad ? "bad" : "go"} onClick={go}>{bad ? "Confirm" : "Run"}</Button>
      {answer && <pre role="status" className="mt-3 max-h-64 overflow-auto rounded-lg bg-bg p-3 text-xs">{answer}</pre>}
      <p className="mt-3 break-all font-mono text-xs text-dim">{op}</p>
    </Sheet>
  );
}

export function Actions({ actions, about, initial, current }: { actions: Action[]; about?: string; initial?: Record<string, string>; current?: Record<string, unknown> }) {
  const [open, setOpen] = useState<Action | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((a) => <Button key={a[0]} tone={a[1].startsWith("DELETE") ? "bad" : "plain"} onClick={() => setOpen(a)}>{a[0]}</Button>)}
      {open && <OpSheet current={current?.[open[1]]} initial={initial} title={about ? `${open[0]}: ${about}` : open[0]} op={open[1]} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function AllOps({ ops }: { ops: Op[] }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState("");
  const shown = ops.filter((o) => `${o.m} ${o.p} ${o.s}`.toLowerCase().includes(text.toLowerCase()));
  return (
    <div>
      <input aria-label="Search operations" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Search all ${ops.length} operations`} />
      <p className="my-2 text-xs text-dim">{shown.length} of {ops.length}</p>
      <ul>
        {shown.map((o) => (
          <li key={o.m + o.p} className="border-t border-line">
            <button onClick={() => setOpen(`${o.m} ${o.p}`)} className="min-h-11 w-full py-2 text-left">
              <span className="block break-all font-mono text-xs">{o.m} {o.p}</span><span className="text-xs text-dim">{o.s}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && <OpSheet title="Operation" op={open} onClose={() => setOpen("")} />}
    </div>
  );
}
