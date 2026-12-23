// Runs on the machine. Talks to Perch over ACP and answers the app in the same shapes OpenCode uses,
// so the chat screen works with either. Reached only through the machine's private port link.
import { execFile, spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";

const HOME = homedir();
const DIR = process.env.BRIDGE_DIR || join(HOME, ".05");
const PERCH = process.env.PERCH_BIN || "perch";
const CWD = process.env.PERCH_CWD || HOME;
const SETTINGS = join(HOME, ".perch", "cli-settings.json");
const MCP = join(HOME, ".perch", "mcp.json");
const STORE = join(DIR, "perch-chats.json");
mkdirSync(DIR, { recursive: true });
const read = (file, other) => { try { return JSON.parse(readFileSync(file, "utf8")); } catch { return other; } };
const write = (file, value) => writeFileSync(file, JSON.stringify(value, null, 2), { mode: 0o600 });

const chats = read(STORE, {});
let timer;
const keep = () => { clearTimeout(timer); timer = setTimeout(() => write(STORE, chats), 300); };

// Model lanes. An empty option is Perch's own "Standard" lane.
const MODELS = {
  "standard": { name: "Standard", option: null },
  "deepseek-flash-starter": { name: "DeepSeek V4.1 Flash", option: "openrouter-deepseek-deepseek-v4-1-flash-crusoe" },
  ...read(join(DIR, "perch-models.json"), {}),
};
const MODES = ["auto_review", "default", "take_the_wheel", "plan"];
const currentModel = () => { const o = read(SETTINGS, {}).manualModelOptionId ?? null; return Object.keys(MODELS).find((k) => MODELS[k].option === o) ?? "standard"; };

const listeners = new Set();
const emit = (type, properties = {}) => { for (const r of listeners) r.write(`data: ${JSON.stringify({ type, properties })}\n\n`); };
const changed = (sessionID) => emit("session.updated", { sessionID });

let acp = null, nextId = 0, waiting = new Map(), loaded = new Map(), running = null;
const asks = new Map(), queue = [];

function stopAcp() { const old = acp; acp = null; loaded = new Map(); old?.kill(); }
function send(message) { acp?.stdin.write(JSON.stringify({ jsonrpc: "2.0", ...message }) + "\n"); }
function call(method, params) { return new Promise((resolve, reject) => { const id = ++nextId; waiting.set(id, { resolve, reject }); send({ id, method, params }); }); }

async function start() {
  if (acp) return;
  const child = spawn(PERCH, ["acp"], { cwd: CWD, stdio: ["pipe", "pipe", "pipe"] });
  acp = child;
  let buffer = "";
  child.stdout.on("data", (d) => {
    buffer += d;
    for (let at; (at = buffer.indexOf("\n")) >= 0; ) {
      const line = buffer.slice(0, at); buffer = buffer.slice(at + 1);
      let m; try { m = JSON.parse(line); } catch { continue; }
      receive(m);
    }
  });
  child.stderr.on("data", (d) => process.stderr.write(d));
  const gone = () => { if (acp !== child && acp !== null) return; acp = null; loaded = new Map(); for (const w of waiting.values()) w.reject(new Error("Perch stopped")); waiting = new Map(); };
  child.on("exit", gone); child.on("error", gone);
  await call("initialize", { protocolVersion: 1, clientCapabilities: {} });
}

function receive(m) {
  if (m.method === "session/request_permission") {
    const chat = Object.values(chats).find((c) => c.acp === m.params.sessionId);
    const tool = m.params.toolCall ?? {};
    const id = "per_" + randomUUID();
    asks.set(id, { id, sessionID: chat?.id ?? "", permission: tool.title || "Perch wants to act", patterns: [tool.rawInput?.command ?? (tool.rawInput ? JSON.stringify(tool.rawInput, null, 2) : tool.title ?? "")], rpc: m.id, options: m.params.options });
    changed(chat?.id);
    return;
  }
  if (m.method === "session/update") return update(m.params);
  if (m.method) return m.id !== undefined && send({ id: m.id, error: { code: -32601, message: "Not supported" } });
  const w = waiting.get(m.id);
  if (!w) return;
  waiting.delete(m.id);
  if (m.error) w.reject(new Error(m.error.data?.message || m.error.message || "Perch refused")); else w.resolve(m.result);
}

/** Adds what Perch says to the reply being written. Replayed history (on reload) has no running turn and is ignored. */
function update({ sessionId, update: u }) {
  if (!running || running.acp !== sessionId) return;
  const parts = running.reply.parts;
  if (u.sessionUpdate === "agent_message_chunk" && u.content?.type === "text") {
    let part = parts.at(-1);
    if (part?.type !== "text") parts.push((part = { id: "prt_" + randomUUID(), type: "text", text: "" }));
    part.text += u.content.text;
    changed(running.id);
  } else if (u.sessionUpdate === "tool_call" || u.sessionUpdate === "tool_call_update") {
    let part = parts.find((p) => p.callID === u.toolCallId);
    if (!part) parts.push((part = { id: "prt_" + randomUUID(), type: "tool", callID: u.toolCallId, tool: u.kind || "tool", state: { status: "pending", title: u.title } }));
    const s = part.state;
    if (u.title) s.title = u.title;
    if (u.status) s.status = u.status === "failed" ? "error" : u.status === "in_progress" ? "running" : u.status;
    if (u.rawInput) s.input = u.rawInput;
    const out = (u.content ?? []).map((c) => c.content?.text ?? (c.path ? `${c.path}\n${c.newText ?? ""}` : "")).join("\n") || (u.rawOutput ? (typeof u.rawOutput === "string" ? u.rawOutput : JSON.stringify(u.rawOutput, null, 2)) : "");
    if (out) s[s.status === "error" ? "error" : "output"] = out.slice(0, 20000);
    changed(running.id);
  }
  keep();
}

const toPrompt = (part) => {
  if (part.type === "text") return { type: "text", text: part.text };
  const [, mime, data] = /^data:([^;,]*)(?:;[^,]*)?;base64,(.*)$/s.exec(part.url ?? "") ?? [];
  if (!data) return { type: "text", text: `Attached: ${part.filename}` };
  if (mime.startsWith("image/")) return { type: "image", mimeType: mime, data };
  if (mime.startsWith("text/")) return { type: "resource", resource: { uri: `file:///${part.filename}`, mimeType: mime, text: Buffer.from(data, "base64").toString() } };
  const folder = join(DIR, "files"); mkdirSync(folder, { recursive: true });
  const file = join(folder, `${Date.now()}-${String(part.filename).replace(/[^\w.-]/g, "_")}`);
  writeFileSync(file, Buffer.from(data, "base64"));
  return { type: "text", text: `Attached file saved at ${file}` };
};

/** Perch answers one chat at a time, so turns wait in line. */
async function work() {
  if (running || !queue.length) return;
  const job = queue.shift();
  const chat = chats[job.id];
  if (!chat) return work();
  const reply = { info: { id: "msg_" + randomUUID(), role: "assistant" }, parts: [] };
  chat.messages.push(reply);
  running = { id: chat.id, acp: null, reply, stopped: false };
  changed(chat.id);
  try {
    if (job.model && MODELS[job.model] && job.model !== currentModel()) {
      mkdirSync(join(HOME, ".perch"), { recursive: true });
      write(SETTINGS, { version: 1, ...read(SETTINGS, {}), manualModelOptionId: MODELS[job.model].option });
      stopAcp();
    }
    await start();
    let session = chat.acp && loaded.get(chat.id);
    if (!session && chat.acp) session = await call("session/load", { sessionId: chat.acp, cwd: CWD, mcpServers: [] }).then(() => chat.acp, () => null);
    if (!session) {
      chat.acp = (await call("session/new", { cwd: CWD, mcpServers: [] })).sessionId;
      session = chat.acp;
    }
    loaded.set(chat.id, session);
    if (running.stopped) throw new Error("stopped");
    running.acp = session;
    await call("session/set_mode", { sessionId: session, modeId: MODES.includes(job.agent) ? job.agent : "auto_review" }).catch(() => {});
    const result = await call("session/prompt", { sessionId: session, prompt: job.parts.map(toPrompt) });
    if (result?.stopReason === "cancelled") running.stopped = true;
  } catch (e) {
    if (!running.stopped) reply.info.error = { name: "PerchError", data: { message: e.message } };
  }
  if (running.stopped) reply.info.error = { name: "MessageAbortedError" };
  for (const [key, a] of asks) if (a.sessionID === chat.id) asks.delete(key);
  chat.updated = Date.now();
  running = null;
  keep(); changed(chat.id);
  work();
}

const cli = (args) => new Promise((resolve) => execFile(PERCH, args, { cwd: CWD, timeout: 90000, maxBuffer: 2e6 }, (e, out, err) => resolve({ ok: !e, output: (out + err).replace(/\x1b\[[0-9;]*m/g, "").trim() })));
// These would hang waiting for a person, or sign the machine out.
const BLOCKED = ["login", "logout", "acp", "update"];

async function route(method, path, body) {
  const [, a, b, c] = path.split("/");
  const chat = a === "session" && b ? chats[b] : null;
  if (method === "GET" && path === "/health") return { ok: true };
  if (method === "GET" && path === "/session") return Object.values(chats).sort((x, y) => y.updated - x.updated).map(({ id, title }) => ({ id, title }));
  if (method === "POST" && path === "/session") {
    const id = "pc_" + randomUUID();
    chats[id] = { id, title: "New chat", updated: Date.now(), messages: [] }; keep();
    return { id, title: "New chat" };
  }
  if (method === "GET" && path === "/session/status") {
    const out = {};
    for (const j of queue) out[j.id] = { type: "busy" };
    if (running) out[running.id] = { type: "busy" };
    return out;
  }
  if (chat && !c && method === "DELETE") { delete chats[b]; keep(); return true; }
  if (chat && !c && method === "PATCH") { chat.title = String(body.title || chat.title); keep(); return { id: b, title: chat.title }; }
  if (chat && !c && method === "GET") return { id: b, title: chat.title };
  if (chat && c === "message") return chat.messages;
  if (chat && c === "prompt_async" && method === "POST") {
    const parts = Array.isArray(body.parts) ? body.parts : [];
    if (!parts.length) throw Object.assign(new Error("Nothing to send"), { status: 400 });
    chat.messages.push({ info: { id: "msg_" + randomUUID(), role: "user" }, parts: parts.map((p) => ({ id: "prt_" + randomUUID(), ...p })) });
    if (chat.title === "New chat") chat.title = (parts.find((p) => p.type === "text")?.text ?? parts[0].filename ?? "New chat").slice(0, 60);
    chat.updated = Date.now();
    queue.push({ id: b, parts, agent: body.agent, model: body.model?.modelID });
    keep(); changed(b); work();
    return true;
  }
  if (chat && c === "abort" && method === "POST") {
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].id === b) queue.splice(i, 1);
    if (running?.id === b) {
      running.stopped = true;
      for (const [key, x] of asks) if (x.sessionID === b) { send({ id: x.rpc, result: { outcome: { outcome: "cancelled" } } }); asks.delete(key); }
      if (running.acp) send({ method: "session/cancel", params: { sessionId: running.acp } });
    }
    changed(b);
    return true;
  }
  if (method === "GET" && path === "/permission") return [...asks.values()].map(({ id, sessionID, permission, patterns }) => ({ id, sessionID, permission, patterns }));
  if (a === "permission" && c === "reply" && method === "POST") {
    const x = asks.get(b);
    if (!x) return true;
    const kind = body.reply === "always" ? "allow_always" : body.reply === "reject" ? "reject_once" : "allow_once";
    const option = x.options.find((o) => o.kind === kind) ?? x.options.find((o) => o.kind?.startsWith(kind.split("_")[0]));
    send({ id: x.rpc, result: { outcome: option ? { outcome: "selected", optionId: option.optionId } : { outcome: "cancelled" } } });
    asks.delete(b); changed(x.sessionID);
    return true;
  }
  if (method === "GET" && path === "/question") return [];
  if (method === "GET" && path === "/agent") return MODES.map((name) => ({ name, mode: "primary" }));
  if (method === "GET" && path === "/config/providers") return { providers: [{ id: "perch", name: "Perch", models: MODELS }], current: currentModel() };
  if (method === "GET" && path === "/mcp-file") return read(MCP, { mcpServers: {} });
  if (method === "PUT" && path === "/mcp-file") {
    if (!body || typeof body.mcpServers !== "object") throw Object.assign(new Error('Expected {"mcpServers": {...}}'), { status: 400 });
    mkdirSync(join(HOME, ".perch"), { recursive: true });
    write(MCP, body);
    if (!running) stopAcp();
    return true;
  }
  if (method === "POST" && path === "/cli") {
    const args = (Array.isArray(body.args) ? body.args : []).map(String);
    if (!args.length || args[0].startsWith("-") || BLOCKED.includes(args[0])) throw Object.assign(new Error("That command cannot be run from here"), { status: 400 });
    return cli(args);
  }
  throw Object.assign(new Error("Not found"), { status: 404 });
}

// A reply cut off by a restart must not look like it is still being written.
for (const chat of Object.values(chats)) { const last = chat.messages.at(-1); if (last?.info.role === "assistant" && !last.parts.length && !last.info.error) last.info.error = { name: "PerchError", data: { message: "The machine restarted before Perch answered" } }; }

createServer((req, res) => {
  const path = new URL(req.url, "http://x").pathname.replace(/\/$/, "") || "/";
  if (path === "/event") {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" });
    res.write(`data: {"type":"server.connected","properties":{}}\n\n`);
    listeners.add(res);
    const beat = setInterval(() => res.write(": beat\n\n"), 15000);
    req.on("close", () => { clearInterval(beat); listeners.delete(res); });
    return;
  }
  const chunks = [];
  let size = 0;
  req.on("data", (d) => { size += d.length; if (size > 2e7) req.destroy(); else chunks.push(d); });
  req.on("end", async () => {
    try {
      const body = chunks.length ? JSON.parse(Buffer.concat(chunks)) : {};
      const answer = await route(req.method, path, body);
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(answer));
    } catch (e) {
      res.writeHead(e.status || 500, { "content-type": "application/json" }).end(JSON.stringify({ error: e.message }));
    }
  });
}).listen(+process.env.BRIDGE_PORT || 4097, process.env.BRIDGE_HOST || "0.0.0.0");
