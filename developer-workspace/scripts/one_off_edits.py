# One-off edits to existing screens. The workflow runs this once, commits the result and removes it.
import pathlib
src = pathlib.Path(__file__).resolve().parents[2] / "app/src"
p = lambda f: src / f
def sub(f, a, b):
    t = p(f).read_text(); assert a in t, (f, a); p(f).write_text(t.replace(a, b, 1))
s = p('Screens.tsx').read_text()
head = s[:s.index('function Terminal')].replace('import { useState } from "react";\nimport { commands, instaboxOps, openCodeOps } from "./data";\nimport { Button, Card, Page, Sheet } from "./ui";', 'import { Button, Card, Page } from "./ui";')
p('Screens.tsx').write_text(head + s[s.index('export function Settings'):])
d = p('data.ts').read_text(); d = d[:d.index('export const openCodeOps')]
d = d.replace('{ id: "plan", note: "Plans, changes nothing" },', '{ id: "plan", note: "Plans, changes nothing" },\n  { id: "general", note: "Helper for bigger jobs" },\n  { id: "explore", note: "Helper that only looks" },')
p('data.ts').write_text(d)
sub('ui.tsx', '/** Bottom sheet', 'export const inputClass = "min-h-11 w-full min-w-0 rounded-lg border border-line bg-bg px-3 text-sm";\n\nexport const toast = (text: string) => dispatchEvent(new CustomEvent("toast", { detail: text }));\n\n/** Bottom sheet')
sub('App.tsx', 'import { InstaBox, machineText, OpenCode, Settings, type Machine } from "./Screens";', 'import { InstaBox } from "./InstaBox";\nimport { OpenCode } from "./OpenCode";\nimport { Actions } from "./ops";\nimport { machineText, Settings, type Machine } from "./Screens";')
sub('App.tsx', '  useEffect(() => { const on', '  const [note, setNote] = useState("");\n  const [search, setSearch] = useState("");\n  useEffect(() => { let t = 0; const on = (e: Event) => { setNote((e as CustomEvent).detail); clearTimeout(t); t = window.setTimeout(() => setNote(""), 4000); }; addEventListener("toast", on); return () => removeEventListener("toast", on); }, []);\n  useEffect(() => { const on')
sub('App.tsx', '>Chats</p>\n      {list.map((c) => (', '>Chats</p>\n      <input aria-label="Search chats" placeholder="Search chats" value={search} onChange={(e) => setSearch(e.target.value)} className="min-h-11 w-full shrink-0 rounded-lg border border-line bg-bg px-3 text-sm" />\n      {list.filter((c) => c.toLowerCase().includes(search.toLowerCase())).map((c) => (')
sub('App.tsx', '>Delete chat</Button>\n          </div>', '>Delete chat</Button>\n          </div>\n          <div className="mt-4"><Actions about={edit.old} actions={[["Share", "POST /session/{sessionID}/share"], ["Stop sharing", "DELETE /session/{sessionID}/share"], ["Branch", "POST /session/{sessionID}/fork"], ["Shorten", "POST /session/{sessionID}/summarize"], ["Helper chats", "GET /session/{sessionID}/children"], ["Background work", "POST /experimental/session/{sessionID}/background"], ["Set up project notes", "POST /session/{sessionID}/init"]]} /></div>')
sub('App.tsx', '      {edit && (', '      {note && <p role="status" className="fixed inset-x-3 top-3 z-40 mx-auto max-w-md break-words rounded-xl border border-accent bg-card p-3 text-sm">{note}</p>}\n      {edit && (')
sub('Chat.tsx', 'import { useState, type ReactNode } from "react";\nimport { Button } from "./ui";', 'import { useState, type ReactNode } from "react";\nimport { Actions } from "./ops";\nimport { Button, toast } from "./ui";')
sub('Chat.tsx', '  const [answer, setAnswer] = useState("");', '  const [answer, setAnswer] = useState("");\n  const [undone, setUndone] = useState(false);')
sub('Chat.tsx', 'className="min-h-11 rounded-lg border border-line bg-bg px-3" />\n          </div>', 'className="min-h-11 rounded-lg border border-line bg-bg px-3" />\n            <Button tone="bad" onClick={() => setDemo("stopped")}>Don\'t answer</Button>\n          </div>')
t = p('Chat.tsx').read_text()
a = t.index('          <div className="flex gap-2 text-dim">'); z = t.index('        </>\n      )}\n    </div>')
t = t[:a] + '''          <div className="flex flex-wrap gap-2 text-dim">
            <button className="flex min-h-11 items-center gap-1 text-sm" onClick={() => { setUndone(!undone); toast(`Sample. Would call POST /session/{sessionID}/${undone ? "unrevert" : "revert"}`); }}><Undo2 size={16} />{undone ? "Bring the change back" : "Undo this change"}</button>
            <button className="flex min-h-11 items-center gap-1 text-sm" onClick={() => toast("Sample. Would call POST /session/{sessionID}/fork")}><GitBranch size={16} />Branch chat</button>
          </div>
          <Actions actions={[["Delete this message", "DELETE /session/{sessionID}/message/{messageID}"], ["Edit this message", "PATCH /session/{sessionID}/message/{messageID}/part/{partID}"]]} />
''' + t[z:]
t = t.replace('<button className="underline">Shorten</button></p>', '<button className="min-h-11 underline" onClick={() => toast("Sample. Would call POST /session/{sessionID}/summarize")}>Shorten</button></p>')
p('Chat.tsx').write_text(t)
sub('Composer.tsx', 'import { Sheet } from "./ui";', 'import { Actions } from "./ops";\nimport { inputClass, Sheet } from "./ui";')
sub('Composer.tsx', 'useState<"" | "plus" | "agent" | "model">("");', 'useState<"" | "plus" | "agent" | "model">("");\n  const [files, setFiles] = useState<string[]>([]);\n  const [variant, setVariant] = useState("normal");')
sub('Composer.tsx', 'onSend(text.trim()); setText("");', 'onSend(text.trim()); setText(""); setFiles([]);')
sub('Composer.tsx', '        <textarea aria-label="Message"', '        {files.map((f) => <button key={f} className="mr-2 min-h-11 rounded-lg border border-line px-3 text-xs" onClick={() => setFiles(files.filter((x) => x !== f))}>{f} ✕</button>)}\n        <textarea aria-label="Message"')
t = p('Composer.tsx').read_text()
a = t.index('          {["Attach a file or picture"'); z = t.index('        </Sheet>\n      )}\n      {sheet === "agent"')
t = t[:a] + '''          <label className={`${row} cursor-pointer`}>Attach a file or picture<input type="file" multiple className="sr-only" onChange={(e) => { setFiles([...files, ...Array.from(e.target.files ?? [], (f) => f.name)]); setSheet(""); }} /></label>
          {["@general", "@explore", ...commands, "@src/login.tsx"].map((x) => (
            <button key={x} className={row} onClick={() => { setText((t) => `${t}${x} `); setSheet(""); }}>{x.startsWith("/") ? `Run command ${x}` : x.includes(".") ? `Point to a file: ${x.slice(1)}` : `Call a helper: ${x}`}</button>
          ))}
          <div className="mt-2"><Actions actions={[["Find a file", "GET /find/file"], ["Run a shell command", "POST /session/{sessionID}/shell"]]} /></div>
''' + t[z:]
t = t.replace('          <p className="mt-2 px-3 text-xs text-dim">', '          <label className="mt-2 block px-3 text-sm">Thinking level<select className={inputClass} value={variant} onChange={(e) => setVariant(e.target.value)}>{["normal", "low", "high", "max"].map((v) => <option key={v}>{v}</option>)}</select></label>\n          <p className="mt-2 px-3 text-xs text-dim">')
p('Composer.tsx').write_text(t)
