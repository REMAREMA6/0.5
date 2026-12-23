import { Box, Menu, PanelRight, Plus, Server, Settings as Cog, MoreHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { Changes, Chat, type Demo } from "./Chat";
import { Composer, type Choice } from "./Composer";
import { chats, models } from "./data";
import { InstaBox } from "./InstaBox";
import { OpenCode } from "./OpenCode";
import { Actions } from "./ops";
import { machineText, Settings, type Machine } from "./Screens";
import { Button, Sheet } from "./ui";

type View = "login" | "chat" | "instabox" | "opencode" | "settings";
const titles: Record<View, string> = { login: "", chat: "", instabox: "InstaBox", opencode: "OpenCode", settings: "Settings" };
const fromHash = (): View => (location.hash.slice(1) in titles ? (location.hash.slice(1) as View) : "login");

export default function App() {
  const [view, setView] = useState<View>(fromHash);
  const [demo, setDemo] = useState<Demo>("new");
  const [machine, setMachine] = useState<Machine>("on");
  const [task, setTask] = useState("");
  const [list, setList] = useState(chats);
  const [choice, setChoice] = useState<Choice>({ agent: "build", model: models[0].id });
  const [drawer, setDrawer] = useState(false);
  const [panel, setPanel] = useState(false);
  const [edit, setEdit] = useState<{ old: string; name: string } | null>(null);

  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { let t = 0; const on = (e: Event) => { setNote((e as CustomEvent).detail); clearTimeout(t); t = window.setTimeout(() => setNote(""), 4000); }; addEventListener("toast", on); return () => removeEventListener("toast", on); }, []);
  useEffect(() => { const on = () => setView(fromHash()); addEventListener("hashchange", on); return () => removeEventListener("hashchange", on); }, []);
  const go = (v: View) => { location.hash = v; setView(v); setDrawer(false); };
  const open = (text: string, d: Demo) => { setTask(text); setDemo(d); go("chat"); };
  const show = (s: string) => {
    if (s in machineText) { setMachine(s as Machine); setDemo("new"); go("chat"); }
    else open(task || chats[0], s as Demo);
  };

  if (view === "login")
    return (
      <main className="grid h-full place-items-center p-6">
        <div className="w-full max-w-xs text-center">
          <h1 className="font-display text-5xl text-accent">0.5</h1>
          <p className="mb-6 mt-2 text-dim">Your server, from anywhere.</p>
          <input aria-label="Password" type="password" readOnly placeholder="Password" className="mb-3 min-h-11 w-full rounded-lg border border-line bg-card px-3" />
          <div className="grid"><Button tone="go" onClick={() => go("chat")}>Unlock</Button></div>
          <p className="mt-4 text-xs text-dim">Preview: no password needed, nothing is connected.</p>
        </div>
      </main>
    );

  const item = "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm hover:bg-card";
  const nav = (
    <nav className="flex h-full w-72 flex-col gap-1 overflow-auto border-r border-line bg-side p-2">
      <p className="px-3 py-2 font-display text-2xl">0.5</p>
      <button className={`${item} bg-card`} onClick={() => { setDemo("new"); go("chat"); }}><Plus size={18} />New chat</button>
      <button className={item} onClick={() => go("instabox")}><Server size={18} />InstaBox</button>
      <button className={item} onClick={() => go("opencode")}><Box size={18} />OpenCode</button>
      <button className={item} onClick={() => go("settings")}><Cog size={18} />Settings</button>
      <p className="px-3 pb-1 pt-4 text-xs text-dim">Chats</p>
      <input aria-label="Search chats" placeholder="Search chats" value={search} onChange={(e) => setSearch(e.target.value)} className="min-h-11 w-full shrink-0 rounded-lg border border-line bg-bg px-3 text-sm" />
      {list.filter((c) => c.toLowerCase().includes(search.toLowerCase())).map((c) => (
        <div key={c} className="flex items-center">
          <button className={`${item} min-w-0`} onClick={() => open(c, "done")}><span className="truncate">{c}</span></button>
          <button aria-label={`Options for ${c}`} className="grid size-11 shrink-0 place-items-center text-dim" onClick={() => { setEdit({ old: c, name: c }); setDrawer(false); }}><MoreHorizontal size={16} /></button>
        </div>
      ))}
    </nav>
  );

  const inChat = view === "chat" && demo !== "new";
  const blocked = machine !== "on";
  return (
    <div className="flex h-full">
      <aside className="hidden md:block">{nav}</aside>
      {drawer && <div className="fixed inset-0 z-20 flex bg-black/60 md:hidden" onClick={() => setDrawer(false)}><div onClick={(e) => e.stopPropagation()}>{nav}</div></div>}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 items-center gap-2 px-2">
          <button aria-label="Menu" onClick={() => setDrawer(true)} className="grid size-11 place-items-center md:hidden"><Menu size={20} /></button>
          <h1 className="min-w-0 flex-1 truncate font-medium">{inChat ? task : titles[view]}</h1>
          <button onClick={() => go("instabox")} className="flex min-h-11 items-center gap-2 rounded-full border border-line px-3 text-xs">
            <span className={`size-2 rounded-full ${machine === "on" ? "bg-accent" : "bg-warn"}`} />{machineText[machine]}
          </button>
          {inChat && <button aria-label="Changes" onClick={() => setPanel(true)} className="grid size-11 place-items-center lg:hidden"><PanelRight size={20} /></button>}
        </header>
        {view === "chat" && (
          <>
            {blocked && (
              <div className="mx-4 rounded-xl border border-warn p-3 text-sm">
                <b>{machineText[machine]}.</b> {machine === "out-of-hours" ? "It runs again next month. I won't keep retrying." : machine === "unreachable" ? "Open InstaBox to restart it." : "Your message is kept and sent once, when the server is ready."}
              </div>
            )}
            <div className="flex min-h-0 flex-1">
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex-1 overflow-auto">
                  {demo === "new"
                    ? <div className="grid h-full place-items-center p-6 text-center"><h2 className="font-display text-3xl md:text-4xl">What are we changing today?</h2></div>
                    : <Chat demo={demo} setDemo={setDemo} task={task} />}
                </div>
                <Composer choice={choice} setChoice={setChoice} running={demo === "running"} onStop={() => setDemo("stopped")}
                  onSend={(t) => { setTask(t); setDemo("running"); if (machine === "paused") setMachine("waking"); }} />
              </div>
              {inChat && <aside className="hidden w-72 overflow-auto border-l border-line p-4 lg:block"><Changes /></aside>}
            </div>
            {panel && <Sheet title="Changes" onClose={() => setPanel(false)}><Changes /></Sheet>}
          </>
        )}
        {view === "instabox" && <InstaBox machine={machine} setMachine={setMachine} />}
        {view === "opencode" && <OpenCode />}
        {view === "settings" && <Settings show={show} lock={() => go("login")} />}
      </main>
      {note && <p role="status" className="fixed inset-x-3 top-3 z-40 mx-auto max-w-md break-words rounded-xl border border-accent bg-card p-3 text-sm">{note}</p>}
      {edit && (
        <Sheet title="Chat" onClose={() => setEdit(null)}>
          <input aria-label="Chat name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className="mb-3 min-h-11 w-full rounded-lg border border-line bg-bg px-3" />
          <div className="flex gap-2">
            <Button tone="go" onClick={() => { setList(list.map((x) => (x === edit.old ? edit.name || x : x))); setEdit(null); }}>Rename</Button>
            <Button tone="bad" onClick={() => { setList(list.filter((x) => x !== edit.old)); setEdit(null); }}>Delete chat</Button>
          </div>
          <div className="mt-4"><Actions about={edit.old} actions={[["Share", "POST /session/{sessionID}/share"], ["Stop sharing", "DELETE /session/{sessionID}/share"], ["Branch", "POST /session/{sessionID}/fork"], ["Shorten", "POST /session/{sessionID}/summarize"], ["Helper chats", "GET /session/{sessionID}/children"], ["Background work", "POST /experimental/session/{sessionID}/background"], ["Set up project notes", "POST /session/{sessionID}/init"]]} /></div>
        </Sheet>
      )}
    </div>
  );
}
