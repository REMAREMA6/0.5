import pathlib
def edit(path, old, new, n=1):
    p=pathlib.Path(path); t=p.read_text(); assert old in t, old; p.write_text(t.replace(old,new,n))
S="app/src/"
pathlib.Path(S+"live-data.ts").write_text('''import { useEffect, useState } from "react";
import { request, server } from "./engine";

export type Row = { label: string; params: Record<string, string> };
/** Where a list comes from on the real server, and how to read it. */
export type Source = { path: string; pick: (answer: any) => Row[] };

const row = (label: unknown, params: Record<string, unknown> = {}): Row => ({ label: String(label), params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
const list = (a: any): any[] => (Array.isArray(a) ? a : a?.data ?? []);

export const sources = {
  mcp: { path: "/oc/mcp", pick: (a) => Object.entries<any>(a ?? {}).map(([name, v]) => row(`${name}  ${v?.status ?? ""}`, { name })) },
  providers: { path: "/oc/config/providers", pick: (a) => list(a.providers).map((p) => row(p.name ?? p.id, { providerID: p.id })) },
  projects: { path: "/oc/project", pick: (a) => list(a).map((p) => row(p.worktree ?? p.id, { projectID: p.id })) },
  worktrees: { path: "/oc/experimental/worktree", pick: (a) => list(a).map((w) => row(w.directory ?? w)) },
  approvals: { path: "/oc/api/permission/saved", pick: (a) => list(a).map((p) => row(`${p.action ?? p.permission}: ${p.resource ?? p.pattern ?? ""}`, { id: p.id })) },
  snapshots: { path: "/ib/v1/snapshots", pick: (a) => list(a.snapshots).map((s) => row(s.name ?? s.id, { id: s.id })) },
  ports: { path: "/ib/v1/machines/{machine}/ports", pick: (a) => list(a.ports).map((p) => row(`${p.port}  ${p.name ?? ""}`, { port: p.port })) },
  agents: { path: "/oc/agent", pick: (a) => list(a).filter((x) => !x.hidden).map((x) => row(x.name)) },
  commands: { path: "/oc/command", pick: (a) => list(a).map((x) => row(x.name)) },
  savedMcp: { path: "/oc/config", pick: (a) => Object.keys(a.mcp ?? {}).map((k) => row(k)) },
  savedProviders: { path: "/oc/config", pick: (a) => Object.keys(a.provider ?? {}).map((k) => row(k)) },
  plugins: { path: "/oc/config", pick: (a) => list(a.plugin).map((k) => row(k)) },
  rules: { path: "/oc/config", pick: (a) => list(a.instructions).map((k) => row(k)) },
} satisfies Record<string, Source>;

/** Reads from the real server. In the sample preview it reads nothing. */
export function useLive<T = any>(path?: string) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (path && server.live) request<T>("GET", path.replace("{machine}", server.machine)).then(setData, (e: Error) => setError(e.message));
  }, [path]);
  return { data, error };
}
''')
P=S+"Panels.tsx"
edit(P,'import type { Block } from "./panels";\n','import type { Block } from "./panels";\nimport { server } from "./engine";\nimport { useLive, type Row } from "./live-data";\n')
p=pathlib.Path(P); t=p.read_text(); a=t.index("export function Blocks"); b=t.index("/** A screen with a row")
p.write_text(t[:a]+'''function Rows({ block }: { block: Block }) {
  const { data, error } = useLive(block.from?.path);
  let rows: Row[] | undefined = (block.rows ?? []).map((label) => ({ label, params: {} }));
  if (server.live && block.from) rows = data === undefined ? undefined : block.from.pick(data);
  if (error) return <p role="alert" className="mb-3 break-words text-sm text-bad">{error}</p>;
  if (!rows) return <p className="mb-3 text-sm text-dim">Loading…</p>;
  if (block.from && !rows.length) return <p className="mb-3 text-sm text-dim">Nothing yet.</p>;
  return <>{rows.map((r) => <div key={r.label} className="mb-3 border-b border-line pb-3"><p className="mb-2 break-all font-mono text-sm">{r.label}</p><Actions actions={block.row!} about={r.label} initial={r.params} /></div>)}</>;
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return <>{blocks.map((block) => (
    <Card key={block.title} title={block.title}>
      {block.note && <p className="mb-3 text-sm text-dim">{block.note}</p>}
      {!!block.row?.length && <Rows block={block} />}
      {!!block.actions?.length && <Actions actions={block.actions} />}
    </Card>
  ))}</>;
}

'''+t[b:])
O=S+"ops.tsx"
edit(O,'export function OpSheet({ title, op, onClose }: { title: string; op: string; onClose: () => void }) {','export function OpSheet({ title, op, onClose, initial = {} }: { title: string; op: string; onClose: () => void; initial?: Record<string, string> }) {')
edit(O,'useState<Record<string, string>>({});','useState<Record<string, string>>(initial);')
edit(O,'export function Actions({ actions, about }: { actions: Action[]; about?: string }) {','export function Actions({ actions, about, initial }: { actions: Action[]; about?: string; initial?: Record<string, string> }) {')
edit(O,'<OpSheet title={about','<OpSheet initial={initial} title={about')
N=S+"panels.ts"
edit(N,'import type { Action } from "./ops";\n','import { sources, type Source } from "./live-data";\nimport type { Action } from "./ops";\n')
edit(N,'actions?: Action[] };\nconst b','actions?: Action[]; from?: Source };\nconst live = (from: Source, block: Block): Block => ({ ...block, from });\nconst b')
def wrap(title, key):
    p=pathlib.Path(N); t=p.read_text(); a=t.index(f'b("{title}'); end=t.index("\n",a)
    line=t[a:end].rstrip(",").replace(" (sample)","")
    p.write_text(t[:a]+f"live(sources.{key}, {line}),"+t[end:])
for title,key in [("MCP servers (sample)","mcp"),("Providers (sample)","providers"),("Projects (sample)","projects"),("Worktrees (sample)","worktrees"),("Snapshots (sample)","snapshots"),("Ports (sample)","ports")]: wrap(title,key)
edit(N,'b("Files (sample)", ["/home/project/README.md", "/var/log/syslog"], [["Open", `GET ${M}/files`], ["Edit", `PUT ${M}/files`], ["Download", `GET ${M}/files/content`]], [["Browse a folder", `GET ${M}/files`], ','b("Files", [], [], [["Open", `GET ${M}/files`], ["Edit", `PUT ${M}/files`], ["Download", `GET ${M}/files/content`], ["Browse a folder", `GET ${M}/files`], ')
C=S+"OpenCode.tsx"
edit(C,'import { opencodePanels } from "./panels";\n','import { opencodePanels } from "./panels";\nimport { server } from "./engine";\nimport { sources, useLive, type Source } from "./live-data";\n')
edit(C,'note, at }: { title: string; items: string[]; schema: Schema; note?: string; at: string }) {','note, at, from }: { title: string; items: string[]; schema: Schema; note?: string; at: string; from?: Source }) {\n  const { data } = useLive(from?.path);\n  const shown = server.live && from ? (data === undefined ? [] : from.pick(data).map((r) => r.label)) : items;')
edit(C,'{items.map((i) =>','{shown.map((i) =>')
for at,key in [('"agent" title="Agents"',"agents"),('"mcp" title="Saved MCP settings"',"savedMcp"),('"provider" title="Provider settings"',"savedProviders"),('"command" title="Commands"',"commands"),('"plugin" title="Plug-ins"',"plugins"),('"instructions" title="Rules (instructions)"',"rules")]:
    edit(C,"at="+at,"from={sources."+key+"} at="+at)
p=pathlib.Path(C); t=p.read_text(); a=t.index('<Card title="Saved approvals (sample)">'); b=t.index('</Card></>',a)+len('</Card>')
p.write_text(t[:a]+'<Blocks blocks={[{ title: "Saved approvals", from: sources.approvals, row: [["Forget", "DELETE /api/permission/saved/{id}"]], actions: [["All saved", "GET /api/permission/saved"]] }]} />'+t[b:])
I=S+"InstaBox.tsx"
edit(I,'import { run } from "./engine";\n','import { run, server } from "./engine";\nimport { useLive } from "./live-data";\n')
edit(I,'  const M = "/v1/machines/{id}";\n','''  const M = "/v1/machines/{id}";
  const { data: box } = useLive(server.live ? "/ib/v1/machines/{machine}" : undefined);
  const boxName: string = box?.name ?? "box";
  const size = box?.spec ? `${box.spec.vcpus} vCPU · ${box.spec.memMiB / 1024} GB · ${box.spec.persistentDiskGiB} GB disk` : server.live ? "" : "4 vCPU · 8 GB · 20 GB disk";
''')
edit(I,'<Card title="Machine (sample)">','<Card title={server.live ? boxName : "Machine (sample)"}>')
edit(I,'{machineText[machine]} · 4 vCPU · 8 GB · 20 GB disk','{machineText[machine]}{size && ` · ${size}`}')
edit(I,'Type <b>box</b> to confirm.','Type <b>{boxName}</b> to confirm.')
edit(I,'name !== "box"','name !== boxName')
