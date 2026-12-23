import { useState } from "react";
import { changed } from "./changed";
import api from "./api.json";
import { SchemaForm, type Schema } from "./SchemaForm";
import { run } from "./engine";
import { Button, inputClass, Sheet } from "./ui";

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

export function OpSheet({ title, op, onClose, initial = {}, current }: { title: string; op: string; onClose: () => void; initial?: Record<string, string>; current?: unknown }) {
  const info = find(op);
  const [params, setParams] = useState<Record<string, string>>(initial);
  const [body, setBody] = useState<unknown>(current);
  const bad = op.startsWith("DELETE");
  const [answer, setAnswer] = useState("");
  const go = () => run(op, params, current === undefined ? body : (changed(current, body) ?? {})).then((a) => (a === null ? onClose() : setAnswer(a)), (e) => setAnswer(e.message));
  return (
    <Sheet title={title} onClose={onClose}>
      {info?.s && <p className="mb-3 text-sm text-dim">{info.s}</p>}
      {info?.q.map((q) => (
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
