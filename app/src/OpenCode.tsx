import { useState } from "react";
import { run } from "./engine";
import { agents, commands } from "./data";
import { Actions, configSchema, opencodeOps } from "./ops";
import { opencodePanels } from "./panels";
import { server } from "./engine";
import { sources, useLive, type Source } from "./live-data";
import { Blocks, Tabs } from "./Panels";
import { SchemaForm, type Schema } from "./SchemaForm";
import { Button, Card, inputClass, Sheet, toast } from "./ui";

const save = (body: unknown) => run("PATCH /config", {}, body).then((a) => a !== null && toast("Saved"), (e) => toast(e.message));

const settings = configSchema.properties!;

/** Edit one part of OpenCode's settings, then confirm. */
function Editor({ title, schema, onClose, named, patch }: { title: string; schema: Schema; onClose: () => void; named?: boolean; patch: (name: string, value: unknown) => unknown }) {
  const [value, setValue] = useState<unknown>(undefined);
  const [name, setName] = useState("");
  return (
    <Sheet title={title} onClose={onClose}>
      {named && <label className="mb-2 block text-sm">name<input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></label>}
      <div className="mb-3"><SchemaForm schema={schema} value={value} onChange={setValue} name={title} /></div>
      <Button tone="go" disabled={named && !name} onClick={() => { save(patch(named ? name : "", value)); onClose(); }}>Save</Button>
    </Sheet>
  );
}

function Entries({ title, items, schema, note, at, from }: { title: string; items: string[]; schema: Schema; note?: string; at: string; from?: Source }) {
  const { data } = useLive(from?.path);
  const shown = server.live && from ? (data === undefined ? [] : from.pick(data).map((r) => r.label)) : items;
  const [open, setOpen] = useState<{ title: string; named: boolean; item: string } | null>(null);
  return (
    <Card title={title}>
      {note && <p className="mb-3 text-sm text-dim">{note}</p>}
      {shown.map((i) => <div key={i} className="flex min-h-11 items-center justify-between gap-3 border-b border-line py-1"><span className="font-mono text-sm">{i}</span><Button onClick={() => setOpen({ title: `Edit ${i}`, named: false, item: i.replace(/^\//, "") })}>Edit</Button></div>)}
      <div className="mt-3"><Button onClick={() => setOpen({ title: `New in ${title}`, named: true, item: "" })}>Add</Button></div>
      {open && <Editor title={open.title} named={open.named} schema={schema} onClose={() => setOpen(null)}
        patch={(name, value) => (["agent", "command", "mcp", "provider"].includes(at) ? { [at]: { [name || open.item]: value } } : { [at]: value })} />}
    </Card>
  );
}

function AllSettings() {
  const [find, setFind] = useState("");
  const [open, setOpen] = useState("");
  const keys = Object.keys(settings).filter((k) => k.toLowerCase().includes(find.toLowerCase()));
  return (
    <Card title={`All ${Object.keys(settings).length} settings`}>
      <input aria-label="Search settings" className={inputClass} placeholder="Search settings" value={find} onChange={(e) => setFind(e.target.value)} />
      <div className="mt-2 grid gap-1">{keys.map((k) => <button key={k} className="min-h-11 border-b border-line text-left font-mono text-sm" onClick={() => setOpen(k)}>{k}</button>)}</div>
      {open && <Editor title={open} schema={settings[open]} onClose={() => setOpen("")} patch={(_, value) => ({ [open]: value })} />}
    </Card>
  );
}

export function OpenCode() {
  const blocks = (n: string) => <Blocks blocks={opencodePanels[n]} />;
  return (
    <Tabs ops={opencodeOps} sections={{
      "Server": blocks("Server"),
      "Agents": <Entries from={sources.agents} at="agent" title="Agents" items={agents.map((a) => a.id)} schema={settings.agent.additionalProperties!} />,
      "MCP servers": <>{blocks("MCP servers")}<Entries from={sources.savedMcp} at="mcp" title="Saved MCP settings" items={[]} schema={settings.mcp.additionalProperties!} note="Saved servers come back after a restart." /></>,
      "Providers": <>{blocks("Providers")}<Entries from={sources.savedProviders} at="provider" title="Provider settings" items={["opencode"]} schema={settings.provider.additionalProperties!} />
        <Card title="Default models">{["model", "small_model", "default_agent"].map((k) => <label key={k} className="mb-2 block text-sm">{k}<DefaultField k={k} /></label>)}</Card></>,
      "Permissions": <><Entries at="permission" title="Permission rules" items={["all chats"]} schema={settings.permission} note="Allow, ask or deny for each tool." />
        <Blocks blocks={[{ title: "Saved approvals", from: sources.approvals, row: [["Forget", "DELETE /api/permission/saved/{id}"]], actions: [["All saved", "GET /api/permission/saved"]] }]} /></>,
      "Commands and more": <>
        <Entries from={sources.commands} at="command" title="Commands" items={commands} schema={settings.command.additionalProperties!} />
        <Entries at="skills" title="Skills" items={["folders and links"]} schema={settings.skills} />
        <Entries from={sources.plugins} at="plugin" title="Plug-ins" items={["token-proxy"]} schema={settings.plugin} />
        <Entries from={sources.rules} at="instructions" title="Rules (instructions)" items={["AGENTS.md"]} schema={settings.instructions} />
        <Card title="See what is loaded"><Actions actions={[["Skills", "GET /skill"], ["Commands", "GET /command"], ["Agents", "GET /agent"]]} /></Card></>,
      "All settings": <AllSettings />,
      "Project": blocks("Project"),
    }} />
  );
}

function DefaultField({ k }: { k: string }) {
  const [v, setV] = useState("");
  return <span className="flex gap-2"><input aria-label={k} className={inputClass} value={v} onChange={(e) => setV(e.target.value)} /><Button onClick={() => (v ? save({ [k]: v }) : toast("Type a value first"))}>Save</Button></span>;
}
