// Talks to the real server through the gateway. Without a gateway (the preview file) the app stays on sample data.
import { toast } from "./ui";

export const server = { live: false, machine: "" };

export async function request<T = unknown>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const r = await fetch("/api" + path, { method, signal: method === "GET" ? AbortSignal.timeout(20000) : undefined, headers: body === undefined ? headers : { "content-type": "application/json", ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${text.slice(0, 300)}`);
  try { return JSON.parse(text) as T; } catch { return text as T; }
}
export const oc = <T = unknown>(method: string, path: string, body?: unknown) => request<T>(method, "/oc" + path, body);

/** Told after anything changes, so lists on screen read again. */
export const changes = new EventTarget();

/** One file on the machine: reads it, or replaces it when text is given. A file that is not there reads as empty. */
export async function file(path: string, text?: string): Promise<string> {
  const write = text !== undefined;
  const r = await fetch(`/api/ib/v1/machines/${server.machine}/files${write ? "" : "/content"}?path=${encodeURIComponent(path)}`, write ? { method: "PUT", headers: { "content-type": "application/octet-stream" }, body: text } : {});
  const answer = await r.text();
  if (!write && r.status === 404) return "";
  if (!r.ok) throw new Error(`${r.status} ${answer.slice(0, 300)}`);
  return answer;
}

/** Runs one operation from the lists. Returns the answer as text, or nothing in sample mode. */
export async function run(op: string, params: Record<string, string> = {}, body?: unknown): Promise<string | null> {
  if (!server.live) { toast(`Sample, nothing sent. Would call ${op}`); return null; }
  const [method, template] = op.split(" ");
  const instabox = template.startsWith("/v1/");
  const used = new Set<string>();
  const path = template.replace(/\{(\w+)\}/g, (_, name) => {
    used.add(name);
    const value = params[name] || (name === "id" && template.startsWith("/v1/machines/") ? server.machine : "");
    if (!value) throw new Error(`Fill in ${name}`);
    return encodeURIComponent(value);
  });
  const query = new URLSearchParams(Object.entries(params).filter(([k, v]) => v && !used.has(k))).toString();
  const headers: Record<string, string> = method === "DELETE" && /^\/v1\/machines\/\{id\}$/.test(template) ? { "x-confirm-delete": server.machine } : {};
  const answer = await request(method, (instabox ? "/ib" : "/oc") + path + (query ? "?" + query : ""), body, headers);
  if (method !== "GET") changes.dispatchEvent(new Event("change"));
  return typeof answer === "string" ? answer || "Done" : JSON.stringify(answer, null, 2);
}
