import { useEffect, useRef, useState } from "react";
import { Answer, label, plainly } from "./words";
import { changed } from "./changed";
import api from "./api.json";
import { SchemaForm, type Schema } from "./SchemaForm";
import { changes, exists, file, request, run, server } from "./engine";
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
    } catch (e) { setAnswer(plainly((e as Error).message)); }
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="mb-2 block text-sm">File to download<input className={inputClass} placeholder="/data/home/file.txt" value={path} onChange={(e) => { setPath(e.target.value); setAnswer(""); }} /></label>
      <Button primary tone="go" disabled={!path} onClick={get}>Download</Button>
      {answer && <p role="status" className="mt-3 break-all text-sm">{answer}</p>}
    </Sheet>
  );
}

/** Values a question starts with when the server insists on one. */
const starts: Record<string, Record<string, string>> = {
  "GET /vcs/diff": { mode: "git" }, "GET /file": { path: "." }, "GET /v1/machines/{id}/files": { path: "/data/home" },
  "PUT /v1/machines/{id}/activity-leases/{leaseID}": { leaseID: "keep-awake" }, "DELETE /v1/machines/{id}/activity-leases/{leaseID}": { leaseID: "keep-awake" },
};

/** The few boxes worth showing first. Everything else waits under "More options". */
const MAIN: Record<string, string[]> = {
  "POST /v1/machines/{id}/exec": ["cmd"],
  "PATCH /v1/machines/{id}": ["name", "vcpus", "memMiB", "persistentDiskGiB", "autoSuspendAfterSeconds"],
  "POST /v1/machines": ["name", "vcpus", "memMiB"],
  "POST /v1/machines/{id}/fork": ["name"],
  "POST /v1/machines/{id}/ports": ["port", "name", "access"],
  "POST /v1/machines/{id}/restore": ["snapshotId"],
  "PATCH /v1/machines/{id}/secrets": ["secrets"],
  "PATCH /project/{projectID}": ["name"],
  "POST /v1/machines/{id}/stop": [],
  "POST /experimental/worktree": ["name"],
};
const ALWAYS = ["path", "pattern", "query"];

/** The usual answer, already chosen. */
const USUAL: Record<string, Record<string, string>> = { "POST /v1/machines/{id}/access": { kind: "terminal" } };

/** Things the person would otherwise have to remember an ID for: choose them from a list. */
const PICK: Record<string, string> = {
  "DELETE /v1/keys/{id} id": "/ib/v1/keys",
  "DELETE /v1/sessions/{id} id": "/ib/v1/sessions",
  "DELETE /v1/vault/{name} name": "/ib/v1/vault",
  "DELETE /v1/orgs/{id}/secrets/{name} name": "/ib/v1/orgs/{org}/secrets",
  "POST /v1/machines/{id}/restore snapshotId": "/ib/v1/snapshots",
  "POST /api/integration/{integrationID}/connect/key integrationID": "/oc/api/integration",
  "POST /api/integration/{integrationID}/connect/oauth integrationID": "/oc/api/integration",
  "POST /experimental/control-plane/move-session sessionID": "/oc/session",
};

/** A change that loses work, though it is not called delete. */
const LOSES: Record<string, string> = {
  "POST /v1/machines/{id}/stop": "Programs running on the machine will stop.",
  "POST /v1/machines/{id}/restore": "The machine goes back to the snapshot. Newer changes are lost.",
  "POST /experimental/worktree/reset": "Changes in this worktree are lost.",
};

type Choice = { value: string; label: string };
function choices(answer: any): Choice[] {
  const list: any[] = Array.isArray(answer) ? answer : (Object.values(answer ?? {}).find(Array.isArray) as any[] | undefined) ?? [];
  return list.flatMap((x) => {
    if (typeof x === "string") return [{ value: x, label: x }];
    const value = x?.id ?? x?.name;
    return value ? [{ value: String(value), label: String(x.name ?? x.title ?? x.label ?? value) }] : [];
  });
}

/** A list to choose from; a box to type in when the server gives no list. */
function Pick({ name, from, value, onChange }: { name: string; from: string; value: string; onChange: (v: string) => void }) {
  const [list, setList] = useState<Choice[]>();
  const [why, setWhy] = useState("");
  useEffect(() => {
    if (!server.live) return setList([]);
    const read = async () => {
      let path = from;
      if (path.includes("{org}")) path = path.replace("{org}", (await request<{ orgs: { id: string }[] }>("GET", "/ib/v1/orgs")).orgs[0]?.id ?? "");
      return choices(await request("GET", path));
    };
    read().then(setList, (e) => { setList([]); setWhy(plainly(e.message)); });
  }, [from]);
  return (
    <label className="mb-2 block text-sm">{label(name)}
      {list?.length
        ? <select aria-label={label(name)} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}><option value="">Choose one</option>{list.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</select>
        : <input aria-label={label(name)} className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} />}
      {why && <span className="mt-1 block text-xs text-dim">No list to choose from: {why}</span>}
    </label>
  );
}

/** The server takes a file's text as it is, so it has its own form. Open first, so nothing is overwritten unseen. */
function FileSheet({ title, onClose }: { title: string; onClose: () => void }) {
  const [path, setPath] = useState("");
  const [text, setText] = useState<string>();
  const [answer, setAnswer] = useState("");
  const fail = (e: Error) => setAnswer(plainly(e.message));
  const open = () => { if (!server.live) return toast("Sample, nothing read"); setAnswer(""); file(path).then(setText, fail); };
  const save = () => file(path, text).then(() => setAnswer("Saved"), fail);
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="mb-2 block text-sm">File on the server<input className={inputClass} placeholder="/data/home/file.txt" value={path} onChange={(e) => { setPath(e.target.value); setText(undefined); setAnswer(""); }} /></label>
      <Button primary disabled={!path} onClick={open}>Open file</Button>
      {text !== undefined && (
        <>
          <textarea aria-label="File text" rows={8} className={inputClass + " mt-3 font-mono text-xs"} value={text} onChange={(e) => setText(e.target.value)} />
          <Button primary tone="go" onClick={save}>Save file</Button>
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
    } catch (e) { setAnswer(plainly((e as Error).message)); } finally { setBusy(false); }
  };
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="mb-2 block text-sm">Folder on the server<input className={inputClass} value={folder} onChange={(e) => { setFolder(e.target.value); reset(); }} /></label>
      <label className="mb-3 block text-sm">File to upload<input type="file" className={inputClass + " py-2"} onChange={(e) => { setPicked(e.target.files?.[0]); reset(); }} /></label>
      {replace && <p role="alert" className="mb-2 break-all text-sm text-bad">{target} is already there. Replacing it cannot be undone.</p>}
      <Button primary tone={replace ? "bad" : "go"} disabled={!picked || !folder || busy} onClick={send}>{busy ? "Sending\u2026" : replace ? "Replace" : "Upload"}</Button>
      {answer && <p role="status" className="mt-3 break-all text-sm">{answer}</p>}
    </Sheet>
  );
}

export function OpSheet({ title, op, onClose, initial = {}, current }: { title: string; op: string; onClose: () => void; initial?: Record<string, string>; current?: unknown }) {
  const info = find(op);
  const inSchema = info?.b?.properties ?? {};
  // A row's details go into the request body where the server expects them there.
  const inBody = Object.entries(initial).filter(([k]) => k in inSchema);
  const [params, setParams] = useState<Record<string, string>>(() => ({ ...starts[op], ...Object.fromEntries(Object.entries(initial).filter(([k]) => !(k in inSchema))) }));
  const [body, setBody] = useState<unknown>(current ?? (inBody.length ? Object.fromEntries(inBody) : USUAL[op]));
  // The machine and the team are known already; anything else named in the address gets a box.
  const own = /^\S+ \/v1\/(machines|orgs)\/\{id\}/.test(op);
  const inAddress = [...op.replace(/\*$/, "{path}").matchAll(/\{(\w+)\}/g)].map((x) => x[1]);
  // Asked once: a value the server takes in either place is only asked in the body.
  const fields = [...new Set([...inAddress, ...(info?.q ?? [])])].filter((q) => !(own && q === "id") && !(q in inSchema));
  // What came with the row, and the fixed name of a keep-awake, need no box up front.
  const known = (q: string) => q in initial || q === "leaseID";
  const first = fields.filter((q) => !known(q) && (inAddress.includes(q) || ALWAYS.includes(q)));
  const rest = fields.filter((q) => !known(q) && !first.includes(q)).concat(fields.filter((q) => q === "leaseID"));
  const picked = Object.keys(inSchema).filter((k) => PICK[`${op} ${k}`]);
  const main = [...new Set([...(info?.b?.required ?? []), ...(MAIN[op] ?? [])])];
  const shownMain = MAIN[op] || main.length || Object.keys(inSchema).length > 4 ? main.filter((k) => !picked.includes(k)) : undefined;
  // Letting the machine sleep again can simply be undone, so it gets no warning.
  const bad = op.startsWith("DELETE") && !op.includes("activity-leases");
  const looks = op.startsWith("GET ");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const go = () => {
    setBusy(true); setError("");
    const sent = current === undefined ? (info?.b ? (body ?? {}) : body) : (changed(current, body) ?? {});
    run(op, params, sent)
      .then((a) => { if (a === null) return onClose(); if (bad) toast("Done"); setAnswer(a); }, (e) => { setAnswer(""); setError(plainly(e.message)); })
      .finally(() => setBusy(false));
  };
  const file = op === "GET /v1/machines/{id}/files/content" || op === "PUT /v1/machines/{id}/files" || op === "POST /v1/machines/{id}/files/upload-url";
  // Only looking, and nothing to fill in: show it straight away.
  const atOnce = looks && !file && first.every((q) => params[q]);
  const ran = useRef(false);
  useEffect(() => { if (atOnce && server.live && !ran.current) { ran.current = true; go(); } });
  if (op === "GET /v1/machines/{id}/files/content") return <DownloadSheet title={title} onClose={onClose} />;
  if (op === "PUT /v1/machines/{id}/files") return <FileSheet title={title} onClose={onClose} />;
  if (op === "POST /v1/machines/{id}/files/upload-url") return <UploadSheet title={title} onClose={onClose} />;
  const box = (q: string) => PICK[`${op} ${q}`]
    ? <Pick key={q} name={q} from={PICK[`${op} ${q}`]} value={params[q] ?? ""} onChange={(v) => setParams((p) => ({ ...p, [q]: v }))} />
    : <label key={q} className="mb-2 block text-sm">{label(q)}<input className={inputClass} value={params[q] ?? ""} onChange={(e) => setParams({ ...params, [q]: e.target.value })} /></label>;
  const verb = atOnce ? "Refresh" : title.split(":")[0];
  return (
    <Sheet title={title} onClose={onClose}>
      {info?.s && <p className="mb-3 text-sm text-dim">{info.s}</p>}
      {first.map(box)}
      {picked.map((k) => <Pick key={k} name={k} from={PICK[`${op} ${k}`]} value={String((body as Record<string, unknown> | undefined)?.[k] ?? "")} onChange={(v) => setBody((now: unknown) => ({ ...(now as object), [k]: v || undefined }))} />)}
      {info?.b && <div className="mb-3"><SchemaForm schema={info.b} value={body} onChange={setBody} main={shownMain} hide={picked} /></div>}
      {!!rest.length && <details className="mb-3 rounded-lg border border-line px-3"><summary className="min-h-11 cursor-pointer py-3 text-sm">More options</summary>{rest.map(box)}</details>}
      {(bad || LOSES[op]) && <p className="mb-2 text-sm text-bad">{LOSES[op] ? LOSES[op] + " " : ""}This cannot be undone.</p>}
      <Button primary tone={bad || LOSES[op] ? "bad" : "go"} disabled={busy} onClick={go}>{busy ? "Working\u2026" : verb}</Button>
      {error && <p role="alert" className="mt-3 break-words text-sm text-bad">{error}</p>}
      {answer && <Answer text={answer} />}
      <details className="mt-3 text-xs text-dim"><summary className="min-h-11 cursor-pointer py-3">Technical details</summary><p className="break-all font-mono">{op}</p></details>
    </Sheet>
  );
}

export function Actions({ actions, about, initial, current }: { actions: Action[]; about?: string; initial?: Record<string, string>; current?: Record<string, unknown> }) {
  const [open, setOpen] = useState<Action | null>(null);
  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((a) => <Button key={a[0]} tone={a[1].startsWith("DELETE") && !a[1].includes("activity-leases") ? "bad" : "plain"} onClick={() => setOpen(a)}>{a[0]}</Button>)}
      {open && <OpSheet current={current?.[open[1]]} initial={initial} title={about ? `${open[0]}: ${about}` : open[0]} op={open[1]} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function AllOps({ ops }: { ops: Op[] }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState<Op>();
  const shown = ops.filter((o) => `${o.m} ${o.p} ${o.s}`.toLowerCase().includes(text.toLowerCase()));
  const name = (o: Op) => o.s || `${o.m} ${o.p}`;
  return (
    <div>
      <p className="mb-3 text-sm text-dim">For anything no other button covers. You will not need this for everyday work.</p>
      <label className="block text-sm">Search<input aria-label="Search operations" className={inputClass} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <p className="my-2 text-xs text-dim">{shown.length} of {ops.length}</p>
      <ul>
        {shown.map((o) => (
          <li key={o.m + o.p} className="border-t border-line">
            <button onClick={() => setOpen(o)} className="min-h-11 w-full py-2 text-left">
              <span className="block text-sm">{name(o)}</span><span className="block break-all font-mono text-xs text-dim">{o.m} {o.p}</span>
            </button>
          </li>
        ))}
      </ul>
      {open && <OpSheet title={open.m === "DELETE" ? "Delete" : open.m === "GET" ? "Show" : "Send"} op={`${open.m} ${open.p}`} onClose={() => setOpen(undefined)} />}
    </div>
  );
}
