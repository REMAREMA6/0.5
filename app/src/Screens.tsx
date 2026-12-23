import { useState } from "react";
import { commands, instaboxOps, openCodeOps } from "./data";
import { Button, Card, Page, Sheet } from "./ui";

export type Machine = "on" | "paused" | "waking" | "cooldown" | "out-of-hours" | "unreachable";
export const machineText: Record<Machine, string> = {
  on: "Server on", paused: "Server paused", waking: "Waking the server…", cooldown: "Cooling down: about 12 min",
  "out-of-hours": "Monthly free hours used up", unreachable: "OpenCode not answering",
};

function Terminal({ prompt }: { prompt: string }) {
  const [lines, setLines] = useState<string[]>([]);
  const [cmd, setCmd] = useState("");
  return (
    <div>
      <pre className="min-h-24 overflow-auto rounded-lg bg-bg p-3 text-xs">{lines.join("\n") || "Output appears here."}</pre>
      <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (cmd) setLines([...lines, `$ ${cmd}`, "(sample: not connected yet)"]); setCmd(""); }}>
        <input aria-label={prompt} value={cmd} onChange={(e) => setCmd(e.target.value)} placeholder={prompt} className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 font-mono text-sm" />
        <Button>Run</Button>
      </form>
    </div>
  );
}

/** Every other operation, so nothing is out of reach. */
function AllOps({ ops }: { ops: string[] }) {
  const [find, setFind] = useState("");
  const [open, setOpen] = useState("");
  const [result, setResult] = useState("");
  return (
    <Card title="All operations">
      <input aria-label="Search operations" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search everything the server can do" className="mb-2 min-h-11 w-full rounded-lg border border-line bg-bg px-3 text-sm" />
      <ul className="max-h-64 overflow-auto">
        {ops.filter((o) => o.toLowerCase().includes(find.toLowerCase())).map((o) => (
          <li key={o}><button onClick={() => { setOpen(o); setResult(""); }} className="min-h-11 w-full break-all text-left font-mono text-xs">{o}</button></li>
        ))}
      </ul>
      {open && (
        <Sheet title={open} onClose={() => setOpen("")}>
          <textarea aria-label="Details to send" rows={4} placeholder={'Details to send, e.g. {"name": "..."}'} className="mb-3 w-full rounded-lg border border-line bg-bg p-3 font-mono text-xs" />
          <Button tone={open.startsWith("DELETE") ? "bad" : "go"} onClick={() => setResult("Sample only: nothing was sent.")}>{open.startsWith("DELETE") ? "Confirm delete" : "Run"}</Button>
          {result && <p className="mt-3 text-sm text-dim">{result}</p>}
        </Sheet>
      )}
    </Card>
  );
}

export function InstaBox({ machine, setMachine }: { machine: Machine; setMachine: (m: Machine) => void }) {
  const [ports, setPorts] = useState(["4096  OpenCode (password)"]);
  const [confirm, setConfirm] = useState<"" | "port" | "delete">("");
  const [name, setName] = useState("");
  return (
    <Page>
      <Card title="Machine">
        <p className="mb-3">{machineText[machine]} · 4 vCPU · 8 GB · 20 GB disk</p>
        <div className="flex flex-wrap gap-2">
          <Button tone="go" disabled={machine === "on"} onClick={() => setMachine("on")}>Start / resume</Button>
          <Button disabled={machine !== "on"} onClick={() => setMachine("paused")}>Pause</Button>
          <Button onClick={() => setMachine("on")}>Restart OpenCode</Button>
        </div>
      </Card>
      <Card title="Run a command on the machine (works even if OpenCode is down)"><Terminal prompt="command" /></Card>
      <Card title="Files">
        {["/home", "/home/project", "/var/log"].map((f) => <details key={f}><summary className="min-h-11 cursor-pointer py-3 font-mono text-sm">{f}</summary><p className="pb-2 text-sm text-dim">Sample folder. Open, edit, upload, delete.</p></details>)}
      </Card>
      <Card title="Ports">
        {ports.map((p) => <p key={p} className="py-1 font-mono text-sm">{p}</p>)}
        <div className="mt-2"><Button onClick={() => setConfirm("port")}>Publish a port</Button></div>
      </Card>
      <AllOps ops={instaboxOps} />
      <Card title="Danger"><Button tone="bad" onClick={() => setConfirm("delete")}>Delete machine</Button></Card>
      {confirm === "port" && (
        <Sheet title="Publish port 3000?" onClose={() => setConfirm("")}>
          <p className="mb-3 text-sm">Anyone with the address can reach it. It must have a password.</p>
          <Button tone="go" onClick={() => { setPorts([...ports, "3000  new"]); setConfirm(""); }}>Publish</Button>
        </Sheet>
      )}
      {confirm === "delete" && (
        <Sheet title="Delete the machine?" onClose={() => { setConfirm(""); setName(""); }}>
          <p className="mb-3 text-sm">Everything on it is lost. Type <b>box</b> to confirm.</p>
          <input aria-label="Machine name" value={name} onChange={(e) => setName(e.target.value)} className="mb-3 min-h-11 w-full rounded-lg border border-line bg-bg px-3" />
          <Button tone="bad" disabled={name !== "box"} onClick={() => { setConfirm(""); setName(""); }}>Delete</Button>
        </Sheet>
      )}
    </Page>
  );
}

export function OpenCode() {
  const [plugin, setPlugin] = useState(true);
  const [saving, setSaving] = useState(false);
  return (
    <Page>
      <Card title="Server"><p className="mb-3">OpenCode 1.19.6 · healthy</p><div className="flex flex-wrap gap-2"><Button>Restart</Button><Button>Update</Button></div></Card>
      <Card title="Plug-ins">
        <label className="flex min-h-11 items-center justify-between gap-3">token-proxy<input type="checkbox" checked={plugin} onChange={() => setPlugin(!plugin)} className="size-5 accent-[var(--color-accent)]" /></label>
      </Card>
      <Card title="Commands">{commands.map((c) => <p key={c} className="py-1 font-mono text-sm">{c}</p>)}</Card>
      <Card title="Settings"><p className="mb-3 text-sm text-dim">Change OpenCode's own settings. You are asked to confirm.</p><textarea aria-label="OpenCode settings" rows={6} defaultValue={'{\n  "permission": {\n    "bash": { "*": "allow", "rm *": "ask" }\n  }\n}'} className="mb-3 w-full rounded-lg border border-line bg-bg p-3 font-mono text-xs" /><Button onClick={() => setSaving(true)}>Save…</Button></Card>
      <Card title="Terminal"><Terminal prompt="shell command" /></Card>
      <AllOps ops={openCodeOps} />
      {saving && (
        <Sheet title="Change OpenCode settings?" onClose={() => setSaving(false)}>
          <p className="mb-3 text-sm">OpenCode will use the new settings. (Sample: nothing is saved.)</p>
          <Button tone="go" onClick={() => setSaving(false)}>Yes, change them</Button>
        </Sheet>
      )}
    </Page>
  );
}

export function Settings({ show, lock }: { show: (s: string) => void; lock: () => void }) {
  return (
    <Page>
      <Card title="Notifications">
        {["A task finishes", "A task needs me", "A task fails"].map((n) => <label key={n} className="flex min-h-11 items-center justify-between gap-3">{n}<input type="checkbox" defaultChecked className="size-5 accent-[var(--color-accent)]" /></label>)}
      </Card>
      <Card title="Preview only: see each situation">
        <div className="flex flex-wrap gap-2">
          {["running", "approval", "question", "done", "model-limit", "paused", "waking", "cooldown", "out-of-hours", "unreachable"].map((s) => <Button key={s} onClick={() => show(s)}>{s}</Button>)}
        </div>
      </Card>
      <Button onClick={lock}>Lock the app</Button>
    </Page>
  );
}
