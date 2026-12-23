import { useEffect, useState } from "react";
import { changes, request, server } from "./engine";

export type Row = { label: string; params: Record<string, string> };
/** Where a list comes from on the real server, and how to read it. */
export type Source = { path: string; pick: (answer: any) => Row[] };

const row = (label: unknown, params: Record<string, unknown> = {}): Row => ({ label: String(label), params: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
const list = (a: any): any[] => (Array.isArray(a) ? a : a?.data ?? []);

export const sources = {
  mcp: { path: "/oc/mcp", pick: (a) => Object.entries<any>(a ?? {}).map(([name, v]) => row(`${name}  ${v?.status ?? ""}`, { name })) },
  providers: { path: "/oc/config/providers", pick: (a) => list(a.providers).map((p) => row(p.name ?? p.id, { providerID: p.id })) },
  projects: { path: "/oc/project", pick: (a) => list(a).map((p) => row(p.worktree ?? p.id, { projectID: p.id })) },
  worktrees: { path: "/oc/experimental/worktree", pick: (a) => list(a).map((w) => row(w.directory ?? w, { directory: w.directory ?? w })) },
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
    if (!path || !server.live) return;
    const read = () => request<T>("GET", path.replace("{machine}", server.machine)).then((d) => { setData(d); setError(""); }, (e: Error) => setError(e.message));
    read();
    changes.addEventListener("change", read);
    return () => changes.removeEventListener("change", read);
  }, [path]);
  return { data, error };
}
