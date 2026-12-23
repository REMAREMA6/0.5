import pathlib
def edit(f,old,new):
    p=pathlib.Path("app/src/"+f); t=p.read_text(); assert t.count(old)==1, old; p.write_text(t.replace(old,new))
# Forms open with what is saved now, and send back only what was changed.
pathlib.Path("app/src/changed.ts").write_text('''const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
/** Only the parts of a form that differ from what was there when it opened. */
export function changed(before: unknown, after: unknown): unknown {
  if (JSON.stringify(before) === JSON.stringify(after)) return undefined;
  if (!plain(before) || !plain(after)) return after;
  return Object.fromEntries(Object.entries(after).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(before[k])));
}
''')
F="SchemaForm.tsx"
edit(F,'''const kind = (s: Schema) =>''','''const fits = (s: Schema, v: unknown): boolean =>
  s.anyOf ? s.anyOf.some((a) => fits(a, v))
  : s.enum ? s.enum.includes(v)
  : Array.isArray(v) ? s.type === "array"
  : typeof v === "object" ? s.type === "object" || !!s.properties || !!s.additionalProperties
  : typeof v === s.type || (s.type === "integer" && typeof v === "number");
const kind = (s: Schema) =>''')
edit(F,'const [pick, setPick] = useState(0);','const [pick, setPick] = useState(() => Math.max(0, s.anyOf?.findIndex((a) => value !== undefined && fits(a, value)) ?? 0));')
O="OpenCode.tsx"
edit(O,'import { run } from "./engine";\n','import { run } from "./engine";\nimport { changed } from "./changed";\n')
edit(O,'const save = (body: unknown) =>','''type Config = Record<string, any>;
/** The settings saved on the server, read when a form opens. */
function useConfig() {
  const { data, error } = useLive<Config>("/oc/config");
  return { config: data ?? (server.live ? undefined : {}), error };
}
const save = (body: unknown) =>''')
p=pathlib.Path("app/src/"+O); t=p.read_text(); a=t.index("/** Edit one part of OpenCode"); b=t.index("function Entries(")
p.write_text(t[:a]+'''/** Edit one part of OpenCode's settings, then confirm. */
function Editor({ title, schema, onClose, named, patch, pick }: { title: string; schema: Schema; onClose: () => void; named?: boolean; patch: (name: string, value: unknown) => unknown; pick: (config: Config) => unknown }) {
  const { config, error } = useConfig();
  return (
    <Sheet title={title} onClose={onClose}>
      {error && <p role="alert" className="break-words text-sm text-bad">{error}</p>}
      {!error && !config && <p className="text-sm text-dim">Loading\\u2026</p>}
      {config && <Fields before={pick(config)} title={title} schema={schema} named={named} patch={patch} onClose={onClose} />}
    </Sheet>
  );
}

function Fields({ before, title, schema, onClose, named, patch }: { before: unknown; title: string; schema: Schema; onClose: () => void; named?: boolean; patch: (name: string, value: unknown) => unknown }) {
  const [value, setValue] = useState<unknown>(before);
  const [name, setName] = useState("");
  const submit = () => {
    const next = changed(before, value);
    if (next === undefined) return toast("Nothing changed");
    save(patch(named ? name : "", next));
    onClose();
  };
  return (
    <>
      {named && <label className="mb-2 block text-sm">name<input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></label>}
      {!named && before === undefined && <p className="mb-2 text-sm text-dim">Nothing saved for this yet, so OpenCode uses its own default.</p>}
      <div className="mb-3"><SchemaForm schema={schema} value={value} onChange={setValue} name={title} /></div>
      <Button tone="go" disabled={named && !name} onClick={submit}>Save</Button>
    </>
  );
}

'''+t[b:])
edit(O,'const [open, setOpen] = useState<{ title: string; named: boolean; item: string } | null>(null);\n  return (','''const [open, setOpen] = useState<{ title: string; named: boolean; item: string } | null>(null);
  const keyed = ["agent", "command", "mcp", "provider"].includes(at);
  return (''')
edit(O,'patch={(name, value) => (["agent", "command", "mcp", "provider"].includes(at) ?','pick={(c) => (keyed ? (open.named ? undefined : c[at]?.[open.item]) : c[at])}\n        patch={(name, value) => (keyed ?')
edit(O,'patch={(_, value) => ({ [open]: value })} />','pick={(c) => c[open]} patch={(_, value) => ({ [open]: value })} />')
edit(O,'const [v, setV] = useState("");\n  return','''const [typed, setV] = useState<string>();
  const { config } = useConfig();
  const v = typed ?? config?.[k] ?? "";
  return''')
# The machine form shows the machine as it is.
P="ops.tsx"
edit(P,'import { useState } from "react";\n','import { useState } from "react";\nimport { changed } from "./changed";\n')
edit(P,'initial = {} }: { title: string; op: string; onClose: () => void; initial?: Record<string, string> }) {','initial = {}, current }: { title: string; op: string; onClose: () => void; initial?: Record<string, string>; current?: unknown }) {')
edit(P,'const [body, setBody] = useState<unknown>(undefined);','const [body, setBody] = useState<unknown>(current);')
edit(P,'run(op, params, body)','run(op, params, current === undefined ? body : (changed(current, body) ?? {}))')
edit(P,'about, initial }: { actions: Action[]; about?: string; initial?: Record<string, string> }) {','about, initial, current }: { actions: Action[]; about?: string; initial?: Record<string, string>; current?: Record<string, unknown> }) {')
edit(P,'<OpSheet initial={initial}','<OpSheet current={current?.[open[1]]} initial={initial}')
I="InstaBox.tsx"
edit(I,'  const overview = (\n','''  const now = box?.spec && { name: box.name, vcpus: box.spec.vcpus, memMiB: box.spec.memMiB, persistentDiskGiB: box.spec.persistentDiskGiB };
  const overview = (
''')
edit(I,'<Actions actions={[["Stop",','<Actions current={now && { [`PATCH ${M}`]: now }} actions={[["Stop",')
# Pausing on purpose stays "Paused".
edit("Live.tsx",'() => setMachine("unreachable"));','() => setMachine((m) => (m === "paused" ? m : "unreachable")));')
pathlib.Path("docs/deploy.md").write_text('''# Running 0.5

The app is a Cloudflare Worker (`gateway/worker.js`) that keeps the password and connection details in a Durable Object.

## Using it

1. Open your app and choose a password (8 characters or more). Whoever opens it first chooses it.
2. Menu, then **Connection**: paste your InstaBox proxy key.
3. From then on, opening the app wakes the server, starts OpenCode and connects.

Change the password under Menu, **Change password**. If you forget it, set the Worker variable `PASSWORD_RESET` to a new word and deploy again.

## Updating it

1. Merge to `main`, then point the `release` branch at it. GitHub builds `release/index.html`.
2. Upload the Worker with its page address set to that build.

The `deploy` workflow is the older route with a Cloudflare token saved as a secret. It does not set `IB_BASE`, so it needs a real InstaBox key.

## Before real use (not done yet)

Give the OpenCode server a password, and lengthen the app password.

## Tested

On every push, against a real OpenCode 1.19.6 and a stand-in model: password, chat, live words, approve, reject, stop, past chats, running an operation.

On the real server: chat, running a command, stop, pause and wake, and the menu lists.

Not tested on the real server: most buttons that change things. Not built: phone notifications.
''')
