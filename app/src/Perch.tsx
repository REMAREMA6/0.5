import { useEffect, useState } from "react";
import { request } from "./engine";
import { Button, Card, inputClass, Page, toast } from "./ui";

type Chat = { id: string; title: string };
const problem = (e: Error) => /"error":"([^"]+)"/.exec(e.message)?.[1] ?? e.message;
/** Splits a typed command into its words, keeping quoted text together. */
const words = (text: string) => Array.from(text.matchAll(/"([^"]*)"|(\S+)/g), (m) => m[1] ?? m[2]);

/** Everything Perch has beyond the chat: account, usage, skills, any other command, connectors and past chats. */
export function Perch({ onOpen, onChanged }: { onOpen: (id: string) => void; onChanged: () => void }) {
  const [command, setCommand] = useState("");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mcp, setMcp] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [sure, setSure] = useState("");
  const list = () => request<Chat[]>("GET", "/pc/session").then(setChats, (e) => toast(problem(e)));
  useEffect(() => { list(); request("GET", "/pc/mcp-file").then((m) => setMcp(JSON.stringify(m, null, 2)), (e) => toast(problem(e))); }, []);

  const run = async (args: string[]) => {
    if (!args.length || busy) return;
    setBusy(true); setOutput("Running…");
    await request<{ output: string }>("POST", "/pc/cli", { args }).then((r) => setOutput(r.output || "Done."), (e) => setOutput(problem(e)));
    setBusy(false);
  };
  const saveMcp = () => {
    let value: unknown;
    try { value = JSON.parse(mcp); } catch { return toast("That is not valid JSON"); }
    request("PUT", "/pc/mcp-file", value).then(() => toast("Saved"), (e) => toast(problem(e)));
  };
  const remove = (id: string) => (sure === id ? request("DELETE", "/pc/session/" + id).then(() => { setSure(""); list(); onChanged(); }, (e) => toast(problem(e))) : setSure(id));

  return (
    <Page>
      <Card title="Commands">
        <div className="mb-3 flex flex-wrap gap-2">
          {([["Show account", ["status"]], ["Show usage", ["usage"]], ["Show skills", ["skills"]], ["Show all commands", ["help"]]] as const).map(([label, args]) => <Button key={label} disabled={busy} onClick={() => run([...args])}>{label}</Button>)}
        </div>
        <label className="block text-sm">Type a Perch command</label>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); run(words(command.replace(/^\s*perch\s+/, ""))); }}>
          <input aria-label="Perch command" value={command} onChange={(e) => setCommand(e.target.value)} placeholder="skills new my-skill" autoCapitalize="none" className={inputClass} />
          <Button tone="go" disabled={busy || !command.trim()}>Run command</Button>
        </form>
        {output && <pre aria-label="Output" className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-bg p-3 text-xs">{output}</pre>}
      </Card>
      <Card title="Connectors (MCP)">
        <textarea aria-label="Connectors file" rows={8} value={mcp} onChange={(e) => setMcp(e.target.value)} spellCheck={false} className="mb-3 w-full rounded-lg border border-line bg-bg p-3 font-mono text-xs" />
        <Button tone="go" onClick={saveMcp}>Save connectors</Button>
      </Card>
      <Card title="Perch chats">
        {!chats.length && <p className="text-sm text-dim">No chats yet.</p>}
        {chats.map((c) => (
          <div key={c.id} className="flex items-center gap-2 py-1">
            <button className="min-h-11 min-w-0 flex-1 truncate text-left text-sm" onClick={() => onOpen(c.id)}>{c.title}</button>
            <Button tone="bad" onClick={() => remove(c.id)}>{sure === c.id ? "Confirm delete" : "Delete chat"}</Button>
          </div>
        ))}
      </Card>
    </Page>
  );
}
