import { useState } from "react";
import { agents, commands } from "./data";
import { Actions, configSchema, opencodeOps } from "./ops";
import { opencodePanels } from "./panels";
import { Blocks, Tabs } from "./Panels";
import { SchemaForm, type Schema } from "./SchemaForm";
import { Button, Card, inputClass, Sheet, toast } from "./ui";

const settings = configSchema.properties!;

/** Edit one part of OpenCode's settings, then confirm. */
function Editor({ title, schema, onClose, named }: { title: string; schema: Schema; onClose: () => void; named?: boolean }) {
  const [value, setValue] = useState<unknown>(undefined);
  const [name, setName] = useState("");
  return (
    <Sheet title={title} onClose={onClose}>
      {named && <label className="mb-2 block text-sm">name<input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></label>}
      <div className="mb-3"><SchemaForm schema={schema} value={value} onChange={setValue} name={title} /></div>
      <Button tone="go" disabled={named && !name} onClick={() => { toast("Sample, nothing saved. Would call PATCH /config"); onClose(); }}>Save</Button>
    </Sheet>
  );
}

function Entries({ title, items, schema, note }: { title: string; items: string[]; schema: Schema; note?: string }) {
  const [open, setOpen] = useState<{ title: string; named: boolean } | null>(null);
  return (
    <Card title={title}>
      {note && <p className="mb-3 text-sm text-dim">{note}</p>}
      {items.map((i) => <div key={i} className="flex min-h-11 items-center justify-between gap-3 border-b border-line py-1"><span className="font-mono text-sm">{i}</span><Button onClick={() => setOpen({ title: `Edit ${i}`, named: false })}>Edit</Button></div>)}
      <div className="mt-3"><Button onClick={() => setOpen({ title: `New in ${title}`, named: true })}>Add</Button></div>
      {open && <Editor title={open.title} named={open.named} schema={schema} onClose={() => setOpen(null)} />}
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
      {open && <Editor title={open} schema={settings[open]} onClose={() => setOpen("")} />}
    </Card>
  );
}

export function OpenCode() {
  const blocks = (n: string) => <Blocks blocks={opencodePanels[n]} />;
  return (
    <Tabs ops={opencodeOps} sections={{
      "Server": blocks("Server"),
      "Agents": <Entries title="Agents" items={agents.map((a) => a.id)} schema={settings.agent.additionalProperties!} />,
      "MCP servers": <>{blocks("MCP servers")}<Entries title="Saved MCP settings" items={[]} schema={settings.mcp.additionalProperties!} note="Saved servers come back after a restart." /></>,
      "Providers": <>{blocks("Providers")}<Entries title="Provider settings" items={["opencode"]} schema={settings.provider.additionalProperties!} />
        <Card title="Default models">{["model", "small_model", "default_agent"].map((k) => <label key={k} className="mb-2 block text-sm">{k}<DefaultField k={k} /></label>)}</Card></>,
      "Permissions": <><Entries title="Permission rules" items={["all chats"]} schema={settings.permission} note="Allow, ask or deny for each tool." />
        <Card title="Saved approvals (sample)"><p className="mb-2 font-mono text-sm">bash: npm test</p><Actions actions={[["Forget", "DELETE /api/permission/saved/{id}"], ["All saved", "GET /api/permission/saved"]]} /></Card></>,
      "Commands and more": <>
        <Entries title="Commands" items={commands} schema={settings.command.additionalProperties!} />
        <Entries title="Skills" items={["folders and links"]} schema={settings.skills} />
        <Entries title="Plug-ins" items={["token-proxy"]} schema={settings.plugin} />
        <Entries title="Rules (instructions)" items={["AGENTS.md"]} schema={settings.instructions} />
        <Card title="See what is loaded"><Actions actions={[["Skills", "GET /skill"], ["Commands", "GET /command"], ["Agents", "GET /agent"]]} /></Card></>,
      "All settings": <AllSettings />,
      "Project": blocks("Project"),
    }} />
  );
}

function DefaultField({ k }: { k: string }) {
  const [v, setV] = useState("");
  return <span className="flex gap-2"><input aria-label={k} className={inputClass} value={v} onChange={(e) => setV(e.target.value)} /><Button onClick={() => toast("Sample, nothing saved. Would call PATCH /config")}>Save</Button></span>;
}
