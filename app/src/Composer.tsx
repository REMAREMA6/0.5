import { ArrowUp, Plus, Square } from "lucide-react";
import { useState } from "react";
import { agents, commands, models } from "./data";
import { Sheet } from "./ui";

export type Choice = { agent: string; model: string };

export function Composer({ choice, setChoice, running, onSend, onStop }: { choice: Choice; setChoice: (c: Choice) => void; running: boolean; onSend: (text: string) => void; onStop: () => void }) {
  const [text, setText] = useState("");
  const [sheet, setSheet] = useState<"" | "plus" | "agent" | "model">("");
  const send = () => { if (text.trim()) { onSend(text.trim()); setText(""); } };
  const row = "flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-3 text-left hover:bg-card";
  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-3">
      <div className="rounded-2xl border border-line bg-card p-2">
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
          {["Attach a file or picture", "Point to a file on the server", "Call a helper: @general", "Call a helper: @explore", ...commands.map((c) => `Run command ${c}`)].map((x) => (
            <button key={x} className={row} onClick={() => { setText((t) => `${t}${x.includes("@") || x.includes("/") ? x.slice(x.search(/[@/]/)) + " " : ""}`); setSheet(""); }}>{x}</button>
          ))}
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
          <p className="mt-2 px-3 text-xs text-dim">The one you used last is picked for a new chat. Free models may keep what you send.</p>
        </Sheet>
      )}
    </div>
  );
}
