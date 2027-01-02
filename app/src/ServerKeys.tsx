import { useCallback, useEffect, useState } from "react";
import { request } from "./engine";
import { Button, inputClass, Sheet, Skeleton, toast, Twice } from "./ui";

type List = { names: string[]; waiting: boolean };
const reason = (x: Error) => /"error":"([^"]+)"/.exec(x.message)?.[1] ?? x.message;
/** "openai" becomes OPENAI_API_KEY, the kind of name OpenCode is given when it starts. */
const full = (typed: string) => {
  const name = typed.trim().toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return !name || name.endsWith("_API_KEY") ? name : name + "_API_KEY";
};

/** Keys written into .bashrc on the server. They can be saved and removed, never read back. */
export function ServerKeys({ onClose }: { onClose: () => void }) {
  const [names, setNames] = useState<string[]>();
  const [name, setName] = useState("");
  const [key, setKey] = useState("");
  const [typingKey, setTypingKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    request<List>("GET", "/server-keys").then((l) => setNames(l.names), (x) => setError(reason(x)));
  }, []);
  useEffect(load, [load]);
  const send = (body: { act: "save" | "remove"; name: string; key?: string }) => {
    setSaving(true);
    request<List>("POST", "/server-keys", body).then((l) => {
      setNames(l.names); setError("");
      if (body.act === "save") { setName(""); setKey(""); setTypingKey(false); }
      toast(`${body.act === "save" ? "Saved" : "Removed"}. OpenCode restarts ${l.waiting ? "when the running task ends" : "now"}.`);
    }, (x) => setError(reason(x))).finally(() => setSaving(false));
  };
  return (
    <Sheet title="Server keys" onClose={onClose}>
      <p className="mb-3 text-sm text-dim">Saved in .bashrc on your server. Agents working on the server can read them.</p>
      {error && <p role="alert" className="mb-3 break-words text-sm text-bad">{error}</p>}
      {/* One secret box at a time, so a browser's fill-in card can be used for each step. */}
      {!typingKey ? (
        <form key="name" className="grid gap-2" onSubmit={(e) => { e.preventDefault(); setError(full(name) ? "" : "Enter a name first"); if (full(name)) setTypingKey(true); }}>
          <label className="block text-sm">Name<input aria-label="Key name" type="password" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={name} onChange={(e) => setName(e.target.value)} className={inputClass} /></label>
          <Button tone="go" primary>Continue</Button>
        </form>
      ) : (
        <form key="value" className="grid gap-2" onSubmit={(e) => { e.preventDefault(); if (!key.trim()) setError("Enter the key first"); else if (!saving) send({ act: "save", name: full(name), key: key.trim() }); }}>
          <p className="break-all text-xs text-dim">Saved as {full(name)}</p>
          <label className="block text-sm">Key<input aria-label="Key value" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} className={inputClass} /></label>
          <Button tone="go" primary disabled={saving}>{saving ? "Working…" : "Save key"}</Button>
        </form>
      )}
      {typingKey && <div className="mt-2 grid"><Button disabled={saving} onClick={() => { setTypingKey(false); setKey(""); setError(""); }}>Back</Button></div>}
      <div className="mt-4 grid gap-2">
        {!names && !error && <Skeleton lines={3} />}
        {!names && error && <Button onClick={load}>Try again</Button>}
        {names?.length === 0 && <p className="text-sm text-dim">No keys saved yet.</p>}
        {names?.map((n) => (
          <section key={n} aria-label={n} className="flex flex-wrap items-center gap-2 rounded-xl border border-line p-3">
            <b className="min-w-0 flex-1 break-all text-sm">{n}</b>
            <Twice disabled={saving} onClick={() => send({ act: "remove", name: n })}>Remove</Twice>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
