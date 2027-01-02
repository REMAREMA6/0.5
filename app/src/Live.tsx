import { ArrowDown, ArrowUp, Bell, Bot, ChevronRight, Copy, KeyRound, KeySquare, Loader2, Lock, Menu, MoreVertical, Paperclip, Pencil, Plug, Plus, Server, Settings, Square, SquarePen, Trash2, X } from "lucide-react";
import { partsFor } from "./attach";
import { Mic } from "./Mic";
import { answer, Reply } from "./Reply";
import { turnOnNotifications } from "./notify";
import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Picker } from "./Picker";
import { Drawer, DrawerContent, DrawerTitle } from "./components/ui/drawer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "./components/ui/dropdown-menu";
import { engine, oc, request, server, type Engine } from "./engine";
import { Perch } from "./Perch";
import { InstaBox } from "./InstaBox";
import { Connections } from "./Connections";
import { ServerKeys } from "./ServerKeys";
import { OpenCode } from "./OpenCode";
import type { Machine } from "./Screens";
import { Button, inputClass, Progress, Sheet, Skeleton, doing, toast } from "./ui";

type Session = { id: string; title: string };
type Part = { id: string; type: string; text?: string; synthetic?: boolean; mime?: string; filename?: string; url?: string; tool?: string; state?: { status: string; title?: string; input?: unknown; output?: string; error?: string } };
type Message = { info: { id: string; role: string; error?: { name: string; data?: { message?: string } } }; parts: Part[] };
type Permission = { id: string; sessionID: string; permission: string; patterns: string[] };
type Question = { id: string; sessionID: string; questions: { question: string; options: { label: string }[] }[] };
type Provider = { id: string; name: string; models: Record<string, { name: string; variants?: Record<string, unknown> }> };

const saved = (k: string) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } };
/** The plain message inside an error from the gateway. */
const reason = (x: Error) => /"error":"([^"]+)"/.exec(x.message)?.[1] ?? x.message;
/** True when the last turn ended with nothing to read. */
function silent(messages: Message[]) {
  const turn = messages.slice(messages.map((m) => m.info.role).lastIndexOf("user") + 1);
  return turn.length > 0 && turn.every((m) => !m.info.error && !m.parts.some((p) => p.type === "text" && answer(p.text ?? "")));
}
/** A chat title without the marks a model writes around words. */
const plain = (t: string) => answer(t).replace(/\*\*|`|^#+\s*/g, "");
/** Your newest message that has its words. */
const lastMine = (all: Message[]) => [...all].reverse().find((m) => m.info.role === "user" && m.parts.length)?.info.id ?? "";
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* not kept */ } };

function Login({ setup, onDone }: { setup: boolean; onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (setup && password !== again) return setError("The two passwords are not the same");
    setError("");
    setWorking(true);
    request("POST", setup ? "/setup" : "/login", { password }).then(onDone, (x) => { setWorking(false); setError(reason(x)); if (x.message.startsWith("409")) onDone(); });
  };
  return (
    <main className="grid h-full place-items-center p-6">
      <form className="w-full max-w-xs text-center" onSubmit={submit}>
        <h1 className="font-display text-5xl text-accent">0.5</h1>
        <p className="mb-6 mt-2 text-dim">{setup ? "Choose your password. You can change it later." : "Your server, from anywhere."}</p>
        <label className="mb-3 block text-left text-sm">Password<input aria-label="Password" type="password" autoComplete={setup ? "new-password" : "current-password"} value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} /></label>
        {setup && <label className="mb-3 block text-left text-sm">Repeat password<input aria-label="Repeat password" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} className={inputClass} /></label>}
        <Button tone="go" disabled={working}>{working ? "One moment…" : setup ? "Save password" : "Unlock"}</Button>
        {error && <p role="alert" className="mt-3 text-sm text-bad">{error}</p>}
      </form>
    </main>
  );
}

function ChangePassword({ onClose }: { onClose: () => void }) {
  const [password, setPassword] = useState("");
  const [next, setNext] = useState("");
  const [error, setError] = useState("");
  return (
    <Sheet title="Change password" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); request("POST", "/password", { password, next }).then(() => { toast("Password changed"); onClose(); }, (x) => setError(reason(x))); }}>
        <label className="mb-3 block text-left text-sm">Current password<input aria-label="Current password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} /></label>
        <label className="mb-3 block text-left text-sm">New password (8 or more)<input aria-label="New password" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={inputClass} /></label>
        <Button tone="go">Change password</Button>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      </form>
    </Sheet>
  );
}

function Connection({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [now, setNow] = useState<{ opencode: string; token: boolean; instabox: boolean }>();
  const [instabox, setInstabox] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { request<NonNullable<typeof now>>("GET", "/connection").then(setNow, (x) => setError(reason(x))); }, []);
  return (
    <Sheet title="InstaBox key" onClose={onClose}>
      <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); request("POST", "/connection", { instabox }).then(() => { toast("Saved"); onSaved(); }, (x) => setError(reason(x))); }}>
        <p className="break-words text-sm text-dim">0.5 wakes your machine, starts OpenCode and connects by itself. It only needs the key.</p>
        <p className="text-sm text-dim">InstaBox key: {now?.instabox ? "saved" : "not set"}</p>
        <label className="mb-3 block text-left text-sm">InstaBox key<input aria-label="InstaBox key" type="password" autoComplete="off" value={instabox} onChange={(e) => setInstabox(e.target.value)} className={inputClass} /></label>
        <Button tone="go">Save key</Button>
        {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      </form>
    </Sheet>
  );
}

/** What the agent wants leave to do. */
const ASKS: Record<string, string> = { bash: "run a command", edit: "change a file", write: "write a file", read: "read a file", webfetch: "open a web page", external_directory: "use a folder outside the project" };

/** "take_the_wheel" reads as "Take the wheel". */
const title = (name: string) => (name.charAt(0).toUpperCase() + name.slice(1)).replace(/_/g, " ");

/** One message. Typing, or another message changing, does not draw it again. */
const Turn = memo(function Turn({ m }: { m: Message }) {
  return (
    <div className={m.info.role === "user" ? "ml-auto min-w-0 max-w-[85%] rounded-3xl bg-mine px-4 py-2.5" : "grid min-w-0 animate-in fade-in grid-cols-[minmax(0,1fr)] gap-2"}>
      {m.parts.map((p) => p.synthetic ? null : p.type === "file" ? (p.mime?.startsWith("image/") ? <img key={p.id} src={p.url} alt={p.filename} className="max-h-64 rounded-2xl" /> : <p key={p.id} className="flex items-center gap-2 break-all text-sm text-dim"><Paperclip size={14} />{p.filename}</p>) : p.type === "text" ? (m.info.role === "user" ? <p key={p.id} className="whitespace-pre-wrap break-words">{p.text}</p> : <Reply key={p.id} text={answer(p.text ?? "")} />) : p.type === "tool" ? (
        <details key={p.id} className="group text-sm text-dim">
          <summary className="flex min-h-11 list-none items-center gap-1 rounded-lg"><span className="min-w-0 truncate">{p.tool}: {p.state?.title || p.state?.status}</span><ChevronRight size={16} className="shrink-0 transition-transform group-open:rotate-90" /></summary>
          <pre className="max-h-96 animate-in fade-in overflow-auto whitespace-pre-wrap break-all rounded-xl bg-side p-3 text-xs">{JSON.stringify(p.state?.input, null, 2)}{"\n"}{p.state?.output ?? p.state?.error}</pre>
        </details>
      ) : null)}
      {m.info.error?.name === "MessageAbortedError" ? <p className="text-sm text-warn">Stopped.</p> : m.info.error && <p className="text-sm text-warn">{m.info.error.data?.message ?? m.info.error.name}. Your chat is safe: pick another model and send again.</p>}
    </div>
  );
});

/** How many of a chat's newest messages are read. Long chats weigh megabytes. */
const PAGE = 30;
/** Puts a changed message or part where it belongs, leaving every other one as the same object. */
type Change = { type: string; properties: any };
function apply(all: Message[], { type, properties: p }: Change): Message[] {
  const id = type === "message.updated" ? p.info.id : type === "message.part.updated" ? p.part.messageID : p.messageID;
  const at = all.findIndex((m) => m.info.id === id);
  if (type === "message.removed") return at < 0 ? all : all.filter((_, i) => i !== at);
  const was = all[at] ?? { info: { id, role: "assistant" }, parts: [] };
  let next = was;
  if (type === "message.updated") next = { ...was, info: p.info };
  else {
    const partID = type === "message.part.updated" ? p.part.id : p.partID;
    const i = was.parts.findIndex((x) => x.id === partID);
    let parts = was.parts;
    if (type === "message.part.updated") parts = i < 0 ? [...parts, p.part] : parts.map((x, n) => (n === i ? p.part : x));
    else if (type === "message.part.removed") parts = parts.filter((x) => x.id !== partID);
    else if (i >= 0 && p.field === "text") parts = parts.map((x, n) => (n === i ? { ...x, text: (x.text ?? "") + p.delta } : x));
    else return all;
    next = { ...was, parts };
  }
  return at < 0 ? [...all, next] : all.map((m, i) => (i === at ? next : m));
}
/** What was just read, keeping the objects that did not change and words that are still being written. */
function merge(had: Message[], got: Message[]) {
  const old = new Map(had.map((m) => [m.info.id, m]));
  return got.map((m) => {
    const was = old.get(m.info.id);
    if (!was) return m;
    const parts = m.parts.map((x) => { const before = was.parts.find((y) => y.id === x.id); return before && x.type === "text" && !x.text && before.text ? before : x; });
    const same = { info: m.info, parts };
    return JSON.stringify(same) === JSON.stringify(was) ? was : same;
  });
}

function Chat({ round, id, setId, reloadList, waiting }: { round: number; id: string; setId: (id: string) => void; reloadList: () => void; waiting: boolean }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [asks, setAsks] = useState<Permission[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [busy, setBusy] = useState(false);
  // Set when the model refused and OpenCode is waiting to try again, for example on a used-up limit.
  const [retry, setRetry] = useState<{ message?: string; next?: number } | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [agents, setAgents] = useState<{ name: string; mode: string; hidden?: boolean }[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const key = engine.name === "perch" ? "perch-" : "";
  const [agent, setAgent] = useState(saved(key + "agent") || (key ? "auto_review" : "build"));
  const [model, setModel] = useState(saved(key + "model"));
  // Some models come in variations, for example low or high effort.
  const [variant, setVariant] = useState(saved(key + "variant"));
  // The newest messages only. "Show earlier messages" reads more.
  const [limit, setLimit] = useState(PAGE);
  const [older, setOlder] = useState(false);
  const [olderComing, setOlderComing] = useState(false);
  const showOlder = () => { follow.current = false; setOlderComing(true); setLimit((n) => n + PAGE * 2); };
  const latest = useRef(() => {});
  const scroller = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  // The chat follows new words only while you are at the bottom. Scroll up to read and it stays put.
  const follow = useRef(true);
  const lastTop = useRef(0);
  const [away, setAway] = useState(false);
  const bottom = (smooth = false) => { const el = scroller.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" }); };
  const jump = () => { follow.current = true; setAway(false); bottom(true); };
  const onScroll = () => {
    const el = scroller.current!;
    const left = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (left < 32) { follow.current = true; setAway(false); }
    else { if (el.scrollTop < lastTop.current) follow.current = false; setAway(!follow.current); }
    lastTop.current = el.scrollTop;
  };
  useEffect(() => {
    const watch = new ResizeObserver(() => { if (follow.current) bottom(); });
    watch.observe(content.current!);
    watch.observe(scroller.current!);
    return () => watch.disconnect();
  }, []);
  // Your message is on screen the moment you send it, before the server has it.
  const [pending, setPending] = useState<{ text: string; files: string[]; after: string } | null>(null);
  const [stopping, setStopping] = useState(false);
  const [loaded, setLoaded] = useState(!id);
  const seen = useRef(new Map<string, Message[]>());
  const current = useRef(id);
  const mine = useRef("");
  // Another chat was opened: show what is already known of it at once.
  useLayoutEffect(() => {
    if (current.current === id) return;
    current.current = id;
    follow.current = true;
    setAway(false);
    if (id && id === mine.current) return void setLoaded(true);
    setPending(null);
    setLimit(PAGE); setOlder(false); setOlderComing(false);
    setMessages(seen.current.get(id) ?? []);
    setLoaded(!id || seen.current.has(id));
    setAsks([]); setQuestions([]); setBusy(false); setRetry(null); setError("");
  }, [id]);
  const fail = (e: Error) => setError(e.message);
  const agentName = key ? "Perch" : "OpenCode";

  const loading = useRef(false);
  const again = useRef(false);
  // One refresh at a time, so an older answer can never overwrite a newer one.
  const load = useCallback(() => {
    if (loading.current) { again.current = true; return; }
    loading.current = true;
    Promise.all([
      oc<Permission[]>("GET", "/permission"),
      oc<Question[]>("GET", "/question"),
      oc<Record<string, { type: string; message?: string; next?: number }>>("GET", "/session/status"),
      id ? oc<Message[]>("GET", `/session/${id}/message?limit=${limit}`) : [],
    ]).then(([p, q, s, m]) => {
      // You have moved to another chat since this was asked.
      if (current.current !== id) return;
      if (id) { setLoaded(true); setOlder(m.length === limit); setOlderComing(false); }
      // Set everything together, so an approval button never moves under your finger.
      setAsks(p.filter((x) => x.sessionID === id));
      setQuestions(q.filter((x) => x.sessionID === id));
      setBusy(!!s[id] && s[id].type !== "idle");
      setRetry(s[id]?.type === "retry" ? s[id] : null);
      setMessages((had) => merge(had, m));
    }, (e) => { setOlderComing(false); fail(e); }).finally(() => { loading.current = false; if (again.current) { again.current = false; latest.current(); } });
  }, [id, limit]);
  useEffect(() => { if (loaded && current.current) seen.current.set(current.current, messages); }, [messages, loaded]);

  useEffect(() => {
    // Just after the server wakes, these can fail or come back empty, so they are asked again for a while.
    let stop = false, timer = 0, tries = 0;
    const read = () => Promise.all([
      oc<typeof agents>("GET", "/agent"),
      oc<{ providers: Provider[] }>("GET", "/config/providers"),
    ]).then(([a, r]) => {
      if (stop) return;
      setAgents(a); setProviders(r.providers);
      if ((!a.length || !r.providers.length) && ++tries < 12) timer = window.setTimeout(read, 5000);
    }, (e) => { if (stop) return; if (++tries < 12) timer = window.setTimeout(read, 5000); else fail(e); });
    read();
    // round goes up when the server becomes ready: read everything again, but keep what is being typed.
    return () => { stop = true; clearTimeout(timer); };
  }, [round]);
  useEffect(() => { latest.current = load; load(); }, [load]);
  // One event stream for the whole chat screen. It says what changed, so the chat is not read again for every word.
  useEffect(() => {
    let paint = 0, read = 0, list = 0;
    let queue: Change[] = [];
    const flush = () => { paint = 0; const changes = queue; queue = []; setMessages((all) => changes.reduce(apply, all)); };
    const reread = () => { if (!read) read = window.setTimeout(() => { read = 0; latest.current(); }, 300); };
    const events = new EventSource(`/api${engine.base}/event`);
    events.onmessage = (e) => {
      const event = JSON.parse(e.data) as Change;
      const { type, properties: p } = event;
      const of = p?.sessionID ?? p?.info?.sessionID ?? p?.part?.sessionID;
      const here = !!of && of === current.current;
      if (type.startsWith("message.")) {
        // Words are put on screen together, a few times a second.
        if (here) { queue.push(event); if (!paint) paint = window.setTimeout(flush, 80); }
        return;
      }
      if (type === "session.status" && here) { setBusy(p.status.type !== "idle"); setRetry(p.status.type === "retry" ? p.status : null); }
      if ((type === "session.idle" && here) || type === "session.error" || /^(permission|question)\./.test(type) || (engine.name === "perch" && here)) reread();
      if (type.startsWith("session.") && type !== "session.status" && !list) list = window.setTimeout(() => { list = 0; reloadList(); }, 500);
    };
    events.onopen = () => { setError(""); latest.current(); };
    // Back from another app: the phone may have missed things.
    const back = () => { if (!document.hidden) { latest.current(); reloadList(); } };
    document.addEventListener("visibilitychange", back);
    return () => { events.close(); clearTimeout(paint); clearTimeout(read); clearTimeout(list); document.removeEventListener("visibilitychange", back); };
  }, [reloadList, round]);
  // While something is running, look again now and then in case the stream went quiet.
  useEffect(() => { if (!busy) return; const t = setInterval(() => latest.current(), 8000); return () => clearInterval(t); }, [busy]);

  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [talking, setTalking] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  // The newest words stay in view while you talk.
  useEffect(() => { if (talking && box.current) box.current.scrollTop = box.current.scrollHeight; }, [text, talking]);
  async function send() {
    const message = text.trim();
    if ((!message && !files.length) || sending) return;
    setError("");
    setSending(true);
    const attached = files;
    setPending({ text: message, files: attached.map((f) => f.name), after: lastMine(messages) });
    setText("");
    setFiles([]);
    jump();
    try {
      const target = id || (await oc<Session>("POST", "/session", {})).id;
      const [providerID, ...rest] = model.split("/");
      await oc("POST", `/session/${target}/prompt_async`, { agent, parts: [...(message ? [{ type: "text", text: message }] : []), ...(await partsFor(attached))], ...(model ? { model: { providerID, modelID: rest.join("/") } } : {}), ...(usedVariant ? { variant: usedVariant } : {}) });
      setBusy(true);
      if (target !== id) { mine.current = target; setId(target); reloadList(); } else latest.current();
    } catch (e) {
      // Nothing is lost: what you wrote goes back in the box.
      setPending(null);
      setText((now) => now || message);
      setFiles((now) => (now.length ? now : attached));
      fail(e as Error);
    } finally { setSending(false); }
  }
  // The card goes as soon as it is answered, and comes back if the server did not take the answer.
  const reply = (path: string, body?: unknown) => {
    const [, kind, of] = path.split("/");
    if (kind === "permission") setAsks((all) => all.filter((a) => a.id !== of));
    if (kind === "question") setQuestions((all) => all.filter((q) => q.id !== of));
    return oc("POST", path, body).then(load, (e) => { fail(e); load(); });
  };
  const stop = () => { setStopping(true); oc("POST", `/session/${id}/abort`).then(load, fail).finally(() => setStopping(false)); };
  const waitingFor = pending && lastMine(messages) === pending.after ? pending : null;
  useEffect(() => { if (pending && !waitingFor && !sending) setPending(null); }, [pending, waitingFor, sending]);
  const working = sending || busy;
  const names = new Map<string, number>();
  for (const p of providers) for (const m of Object.values(p.models)) names.set(p.name + m.name, (names.get(p.name + m.name) ?? 0) + 1);
  const models = [{ value: "", label: "Default" }, ...providers.flatMap((p) => Object.entries(p.models).map(([k, m]) => ({ value: `${p.id}/${k}`, label: m.name, group: p.name, note: names.get(p.name + m.name)! > 1 ? k : undefined })))];

  const [chosenProvider, ...chosenModel] = model.split("/");
  const variants = Object.keys(providers.find((p) => p.id === chosenProvider)?.models[chosenModel.join("/")]?.variants ?? {});
  // A variation saved for another model is not sent with this one.
  const usedVariant = variants.includes(variant) ? variant : "";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div ref={scroller} onScroll={onScroll} className="flex-1 overflow-auto overscroll-contain">
          <div ref={content} className="mx-auto grid w-full max-w-3xl grid-cols-[minmax(0,1fr)] content-start gap-4 px-4 py-4 leading-7">
            {!id && !waitingFor && <h2 className="animate-in fade-in slide-in-from-bottom-2 py-16 text-center font-display text-3xl">What are we changing today?</h2>}
            {!loaded && !messages.length && !waitingFor && <Skeleton lines={5} />}
            {older && <button onClick={showOlder} disabled={olderComing} className="mx-auto flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm text-dim">{olderComing && <Loader2 aria-hidden size={16} className="animate-spin" />}{olderComing ? "Loading…" : "Show earlier messages"}</button>}
            {messages.map((m) => <Turn key={m.info.id} m={m} />)}
            {waitingFor && (
              <div className="ml-auto min-w-0 max-w-[85%] animate-in fade-in slide-in-from-bottom-2 rounded-3xl bg-mine px-4 py-2.5">
                {waitingFor.files.map((f) => <p key={f} className="flex items-center gap-2 break-all text-sm text-dim"><Paperclip size={14} />{f}</p>)}
                {waitingFor.text && <p className="whitespace-pre-wrap break-words">{waitingFor.text}</p>}
              </div>
            )}
            {asks.map((a) => (
              <div key={a.id} className="animate-in fade-in slide-in-from-bottom-2 rounded-2xl border border-warn bg-side p-4">
                <p className="mb-2 font-medium text-warn">Needs your approval: {ASKS[a.permission] ?? a.permission}</p>
                <pre className="mb-3 overflow-auto rounded-lg bg-bg p-3 text-xs">{a.patterns.join("\n")}</pre>
                <div className="flex flex-wrap gap-2">
                  <Button tone="go" onClick={() => reply(`/permission/${a.id}/reply`, { reply: "once" })}>Allow once</Button>
                  <Button onClick={() => reply(`/permission/${a.id}/reply`, { reply: "always" })}>Always allow</Button>
                  <Button tone="bad" onClick={() => reply(`/permission/${a.id}/reply`, { reply: "reject" })}>Reject</Button>
                </div>
              </div>
            ))}
            {questions.map((q) => (
              <div key={q.id} className="animate-in fade-in slide-in-from-bottom-2 rounded-2xl border border-warn bg-side p-4">
                <p className="mb-3 font-medium text-warn">{q.questions[0].question}</p>
                <div className="grid gap-2">
                  {q.questions[0].options.map((o) => <Button key={o.label} onClick={() => reply(`/question/${q.id}/reply`, { answers: q.questions.map(() => [o.label]) })}>{o.label}</Button>)}
                  <Button tone="bad" onClick={() => reply(`/question/${q.id}/reject`)}>Don't answer</Button>
                </div>
              </div>
            ))}
            {working && !retry && <p role="status" className="flex animate-in fade-in items-center gap-2 text-sm text-accent"><span className="size-2.5 animate-pulse rounded-full bg-accent" />{stopping ? "Stopping…" : sending ? "Sending…" : "Working…"}</p>}
            {busy && retry && <p role="alert" className="break-words rounded-2xl border border-warn p-3 text-sm text-warn">{retry.message || "The model refused."}{retry.next ? ` It will try again at ${new Date(retry.next).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.` : ""} Press Stop, pick another model and send again.</p>}
            {!working && !waitingFor && !asks.length && !questions.length && silent(messages) && <p className="text-sm text-warn">It stopped without an answer. Send again, or pick another model.</p>}
            {error && !waiting && <p role="alert" className="break-words text-sm text-bad">{error.includes("URL is private") ? "Not connected yet." : error}</p>}
          </div>
        </div>
        {away && <button aria-label="Scroll to the newest" onClick={jump} className="absolute bottom-3 left-1/2 -ml-5 grid size-10 animate-in fade-in zoom-in-95 place-items-center rounded-full border border-line bg-card shadow-lg shadow-black/40"><ArrowDown size={18} /></button>}
      </div>
      <div className="mx-auto w-full max-w-3xl px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1">
        <div className="rounded-[1.75rem] border border-line bg-card p-1.5 transition-colors focus-within:border-dim">
          <textarea id="message" aria-label="Message" ref={box} rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Ask ${agentName}`} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); if (!busy && !talking) send(); } }} className="max-h-48 min-h-11 w-full resize-none bg-transparent px-3 py-2.5 outline-none [field-sizing:content]" />
          {files.map((f, i) => (
            <p key={i} className="flex animate-in fade-in items-center justify-between gap-2 px-3 text-sm"><span className="min-w-0 break-all">{f.name}</span><button aria-label={`Remove ${f.name}`} onClick={() => setFiles(files.filter((_, at) => at !== i))} className="grid size-11 shrink-0 place-items-center rounded-full"><X size={16} /></button></p>
          ))}
          <div className="flex flex-wrap items-center gap-1">
            <label className="press grid size-11 shrink-0 cursor-pointer place-items-center rounded-full">
              <Plus size={22} />
              <input type="file" multiple aria-label="Attach files" className="sr-only" onChange={(e) => { const more = Array.from(e.target.files ?? []); setFiles((now) => [...now, ...more]); e.target.value = ""; }} />
            </label>
            {/* With a third chip the names no longer fit beside the buttons, so the chips take their own line. */}
            <div className={`flex min-w-0 flex-1 items-center ${variants.length ? "order-first basis-full" : ""}`}>
              <Picker title="Model" value={model} choices={models} onPick={(v) => { setModel(v); save(key + "model", v); }} />
              {variants.length > 0 && <Picker title="Variation" value={usedVariant} className="shrink-0" choices={[{ value: "", label: "Default" }, ...variants.map((v) => ({ value: v, label: title(v) }))]} onPick={(v) => { setVariant(v); save(key + "variant", v); }} />}
              <Picker title="Agent" value={agent} className="shrink-0" choices={agents.filter((a) => a.mode !== "subagent" && !a.hidden).map((a) => ({ value: a.name, label: title(a.name) }))} onPick={(v) => { setAgent(v); save(key + "agent", v); }} />
            </div>
            {variants.length > 0 && <span className="flex-1" />}
            <Mic setText={setText} onBusy={setTalking} onError={setError} />
            {busy
              ? <button aria-label="Stop" disabled={stopping} onClick={stop} className="grid size-11 shrink-0 animate-in fade-in zoom-in-95 place-items-center rounded-full bg-ink text-bg disabled:opacity-50">{stopping ? <Loader2 size={18} className="animate-spin" /> : <Square size={15} fill="currentColor" />}</button>
              : <button aria-label="Send" onClick={send} disabled={sending || talking || (!text.trim() && !files.length)} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-bg disabled:opacity-30"><ArrowUp size={20} /></button>}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Live() {
  const [open, setOpen] = useState<boolean | null>(null);
  const [view, setView] = useState<"chat" | "instabox" | "opencode" | "perch">("chat");
  const [sessions, setSessions] = useState<Session[]>([]);
  // A tapped notification opens its chat.
  const [id, setId] = useState(() => new URLSearchParams(location.search).get("chat") ?? "");
  const [using, setUsing] = useState<Engine>(() => { const chat = new URLSearchParams(location.search).get("chat"); if (chat) engine.name = chat.startsWith("pc_") ? "perch" : "opencode"; return engine.name; });
  const [drawer, setDrawer] = useState(false);
  const [machine, setMachine] = useState<Machine>("on");
  const [setup, setSetup] = useState(false);
  const [changing, setChanging] = useState(false);
  const [linking, setLinking] = useState(false);
  // Back from a service's sign-in page: open Connections and say how it went.
  const [connecting, setConnecting] = useState(() => /[?&]connect(ed|_error)=/.test(location.search));

  const [serverKeys, setServerKeys] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(0);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [listed, setListed] = useState(false);

  const check = useCallback(() => {
    request<{ machine: string }>("GET", "/me").then((me) => { server.machine = me.machine; setOpen(true); }, (e) => { setSetup(e.message.includes('"setup":true')); setOpen(false); });
  }, []);
  const reloadList = useCallback(() => {
    oc<Session[]>("GET", "/session").then((s) => { setSessions(s); setListed(true); setMachine("on"); }, () => setMachine((m) => (m === "paused" ? m : "unreachable")));
  }, []);
  useEffect(check, [check]);
  const [link, setLink] = useState("");
  const [round, setRound] = useState(0);
  // Wake, start and connect by itself. Asks again while the machine is still coming up.
  useEffect(() => {
    if (!open) return;
    let stop = false, timer = 0, tries = 0;
    const step = () => request<{ step: string }>("POST", using === "perch" ? "/pc-start" : "/start").then((r) => {
      if (stop) return;
      if (r.step === "ready") { setLink(""); setRound((n) => n + 1); reloadList(); return; }
      setLink(r.step === "waking" ? "Waking your machine…" : using === "perch" ? "Starting Perch…" : "Starting OpenCode…");
      if (++tries < 40) timer = window.setTimeout(step, 5000);
    }, (e) => { if (!stop) setLink(reason(e)); });
    step();
    return () => { stop = true; clearTimeout(timer); };
  }, [open, reloadList, using]);
  useEffect(() => { if (open) reloadList(); }, [open, reloadList, using]);

  const coming = link.endsWith("…");
  if (open === null) return null;
  if (!open) return <Login key={String(setup)} setup={setup} onDone={check} />;

  const go = (v: typeof view, chat?: string) => { setView(v); if (chat !== undefined) setId(chat); setDrawer(false); };
  const act = (op: "resume" | "suspend") => request("POST", `/ib/v1/machines/${server.machine}/${op}`).then(() => { setMachine(op === "resume" ? "waking" : "paused"); setTimeout(reloadList, 8000); }, (e) => toast(e.message));
  const use = (name: Engine) => { engine.name = name; save("engine", name); setUsing(name); setSessions([]); setListed(false); setLink(""); go("chat", ""); };
  // Gone from the screen at once; put back if the server refuses.
  const remove = () => {
    const gone = id, before = sessions;
    setDeleting(false);
    setSessions((all) => all.filter((s) => s.id !== gone));
    setId("");
    setDeleted((n) => n + 1);
    const work = oc("DELETE", `/session/${gone}`).then(reloadList, (e) => { setSessions(before); setId(gone); throw e; });
    doing(work, "Deleting chat…", "Chat deleted", reason);
  };
  const name = plain(sessions.find((s) => s.id === id)?.title ?? "");
  const rename = (next: string) => {
    const before = sessions;
    setRenaming(null);
    setSessions((all) => all.map((s) => (s.id === id ? { ...s, title: next } : s)));
    const work = oc("PATCH", `/session/${id}`, { title: next }).then(reloadList, (e) => { setSessions(before); throw e; });
    doing(work, "Saving name…", "Name saved", reason);
  };
  const copy = () => {
    const words = oc<Message[]>("GET", `/session/${id}/message`).then((all) => new Blob([all.map((m) => `${m.info.role === "user" ? "You" : "Agent"}: ${m.parts.filter((p) => p.type === "text" && !p.synthetic).map((p) => answer(p.text ?? "")).join("\n")}`).join("\n\n")], { type: "text/plain" }));
    // Handed over while the tap still counts: a long chat takes a while to read.
    doing(navigator.clipboard.write([new ClipboardItem({ "text/plain": words })]), "Copying chat…", "Chat copied", () => "Could not copy the chat");
  };
  const item = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-card";
  const nav = (
    <nav className="flex h-full w-72 flex-col gap-1 overflow-auto overscroll-contain border-r border-line bg-side p-2">
      <p className="px-3 py-2 font-display text-2xl">0.5</p>
      <div role="group" aria-label="Agent in use" className="grid grid-cols-2 gap-1">
        {([["opencode", "OpenCode"], ["perch", "Perch"]] as const).map(([name, label]) => <button key={name} aria-pressed={using === name} onClick={() => use(name)} className={`min-h-11 rounded-full border text-sm ${using === name ? "border-accent bg-card" : "border-line text-dim"}`}>{label}</button>)}
      </div>
      <button className={item + " bg-card"} onClick={() => go("chat", "")}><SquarePen size={18} />New chat</button>
      <button className={item} onClick={() => go("instabox")}><Server size={18} />InstaBox</button>
      <button className={item} onClick={() => go(using)}><Settings size={18} />{using === "perch" ? "Perch" : "OpenCode"} settings</button>
      <button className={item} onClick={() => { setDrawer(false); doing(turnOnNotifications(), "Turning on notifications…", "Notifications are on"); }}><Bell size={18} />Turn on notifications</button>
      <button className={item} onClick={() => { setDrawer(false); setLinking(true); }}><KeyRound size={18} />InstaBox key</button>
      <button className={item} onClick={() => { setDrawer(false); setConnecting(true); }}><Plug size={18} />Connections</button>
      <button className={item} onClick={() => { setDrawer(false); setServerKeys(true); }}><KeySquare size={18} />Server keys</button>
      <button className={item} onClick={() => { setDrawer(false); setChanging(true); }}><Bot size={18} />Change password</button>
      <button className={item} onClick={() => { setDrawer(false); request("POST", "/logout").then(check); }}><Lock size={18} />Lock the app</button>
      <p className="px-3 pb-1 pt-4 text-xs text-dim">Chats</p>
      {!listed && <div className="px-3"><Skeleton lines={4} /></div>}
      {sessions.map((s) => <button key={s.id} aria-current={s.id === id || undefined} className={`${item} shrink-0 ${s.id === id ? "bg-card" : ""}`} onClick={() => go("chat", s.id)}><span className="truncate">{plain(s.title) || "Untitled chat"}</span></button>)}
    </nav>
  );
  return (
    <div className="flex h-full">
      {linking && <Connection onClose={() => setLinking(false)} onSaved={() => location.reload()} />}
      {serverKeys && <ServerKeys onClose={() => { setServerKeys(false); setRound((n) => n + 1); }} />}
      {connecting && <Connections onClose={() => { setConnecting(false); setRound((n) => n + 1); history.replaceState(null, "", "/"); }} />}
      <Progress />
      {renaming !== null && (
        <Sheet title="Rename chat" onClose={() => setRenaming(null)}>
          <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (renaming.trim()) rename(renaming.trim()); }}>
            <input aria-label="Chat name" autoFocus value={renaming} onChange={(e) => setRenaming(e.target.value)} className={inputClass} />
            <Button tone="go" disabled={!renaming.trim()}>Save name</Button>
          </form>
        </Sheet>
      )}
      {deleting && <Sheet title="Delete chat" onClose={() => setDeleting(false)}><p className="mb-3 text-sm text-dim">This chat will be gone for good.</p><Button tone="bad" onClick={remove}>Delete chat for good</Button></Sheet>}
      {changing && <ChangePassword onClose={() => setChanging(false)} />}
      <aside className="hidden md:block">{nav}</aside>
      {/* Swipe it left to close. */}
      <Drawer direction="left" open={drawer} onOpenChange={setDrawer}>
        <DrawerContent aria-describedby={undefined} className="data-[vaul-drawer-direction=left]:w-72 md:hidden"><DrawerTitle className="sr-only">Chats and settings</DrawerTitle>{nav}</DrawerContent>
      </Drawer>
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-16 items-center gap-2 px-3 pt-[env(safe-area-inset-top)]">
          <button aria-label="Menu" onClick={() => setDrawer(true)} className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-side md:hidden"><Menu size={20} /></button>
          <div className="min-w-0 flex-1 text-center">
            <h1 className="truncate font-semibold">{view === "chat" ? (name || "New chat") : view === "instabox" ? "InstaBox" : view === "perch" ? "Perch settings" : "OpenCode settings"}</h1>
            <p className={`flex items-center justify-center gap-1.5 text-xs ${machine === "on" && !coming ? "text-dim" : "text-warn"}`}>
              <span aria-hidden className={`size-1.5 rounded-full ${machine === "on" && !coming ? "bg-accent" : "animate-pulse bg-warn"}`} />
              <span>{coming || machine === "waking" ? "Waking…" : machine === "on" ? "Connected" : machine === "paused" ? "Paused" : "Not answering"}</span>
            </p>
          </div>
          {/* On an empty new chat there is nothing for these to do, so they are not shown; the space is kept so the title stays centred. */}
          <div className={`flex shrink-0 rounded-full border border-line bg-side ${view === "chat" && !id ? "invisible" : ""}`}>
            <button aria-label="Start a new one" onClick={() => go("chat", "")} className="grid size-11 place-items-center rounded-full"><SquarePen size={18} /></button>
            {view === "chat" && id && (
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger aria-label="Chat options" className="grid size-11 place-items-center rounded-full"><MoreVertical size={18} /></DropdownMenuTrigger>
                <DropdownMenuContent align="end" sideOffset={6} className="w-56 rounded-3xl p-2">
                  <DropdownMenuItem className={item} onSelect={() => setRenaming(name)}><Pencil size={18} />Rename</DropdownMenuItem>
                  <DropdownMenuItem className={item} onSelect={copy}><Copy size={18} />Copy chat</DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" className={item} onSelect={() => setDeleting(true)}><Trash2 size={18} />Delete chat</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </header>
        {link && view === "chat" && <p role="status" className="mx-4 break-words rounded-xl border border-warn p-3 text-sm">{link}</p>}
        {!link && machine !== "on" && view === "chat" && <div className="mx-4 flex flex-wrap items-center gap-2 rounded-xl border border-warn p-3 text-sm"><span className="basis-full">The server is not answering.</span><Button onClick={() => act("resume")}>Wake it</Button><Button onClick={reloadList}>Try again</Button></div>}
        {view === "chat" && <Chat key={`${using}-${deleted}`} round={round} id={id} setId={setId} reloadList={reloadList} waiting={!!link} />}
        {view === "instabox" && <InstaBox machine={machine} setMachine={(m) => act(m === "paused" ? "suspend" : "resume")} />}
        {view === "opencode" && <OpenCode />}
        {view === "perch" && <Perch onOpen={(chat) => go("chat", chat)} onChanged={reloadList} />}
      </main>
    </div>
  );
}
