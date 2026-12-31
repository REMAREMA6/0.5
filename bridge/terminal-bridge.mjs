// Runs on the machine. Talks to the same OpenCode background service the terminal uses and answers the app
// in the shapes the chat screen already reads. Nothing here names a version or a path: the service is started
// the way typing "opencode" would find it, and its address is read from the file it writes.
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";

const HOME = homedir();
const STATE = process.env.SERVICE_FILE || join(process.env.XDG_STATE_HOME || join(HOME, ".local", "state"), "opencode", "service.json");
const START = process.env.SERVICE_START || "opencode service start";
const service = () => { try { return JSON.parse(readFileSync(STATE, "utf8")); } catch { return {}; } };
const auth = (s) => ({ authorization: "Basic " + Buffer.from("opencode:" + (s.password ?? "")).toString("base64") });
const failed = (status, message) => Object.assign(new Error(message), { status });

let starting = null;
// An interactive shell, so the same settings, keys and program are picked up as in the terminal.
const startService = () => (starting ??= new Promise((done) => execFile("bash", ["-ic", START], { cwd: HOME, timeout: 60000 }, () => { starting = null; done(); })));

async function api(method, path, body, again = true) {
  const s = service();
  let r;
  try {
    r = await fetch(s.url + path, { method, headers: { ...auth(s), ...(body ? { "content-type": "application/json" } : {}) }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  } catch (e) {
    if (!again || e.name === "TimeoutError") throw failed(502, "OpenCode is not answering");
    await startService();
    return api(method, path, body, false);
  }
  const text = await r.text();
  if (!r.ok) { let m = text; try { m = JSON.parse(text).message ?? text; } catch {} throw failed(r.status, String(m).slice(0, 300)); }
  return text ? JSON.parse(text) : null;
}
const data = async (...a) => (await api(...a))?.data;

const errorOf = (e) => e && (/abort|interrupt/i.test(e.type ?? "") ? { name: "MessageAbortedError" } : { name: "ProviderError", data: { message: e.message ?? e.type } });
const textOf = (content) => (content ?? []).map((c) => c.text ?? c.uri ?? "").join("\n").slice(0, 20000);
const STATUS = { streaming: "pending", pending: "pending", running: "running", completed: "completed", error: "error" };

function message(m) {
  if (m.type === "user") return { info: { id: m.id, role: "user" }, parts: [...(m.text ? [{ id: m.id + "-text", type: "text", text: m.text }] : []), ...(m.files ?? []).map((f, i) => ({ id: `${m.id}-file-${i}`, type: "file", filename: f.name, mime: f.mime, url: f.data ? `data:${f.mime};base64,${f.data}` : f.uri }))] };
  if (m.type !== "assistant") return null;
  const seen = { text: 0, reasoning: 0 };
  const parts = (m.content ?? []).map((c) => {
    if (c.type === "tool") {
      const s = c.state ?? {};
      return { id: `${m.id}-${c.id}`, type: "tool", tool: c.name, state: { status: STATUS[s.status] ?? "running", title: s.input?.description ?? s.input?.command, input: s.input, output: textOf(s.content) || undefined, error: s.error?.message } };
    }
    return { id: `${m.id}-${c.type}-${seen[c.type]++}`, type: c.type, text: c.text };
  });
  return { info: { id: m.id, role: "assistant", ...(m.error ? { error: errorOf(m.error) } : {}) }, parts };
}

const active = async () => Object.keys((await data("GET", "/api/session/active")) ?? {});
const asks = async (kind) => (await Promise.all((await active()).map((id) => data("GET", `/api/session/${id}/${kind}`)))).flat().filter(Boolean);
const forms = new Map();

async function route(method, path, query, body) {
  const [, a, b, c] = path.split("/");
  if (method === "GET" && (path === "/health" || path === "/global/health")) return { healthy: true, ...(await api("GET", "/api/health")) };
  if (method === "GET" && path === "/session") return (await data("GET", "/api/session?limit=100&order=desc")).filter((s) => !s.parentID).map((s) => ({ id: s.id, title: s.title || "New chat" }));
  if (method === "POST" && path === "/session") { const s = await data("POST", "/api/session", { location: { directory: HOME } }); return { id: s.id, title: s.title || "New chat" }; }
  if (method === "GET" && path === "/session/status") return Object.fromEntries((await active()).map((id) => [id, { type: "busy" }]));
  if (a === "session" && b && !c && method === "DELETE") { await api("DELETE", `/api/session/${b}`); return true; }
  if (a === "session" && b && !c && method === "PATCH") { await api("PATCH", `/api/session/${b}`, { title: body.title }); return { id: b, title: body.title }; }
  if (a === "session" && c === "message" && method === "GET") {
    const wanted = +query.get("limit") || Infinity;
    const out = [];
    let cursor = "";
    do {
      const page = await api("GET", `/api/session/${b}/message?limit=100` + (cursor ? `&cursor=${encodeURIComponent(cursor)}` : "&order=desc"));
      out.push(...page.data.map(message).filter(Boolean));
      cursor = page.data.length ? page.cursor?.next : "";
    } while (cursor && out.length < wanted);
    return out.slice(0, wanted).reverse();
  }
  if (a === "session" && c === "prompt_async" && method === "POST") {
    const parts = Array.isArray(body.parts) ? body.parts : [];
    if (!parts.length) throw failed(400, "Nothing to send");
    if (body.model) await api("POST", `/api/session/${b}/model`, { model: { providerID: body.model.providerID, id: body.model.modelID, ...(body.variant ? { variant: body.variant } : {}) } });
    if (body.agent) await api("POST", `/api/session/${b}/agent`, { agent: body.agent });
    const files = parts.filter((p) => p.type === "file").map((p) => ({ uri: p.url, name: p.filename }));
    await api("POST", `/api/session/${b}/prompt`, { text: parts.filter((p) => p.type === "text").map((p) => p.text).join("\n\n"), ...(files.length ? { files } : {}) });
    return true;
  }
  if (a === "session" && c === "abort" && method === "POST") { await api("POST", `/api/session/${b}/interrupt`); return true; }
  if (method === "GET" && path === "/permission") return (await asks("permission")).map((p) => { forms.set(p.id, p.sessionID); return { id: p.id, sessionID: p.sessionID, permission: p.action === "shell" ? "bash" : p.action, patterns: p.resources }; });
  if (a === "permission" && c === "reply" && method === "POST") { await api("POST", `/api/session/${forms.get(b)}/permission/${b}/reply`, { decision: body.reply }); return true; }
  if (method === "GET" && path === "/question") return (await asks("form")).map((f) => {
    forms.set(f.id, f);
    return { id: f.id, sessionID: f.sessionID, questions: f.fields.filter((x) => !x.hidden && x.type !== "external").map((x) => ({ question: x.description || x.title || f.title, options: x.type === "boolean" ? [{ label: "Yes" }, { label: "No" }] : (x.options ?? []).map((o) => ({ label: o.label })) })) };
  });
  if (a === "question" && b) {
    const f = forms.get(b);
    if (!f) throw failed(404, "That question is gone");
    const at = `/api/session/${f.sessionID}/form/${b}`;
    if (c === "reject") await api("DELETE", at);
    else {
      const fields = f.fields.filter((x) => !x.hidden && x.type !== "external");
      const answer = Object.fromEntries(fields.map((x, i) => {
        const picked = (body.answers?.[i] ?? []).map((label) => x.options?.find((o) => o.label === label)?.value ?? label);
        return [x.key, x.type === "multiselect" ? picked : x.type === "boolean" ? picked[0] === "Yes" : x.type === "number" || x.type === "integer" ? Number(picked[0]) : picked[0]];
      }));
      await api("POST", at + "/reply", { answer });
    }
    return true;
  }
  const here = "?location%5Bdirectory%5D=" + encodeURIComponent(HOME);
  if (method === "GET" && path === "/agent") return (await data("GET", "/api/agent" + here)).map((x) => ({ name: x.id, mode: x.mode, hidden: x.hidden }));
  if (method === "GET" && path === "/config/providers") {
    const [models, providers] = await Promise.all([data("GET", "/api/model" + here), data("GET", "/api/provider" + here)]);
    const out = new Map(providers.map((p) => [p.id, { id: p.id, name: p.name || p.id, models: {} }]));
    for (const m of models) {
      if (m.enabled === false) continue;
      if (!out.has(m.providerID)) out.set(m.providerID, { id: m.providerID, name: m.providerID, models: {} });
      out.get(m.providerID).models[m.id] = { name: m.name, variants: Object.fromEntries((m.variants ?? []).map((v) => [v.id, {}])) };
    }
    return { providers: [...out.values()].filter((p) => Object.keys(p.models).length) };
  }
  throw failed(404, "Not available through this server");
}

/** Turns one thing the service says into what the chat screen listens for. */
export function events(e) {
  const d = e.data ?? {}, sessionID = d.sessionID, messageID = d.assistantMessageID;
  const say = (type, properties = {}) => ({ type, properties: { sessionID, ...properties } });
  const part = (id, rest) => say("message.part.updated", { part: { id: `${messageID}-${id}`, messageID, sessionID, ...rest } });
  const type = e.type ?? "";
  if (type === "session.execution.started") return [say("session.status", { status: { type: "busy" } })];
  if (/^session\.execution\./.test(type)) return [say("session.status", { status: { type: "idle" } }), say("session.idle")];
  if (type === "session.step.started") return [say("message.updated", { info: { id: messageID, role: "assistant", sessionID } })];
  const words = /^session\.(text|reasoning)\.(started|delta|ended)$/.exec(type);
  if (words) {
    const [, kind, step] = words, id = `${kind}-${d.ordinal}`;
    if (step === "delta") return [say("message.part.delta", { messageID, partID: `${messageID}-${id}`, field: "text", delta: d.delta })];
    return [part(id, { type: kind, text: d.text ?? "" })];
  }
  if (type === "session.tool.input.started") forms.set(d.id, d.name);
  const tool = (state) => [part(d.id, { type: "tool", tool: forms.get(d.id) ?? "tool", state })];
  if (type === "session.tool.input.started") return tool({ status: "pending" });
  if (type === "session.tool.called") return tool({ status: "running", input: d.input, title: d.input?.description ?? d.input?.command });
  if (type === "session.tool.success") return tool({ status: "completed", output: textOf(d.content) });
  if (type === "session.tool.failed") return tool({ status: "error", error: d.error?.message });
  if (/permission/.test(type)) return [say("permission.asked")];
  if (/form/.test(type)) return [say("question.asked")];
  // The words you sent are saved now: read the chat again.
  if (type === "session.inbox.delivered") return [say("session.idle"), say("session.updated")];
  if (type === "session.created" || type === "session.renamed" || type === "session.deleted") return [say("session.updated")];
  return [];
}

async function stream(req, res) {
  const stop = new AbortController();
  res.on("close", () => stop.abort());
  const s = service();
  const r = await fetch(s.url + "/api/event", { headers: auth(s), signal: stop.signal });
  if (!r.ok) throw failed(502, "OpenCode is not answering");
  res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-cache" });
  res.write(":\n\n");
  const beat = setInterval(() => res.write(":\n\n"), 15000);
  let buffer = "";
  try {
    const words = new TextDecoder();
    for await (const chunk of r.body) {
      buffer += words.decode(chunk, { stream: true });
      for (let at; (at = buffer.indexOf("\n")) >= 0; ) {
        const line = buffer.slice(0, at).trim(); buffer = buffer.slice(at + 1);
        if (!line.startsWith("data:")) continue;
        for (const out of events(JSON.parse(line.slice(5)))) res.write(`data: ${JSON.stringify(out)}\n\n`);
      }
    }
  } catch {} finally { clearInterval(beat); res.end(); }
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://bridge");
  try {
    if (url.pathname === "/event") return await stream(req, res);
    let raw = "";
    req.setEncoding("utf8");
    for await (const c of req) raw += c;
    const out = await route(req.method, url.pathname, url.searchParams, raw ? JSON.parse(raw) : {});
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(out));
  } catch (e) {
    if (res.headersSent) return res.end();
    res.writeHead(e.status || 500, { "content-type": "application/json" }).end(JSON.stringify({ error: e.message }));
  }
}).listen(+process.env.BRIDGE_PORT || 4098, process.env.BRIDGE_HOST || "0.0.0.0");
if (!service().url) startService();
