import { ArrowUp, Plus, Square } from "lucide-react";
import { useState } from "react";
import { agents, commands, models } from "./data";
import { Actions } from "./ops";
import { inputClass, Sheet } from "./ui";

export type Choice = { agent: string; model: string };

export function Composer({ choice, setChoice, running, onSend, onStop }: { choice: Choice; setChoice: (c: Choice) => void; running: boolean; onSend: (text: string) => void; onStop: () => void }) {
  const [text, setText] = useState("");
  const [sheet, setSheet] = useState<"" | "plus" | "agent" | "model">("");
  const [files, setFiles] = useState<string[]>([]);
  const [variant, setVariant] = useState("normal");
  const send = () => { if (text.trim()) { onSend(text.trim()); setText(""); setFiles([]); } };
  const row = "flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 text-left hover:bg-card";
  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-3">
      <div className="rounded-2xl border border-line bg-card p-2">
        {files.map((f) => <button key={f} className="mr-2 min-h-11 rounded-lg border border-line px-3 text-xs" onClick={() => setFiles(files.filter((x) => x !== f))}>{f} ✕</button>)}
        <textarea aria-label="Message" rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="What should I do on your server?  (/ for commands, @ for helpers)"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && window.innerWidth >= 768) { e.preventDefault(); send(); } }}
          className="w-full resize-none bg-transparent p-2 outline-none" />
        <div className="flex items-center gap-1">
          <button aria-label="Add" onClick={() => setSheet("plus")} className="grid size-11 shrink-0 place-items-center rounded-lg"><Plus size={20} /></button>
          <button onClick={() => setSheet("agent")} className="min-h-11 rounded-lg bg-side px-3 text-sm capitalize">{choice.agent}</button>
          <button onClick={() => setSheet("model")} className="min-h-11 min-w-0 flex-1 truncate rounded-lg px-2 text-right text-sm text-dim">{choice.model}</button>
          {running
            ? <button aria-label="Stop" onClick={onStop} className="grid size-11 shrink-0 place-items-center rounded-lg bg-bad text-bg"><Square size={16} fill="currentColor" /></button>
            : <button aria-label="Send" onClick={send} className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-bg"><ArrowUp size={20} /></button>}
        </div>
      </div>
      {sheet === "plus" && (
        <Sheet title="Add to message" onClose={() => setSheet("")}>
          <label className={`${row} cursor-pointer`}>Attach a file or picture<input type="file" multiple className="sr-only" onChange={(e) => { setFiles([...files, ...Array.from(e.target.files ?? [], (f) => f.name)]); setSheet(""); }} /></label>
          {["@general", "@explore", ...commands, "@src/login.tsx"].map((x) => (
            <button key={x} className={row} onClick={() => { setText((t) => `${t}${x} `); setSheet(""); }}>{x.startsWith("/") ? `Run command ${x}` : x.includes(".") ? `Point to a file: ${x.slice(1)}` : `Call a helper: ${x}`}</button>
          ))}
          <div className="mt-2"><Actions actions={[["Find a file", "GET /find/file"], ["Run a shell command", "POST /session/{sessionID}/shell"]]} /></div>
        </Sheet>
      )}
      {sheet === "agent" && (
        <Sheet title="Agent" onClose={() => setSheet("")}>
          {agents.map((a) => (
            <button key={a.id} className={row} onClick={() => { setChoice({ ...choice, agent: a.id }); setSheet(""); }}>
              <span className="capitalize">{a.id}{a.id === choice.agent && " ✓"}</span><span className="text-sm text-dim">{a.note}</span>
            </button>
          ))}
        </Sheet>
      )}
      {sheet === "model" && (
        <Sheet title="Model" onClose={() => setSheet("")}>
          {models.map((m) => (
            <button key={m.id} className={row} onClick={() => { setChoice({ ...choice, model: m.id }); setSheet(""); }}>
              <span>{m.id}{m.id === choice.model && " ✓"}</span><span className="text-right text-xs text-dim">{m.from}</span>
            </button>
          ))}
          <label className="mt-2 block px-3 text-sm">Thinking level<select className={inputClass} value={variant} onChange={(e) => setVariant(e.target.value)}>{["normal", "low", "high", "max"].map((v) => <option key={v}>{v}</option>)}</select></label>
          <p className="mt-2 px-3 text-xs text-dim">The one you used last is picked for a new chat. Free models may keep what you send.</p>
        </Sheet>
      )}
    </div>
  );
}
