import { useState } from "react";
import { removeSaved, run } from "./engine";
import { changed } from "./changed";
import { agents, commands } from "./data";
import { Actions, configSchema, opencodeOps } from "./ops";
import { opencodePanels } from "./panels";
import { server } from "./engine";
import { sources, useLive, type Source } from "./live-data";
import { Blocks, Tabs } from "./Panels";
import { SchemaForm, type Schema } from "./SchemaForm";
import { Button, Card, inputClass, Sheet, toast } from "./ui";
import { label, plainly } from "./words";

type Config = Record<string, any>;
/** The settings saved on the server, read when a form opens. */
function useConfig() {
  const { data, error } = useLive<Config>("/oc/config");
  return { config: data ?? (server.live ? undefined : {}), error };
}
const save = (body: unknown) => run("PATCH /global/config", {}, body).then((a) => a !== null && toast("Saved"), (e) => toast(plainly(e.message)));

const settings = configSchema.properties!;

/** Edit one part of OpenCode's settings, then confirm. */
function Editor({ title, schema, onClose, named, patch, pick }: { title: string; schema: Schema; onClose: () => void; named?: boolean; patch: (name: string, value: unknown) => unknown; pick: (config: Config) => unknown }) {
  const { config, error } = useConfig();
  return (
    <Sheet title={title} onClose={onClose}>
      {error && <p role="alert" className="break-words text-sm text-bad">{plainly(error)}</p>}
      {!error && !config && <p className="text-sm text-dim">Loading\u2026</p>}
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
      {named && <label className="mb-2 block text-sm">Name<input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></label>}
      {!named && before === undefined && <p className="mb-2 text-sm text-dim">Nothing saved for this yet, so OpenCode uses its own default.</p>}
      <div className="mb-3"><SchemaForm schema={schema} value={value} onChange={setValue} name={title} /></div>
      <Button primary tone="go" disabled={named && !name} onClick={submit}>Save</Button>
    </>
  );
}

function Entries({ title, add, items, schema, note, at, from }: { add: string; title: string; items: string[]; schema: Schema; note?: string; at: string; from?: Source }) {
  const { data } = useLive(from?.path);
  const shown = server.live && from ? (data === undefined ? [] : from.pick(data).map((r) => r.label)) : items;
  const [open, setOpen] = useState<{ title: string; named: boolean; item: string } | null>(null);
  const keyed = ["agent", "command", "mcp", "provider"].includes(at);
  const { config } = useConfig();
  const [removing, setRemoving] = useState("");
  // Only what is written in the settings can be taken out, so built-in entries get no button.
  const saved = (item: string) => (keyed ? !!config?.[at]?.[item] : Array.isArray(config?.[at]) && config[at].includes(item));
  const remove = () => removeSaved(at, removing).then(() => toast("Removed"), (e) => toast(plainly(e.message))).finally(() => setRemoving(""));
  return (
    <Card title={title}>
      {note && <p className="mb-3 text-sm text-dim">{note}</p>}
      {shown.map((i) => <div key={i} className="flex min-h-11 items-center justify-between gap-3 border-b border-line py-1"><span className="min-w-0 flex-1 break-all font-mono text-sm">{i}</span><Button onClick={() => setOpen({ title: `Edit ${i}`, named: false, item: i.replace(/^\//, "") })}>Edit</Button>{saved(i) && <Button tone="bad" onClick={() => setRemoving(i)}>Remove</Button>}</div>)}
      {removing && (
        <Sheet title={`Remove ${removing}`} onClose={() => setRemoving("")}>
          <p className="mb-2 text-sm text-bad">This takes it out of the saved settings. It cannot be undone.</p>
          <Button primary tone="bad" onClick={remove}>Remove it</Button>
        </Sheet>
      )}
      <div className="mt-3"><Button onClick={() => setOpen({ title: add, named: keyed, item: "" })}>{add}</Button></div>
      {open && <Editor title={open.title} named={open.named} schema={schema} onClose={() => setOpen(null)}
        pick={(c) => (keyed ? (open.named ? undefined : c[at]?.[open.item]) : c[at])}
        patch={(name, value) => (keyed ? { [at]: { [name || open.item]: value } } : { [at]: value })} />}
    </Card>
  );
}

function AllSettings() {
  const [find, setFind] = useState("");
  const [open, setOpen] = useState("");
  const keys = Object.keys(settings).filter((k) => `${k} ${label(k)}`.toLowerCase().includes(find.toLowerCase()));
  return (
    <Card title={`All ${Object.keys(settings).length} settings`}>
      <label className="block text-sm">Search<input aria-label="Search settings" className={inputClass} value={find} onChange={(e) => setFind(e.target.value)} /></label>
      <div className="mt-2 grid gap-1">{keys.map((k) => <button key={k} className="min-h-11 border-b border-line text-left text-sm" onClick={() => setOpen(k)}>{label(k)}</button>)}</div>
      {open && <Editor title={label(open)} schema={settings[open]} onClose={() => setOpen("")} pick={(c) => c[open]} patch={(_, value) => ({ [open]: value })} />}
    </Card>
  );
}

export function OpenCode() {
  const blocks = (n: string) => <Blocks blocks={opencodePanels[n]} />;
  return (
    <Tabs ops={opencodeOps} sections={{
      "Server": blocks("Server"),
      "Agents": <Entries from={sources.agents} at="agent" title="Agents" add="Add agent" items={agents.map((a) => a.id)} schema={settings.agent.additionalProperties!} />,
      "MCP servers": <>{blocks("MCP servers")}<Entries from={sources.savedMcp} at="mcp" title="Saved MCP settings" add="Add MCP setting" items={[]} schema={settings.mcp.additionalProperties!} note="Saved servers come back after a restart." /></>,
      "Providers": <>{blocks("Providers")}<Entries from={sources.savedProviders} at="provider" title="Provider settings" add="Add provider setting" items={["opencode"]} schema={settings.provider.additionalProperties!} />
        <Card title="Default models">{["model", "small_model", "default_agent"].map((k) => <label key={k} className="mb-2 block text-sm">{label(k)}<DefaultField k={k} /></label>)}</Card></>,
      "Permissions": <><Entries at="permission" title="Permission rules" add="Add permission rule" items={["all chats"]} schema={settings.permission} note="Allow, ask or deny for each tool." />
        <Blocks blocks={[{ title: "Saved approvals", from: sources.approvals, row: [["Forget approval", "DELETE /api/permission/saved/{id}"]], actions: [["Show saved approvals", "GET /api/permission/saved"]] }]} /></>,
      "Commands and more": <>
        <Entries from={sources.commands} at="command" title="Commands" add="Add command" items={commands} schema={settings.command.additionalProperties!} />
        <Entries at="skills" title="Skills" add="Add skill source" items={["folders and links"]} schema={settings.skills} />
        <Entries from={sources.plugins} at="plugin" title="Plug-ins" add="Add plug-in" items={["token-proxy"]} schema={settings.plugin} />
        <Entries from={sources.rules} at="instructions" title="Rules (instructions)" add="Add instruction file" items={["AGENTS.md"]} schema={settings.instructions} />
        <Card title="See what is loaded"><Actions actions={[["Show loaded skills", "GET /skill"], ["Show loaded commands", "GET /command"], ["Show loaded agents", "GET /agent"]]} /></Card></>,
      "All settings": <AllSettings />,
      "Project": blocks("Project"),
    }} />
  );
}

function DefaultField({ k }: { k: string }) {
  const [typed, setV] = useState<string>();
  const { config } = useConfig();
  const { data: providers } = useLive<{ providers: { id: string; name: string; models: Record<string, { name: string }> }[] }>(k === "default_agent" ? undefined : "/oc/config/providers");
  const { data: agents } = useLive<{ name: string; hidden?: boolean; mode: string }[]>(k === "default_agent" ? "/oc/agent" : undefined);
  const v: string = typed ?? config?.[k] ?? "";
  const options = k === "default_agent"
    ? (agents ?? []).filter((a) => !a.hidden && a.mode !== "subagent").map((a) => [a.name, a.name])
    : (providers?.providers ?? []).flatMap((p) => Object.entries(p.models).map(([id, m]) => [`${p.id}/${id}`, `${p.name}: ${m.name}`]));
  return (
    <span className="flex gap-2">
      <select aria-label={label(k)} className={inputClass} value={v} onChange={(e) => setV(e.target.value)}>
        <option value="">Not set</option>
        {v && !options.some(([id]) => id === v) && <option value={v}>{v}</option>}
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select>
      <Button onClick={() => (v ? save({ [k]: v }) : toast("Choose one first"))}>Save</Button>
    </span>
  );
}
