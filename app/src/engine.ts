// Talks to the real server through the gateway. Without a gateway (the preview file) the app stays on sample data.
import { toast } from "./ui";

export const server = { live: false, machine: "" };

/** Which agent the chat talks to. Both answer in the same shapes. */
export type Engine = "opencode" | "perch";
const kept = () => { try { return localStorage.getItem("engine") === "perch" ? "perch" : "opencode"; } catch { return "opencode"; } };
export const engine = { name: kept() as Engine, get base() { return this.name === "perch" ? "/pc" : "/tm"; } };

let sending = 0;
/** How many changes are on their way now. */
export const onTheWay = () => sending;
/** Tells the screen how many changes are on their way. */
const count = (by: number) => { sending += by; dispatchEvent(new CustomEvent("sending", { detail: sending })); };

export async function request<T = unknown>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  if (method !== "GET") count(1);
  try { return await ask<T>(method, path, body, headers); } finally { if (method !== "GET") count(-1); }
}
async function ask<T>(method: string, path: string, body: unknown, headers: Record<string, string>): Promise<T> {
  const r = await fetch("/api" + path, { method, signal: method === "GET" ? AbortSignal.timeout(20000) : undefined, headers: body === undefined ? headers : { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${text.slice(0, 300)}`);
  try { return JSON.parse(text) as T; } catch { return text as T; }
}
export const oc = <T = unknown>(method: string, path: string, body?: unknown) => request<T>(method, engine.base + path, body);

/** Told after anything changes, so lists on screen read again. */
export const changes = new EventTarget();

/** One file on the machine: reads it, or replaces it when text is given. A file that is not there reads as empty. */
export async function file(path: string, text?: string | Blob): Promise<string> {
  const write = text !== undefined;
  const r = await fetch(`/api/ib/v1/machines/${server.machine}/files${write ? "" : "/content"}?path=${encodeURIComponent(path)}`, write ? { method: "PUT", headers: { "content-type": "application/octet-stream" }, body: text } : {});
  const answer = await r.text();
  if (!write && r.status === 404) return "";
  if (!r.ok) throw new Error(`${r.status} ${answer.slice(0, 300)}`);
  return answer;
}

export async function exists(path: string): Promise<boolean> {
  const r = await fetch(`/api/ib/v1/machines/${server.machine}/files?path=${encodeURIComponent(path)}`);
  if (r.status !== 404 && !r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.ok;
}

/** OpenCode can add to its saved settings but not take away, so the file is changed directly. */
export async function removeSaved(key: string, item: string) {
  const { config: folder } = await request<{ config: string }>("GET", "/oc/path");
  for (const name of ["opencode.jsonc", "opencode.json", "config.json"]) {
    const text = await file(`${folder}/${name}`);
    if (!text) continue;
    let saved: any;
    try { saved = JSON.parse(text); } catch { throw new Error(`${name} has comments. Edit it under InstaBox, Files.`); }
    const part = saved[key];
    if (Array.isArray(part) ? !part.includes(item) : !part || !(item in part)) throw new Error(`${item} is not in ${name}, so it is set somewhere else`);
    if (Array.isArray(part)) saved[key] = part.filter((x) => x !== item); else delete part[item];
    // Written without $schema, then saved through OpenCode, which puts it back and reads the whole file again.
    const { $schema = "https://opencode.ai/config.json", ...rest } = saved;
    await file(`${folder}/${name}`, JSON.stringify(rest, null, 2));
    await request("PATCH", "/oc/global/config", { $schema });
    changes.dispatchEvent(new Event("change"));
    return;
  }
  throw new Error("No settings file found");
}

/** Runs one operation from the lists. Returns the answer as text, or nothing in sample mode. */
export async function run(op: string, params: Record<string, string> = {}, body?: unknown): Promise<string | null> {
  if (!server.live) { toast(`Sample, nothing sent. Would call ${op}`); return null; }
  const [method, template] = op.split(" ");
  const instabox = template.startsWith("/v1/");
  const used = new Set<string>();
  if (template.startsWith("/v1/orgs/{id}") && !params.id) {
    const { orgs } = await request<{ orgs: { id: string }[] }>("GET", "/ib/v1/orgs");
    params = { ...params, id: orgs[0]?.id ?? "" };
  }
  const path = template.replace(/\*$/, "{path}").replace(/\{(\w+)\}/g, (_, name) => {
    used.add(name);
    const value = params[name] || (name === "id" && template.startsWith("/v1/machines/") ? server.machine : "");
    if (!value) throw new Error(`Fill in ${name}`);
    return template.endsWith("*") && name === "path" ? value.split("/").map(encodeURIComponent).join("/") : encodeURIComponent(value);
  });
  const query = new URLSearchParams(Object.entries(params).filter(([k, v]) => v && !used.has(k))).toString();
  const headers: Record<string, string> = method === "DELETE" && /^\/v1\/machines\/\{id\}$/.test(template) ? { "x-confirm-delete": server.machine } : {};
  const answer = await request(method, (instabox ? "/ib" : "/oc") + path + (query ? "?" + query : ""), body, headers);
  if (method !== "GET") changes.dispatchEvent(new Event("change"));
  return typeof answer === "string" ? answer || "Done" : JSON.stringify(answer, null, 2);
}
