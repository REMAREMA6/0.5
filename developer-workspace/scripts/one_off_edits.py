import pathlib, re
def sub(f, a, b, n=1):
    p = pathlib.Path("app/src/" + f); t = p.read_text(); assert t.count(a) >= 1, (f, a); p.write_text(t.replace(a, b, n))
def line(f, start, new):
    p = pathlib.Path("app/src/" + f); t, c = re.subn(r"(?m)^([ \t]*)" + re.escape(start) + r".*$", lambda m: m[1] + new, p.read_text(), count=1); assert c, (f, start); p.write_text(t)

f = "ops.tsx"
sub(f, 'import { Button, inputClass, Sheet, toast } from "./ui";', 'import { run } from "./engine";\nimport { Button, inputClass, Sheet } from "./ui";')
line(f, 'const bad = op.startsWith("DELETE");', 'const bad = op.startsWith("DELETE");\n  const [answer, setAnswer] = useState("");\n  const go = () => run(op, params, body).then((a) => (a === null ? onClose() : setAnswer(a)), (e) => setAnswer(e.message));')
line(f, '<Button tone={bad', '<Button tone={bad ? "bad" : "go"} onClick={go}>{bad ? "Confirm" : "Run"}</Button>\n      {answer && <pre role="status" className="mt-3 max-h-64 overflow-auto rounded-lg bg-bg p-3 text-xs">{answer}</pre>}')

f = "InstaBox.tsx"
sub(f, 'import { useState } from "react";', 'import { useState } from "react";\nimport { run } from "./engine";')
sub(f, 'toast(`Sample, nothing deleted. Would call DELETE ${M}`);', 'run(`DELETE ${M}`).then((a) => a !== null && toast("Machine deleted"), (e) => toast(e.message));')

f = "Live.tsx"
line(f, 'const end = useRef<HTMLDivElement>(null);', 'const [live, setLive] = useState<Record<string, string>>({});\n  const latest = useRef(() => {});\n  const end = useRef<HTMLDivElement>(null);')
sub(f, '  useEffect(() => {\n    load();\n    let timer', '  useEffect(() => { latest.current = load; load(); }, [load]);\n  // One event stream for the whole chat screen. Words arrive as "delta" events before they are saved.\n  useEffect(() => {\n    let timer')
line(f, 'events.onmessage', '''events.onmessage = (e) => {
      const { type, properties: p } = JSON.parse(e.data);
      if (type === "message.part.delta" && p.field === "text") setLive((all) => ({ ...all, [p.partID]: (all[p.partID] ?? "") + p.delta }));
      if (!timer) timer = window.setTimeout(() => { timer = 0; latest.current(); reloadList(); }, 300);
    };''')
sub(f, 'setError(""); load(); };', 'setError(""); latest.current(); };')
sub(f, '}, [load, reloadList]);\n  useEffect(() => end.current?.scrollIntoView(), [messages, asks, questions]);', '}, [reloadList]);\n  useEffect(() => { end.current?.scrollIntoView(); }, [messages, asks, questions, live]);')
sub(f, '>{p.text}</p>', '>{p.text || live[p.id]}</p>')
sub(f, '{m.info.error && <p', '{m.info.error?.name === "MessageAbortedError" ? <p className="text-sm text-warn">Stopped.</p> : m.info.error && <p')

f = "OpenCode.tsx"
sub(f, 'import { useState } from "react";', 'import { useState } from "react";\nimport { run } from "./engine";')
line(f, 'const settings =', 'const save = (body: unknown) => run("PATCH /config", {}, body).then((a) => a !== null && toast("Saved"), (e) => toast(e.message));\n\nconst settings = configSchema.properties!;')
sub(f, 'named }: {', 'named, patch }: {')
sub(f, 'named?: boolean }) {', 'named?: boolean; patch: (name: string, value: unknown) => unknown }) {')
sub(f, 'toast("Sample, nothing saved. Would call PATCH /config"); onClose();', 'save(patch(named ? name : "", value)); onClose();')
sub(f, 'schema, note }: {', 'schema, note, at }: {')
sub(f, 'note?: string }) {', 'note?: string; at: string }) {')
sub(f, 'named: boolean } | null>', 'named: boolean; item: string } | null>')
sub(f, 'named: false })}', 'named: false, item: i.replace(/^\\//, "") })}')
sub(f, 'named: true })}', 'named: true, item: "" })}')
sub(f, 'onClose={() => setOpen(null)} />}', 'onClose={() => setOpen(null)}\n        patch={(name, value) => (["agent", "command", "mcp", "provider"].includes(at) ? { [at]: { [name || open.item]: value } } : { [at]: value })} />}')
sub(f, 'onClose={() => setOpen("")} />}', 'onClose={() => setOpen("")} patch={(_, value) => ({ [open]: value })} />}')
for title, at in [("Agents", "agent"), ("Saved MCP settings", "mcp"), ("Provider settings", "provider"), ("Permission rules", "permission"), ("Commands", "command"), ("Skills", "skills"), ("Plug-ins", "plugin"), ("Rules (instructions)", "instructions")]:
    sub(f, f'<Entries title="{title}"', f'<Entries at="{at}" title="{title}"')
sub(f, 'onClick={() => toast("Sample, nothing saved. Would call PATCH /config")}', 'onClick={() => (v ? save({ [k]: v }) : toast("Type a value first"))}')
