import { useCallback, useEffect, useState } from "react";
import { request } from "./engine";
import { GithubScopes } from "./GithubScopes";
import { Button, inputClass, Sheet, Twice } from "./ui";

type OAuth = { id: string; label: string; callback: string; slug: boolean; scope: string; ready: boolean; connected: boolean };
type Model = { id: string; label: string; get: string; saved: boolean };
type List = { oauth: OAuth[]; keys: { id: string; base: string }[]; models: Model[] };

const WHERE: Record<string, [string, string]> = {
  cloudflare: ["https://dash.cloudflare.com/?to=/:account/oauth-clients", "Manage account → OAuth clients → Create client"],
  vercel: ["https://vercel.com/dashboard/integrations/console", "Integrations Console → Create"],
  github: ["https://github.com/settings/applications/new", "New OAuth App"],
  google: ["https://console.cloud.google.com/apis/credentials", "Create credentials → OAuth client ID → Web application"],
};
const reason = (x: Error) => /"error":"([^"]+)"/.exec(x.message)?.[1] ?? x.message;
const act = (body: unknown) => request<{ url?: string }>("POST", "/connections", body);

function Setup({ service, onSaved, onError }: { service: OAuth; onSaved: () => void; onError: (e: string) => void }) {
  const [data, setData] = useState({ clientId: "", clientSecret: "", slug: "", scope: service.scope });
  const field = (key: keyof typeof data, label: string, type = "text") => (
    <label className="block text-sm">{label}<input aria-label={`${service.label} ${label}`} type={type} autoComplete="off" value={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.value })} className={inputClass} /></label>
  );
  const [link, how] = WHERE[service.id];
  return (
    <form className="mt-2 grid gap-2" onSubmit={(e) => { e.preventDefault(); act({ act: "app", name: service.id, data }).then(onSaved, (x) => onError(reason(x))); }}>
      <p className="text-sm text-dim">Once only: <a className="inline-block py-2 underline" href={link} target="_blank" rel="noreferrer">{how}</a>, with this redirect URL:</p>
      <p className="select-all break-all rounded-lg border border-line p-2 text-xs">{service.callback}</p>
      {field("clientId", "Client ID")}
      {field("clientSecret", "Client secret", "password")}
      {service.slug ? field("slug", "Integration URL slug") : service.id !== "github" && field("scope", "Permissions (scopes)")}
      <Button tone="go">Save</Button>
    </form>
  );
}

function ModelKey({ model, onChange, onError }: { model: Model; onChange: () => void; onError: (e: string) => void }) {
  const [key, setKey] = useState("");
  const [saving, setSaving] = useState(false);
  const send = (body: unknown) => { setSaving(true); act(body).then(() => { setKey(""); onError(""); onChange(); }, (x) => onError(reason(x))).finally(() => setSaving(false)); };
  return (
    <section aria-label={model.label} className="rounded-xl border border-line p-3">
      <div className="flex flex-wrap items-center gap-2">
        <b className="flex-1 text-sm">{model.label}{model.saved && <span className="ml-2 font-normal text-accent">Saved</span>}</b>
        {model.saved ? <Twice disabled={saving} onClick={() => send({ act: "remove", name: model.id })}>Remove</Twice> : <a className="inline-flex min-h-11 items-center text-sm underline" href={model.get} target="_blank" rel="noreferrer">Get a key</a>}
      </div>
      {!model.saved && (
        <form className="mt-2 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); send({ act: "key", data: { name: model.id, key } }); }}>
          <label className="block min-w-0 flex-1 text-sm">Key<input aria-label={`${model.label} key`} type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} className={inputClass} /></label>
          <Button tone="go" disabled={saving || !key.trim()}>{saving ? "Saving…" : "Save"}</Button>
        </form>
      )}
    </section>
  );
}

export function Connections({ onClose }: { onClose: () => void }) {
  const [list, setList] = useState<List>();
  const [setting, setSetting] = useState("");
  const [error, setError] = useState(() => new URLSearchParams(location.search).get("connect_error") ?? "");
  const [key, setKey] = useState({ name: "", base: "", key: "" });
  const load = useCallback(() => { request<List>("GET", "/connections").then(setList, (x) => setError(reason(x))); }, []);
  useEffect(load, [load]);
  const [picking, setPicking] = useState<OAuth>();
  const connect = (name: string, scope?: string) => act({ act: "begin", name, data: { scope } }).then((r) => { if (r.url) location.href = r.url; }, (x) => setError(reason(x)));
  const remove = (name: string) => act({ act: "remove", name }).then(load, (x) => setError(reason(x)));
  return (
    <Sheet title={picking ? "GitHub permissions" : "Connections"} onClose={onClose}>
      {picking && <GithubScopes saved={picking.scope} onBack={() => setPicking(undefined)} onContinue={(scope) => connect(picking.id, scope)} />}
      <div className={picking ? "hidden" : "grid gap-3"}>
        {error && <p role="alert" className="break-words text-sm text-bad">{error}</p>}
        <h3 className="text-sm font-medium">Models</h3>
        {list?.models.map((m) => <ModelKey key={m.id} model={m} onChange={load} onError={setError} />)}
        {list?.models.some((m) => m.id === "groq") && <p className="text-xs text-dim">The Groq key also writes your voice notes.</p>}
        <h3 className="mt-2 text-sm font-medium">Sign-ins</h3>
        {list?.oauth.map((s) => (
          <section key={s.id} aria-label={s.label} className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center gap-2">
              <b className="flex-1 text-sm">{s.label}{s.connected && <span className="ml-2 font-normal text-accent">Connected</span>}</b>
              {s.ready && <Button tone={s.connected ? "plain" : "go"} onClick={() => (s.id === "github" ? setPicking(s) : connect(s.id))}>{s.connected ? "Reconnect" : "Connect"}</Button>}
              {s.ready ? <Twice onClick={() => remove(s.id)}>Remove</Twice> : <Button onClick={() => setSetting(setting === s.id ? "" : s.id)}>Set up</Button>}
            </div>
            {setting === s.id && !s.ready && <Setup service={s} onSaved={() => { setSetting(""); setError(""); load(); }} onError={setError} />}
          </section>
        ))}
        <h3 className="mt-2 text-sm font-medium">Other services, by key</h3>
        {list?.keys.map((k) => (
          <div key={k.id} className="flex items-center gap-2 rounded-xl border border-line p-3">
            <p className="min-w-0 flex-1 text-sm"><b>{k.id}</b><span className="block truncate text-dim">{k.base}</span></p>
            <Twice onClick={() => remove(k.id)}>Remove</Twice>
          </div>
        ))}
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); act({ act: "key", data: key }).then(() => { setKey({ name: "", base: "", key: "" }); setError(""); load(); }, (x) => setError(reason(x))); }}>
          <label className="block text-sm">Name<input aria-label="Service name" placeholder="for example sanity" value={key.name} onChange={(e) => setKey({ ...key, name: e.target.value })} className={inputClass} /></label>
          <label className="block text-sm">API address<input aria-label="API address" placeholder="https://…" value={key.base} onChange={(e) => setKey({ ...key, base: e.target.value })} className={inputClass} /></label>
          <label className="block text-sm">Key<input aria-label="Service key" type="password" autoComplete="off" value={key.key} onChange={(e) => setKey({ ...key, key: e.target.value })} className={inputClass} /></label>
          <Button tone="go">Add key</Button>
        </form>
        <p className="text-xs text-dim">Keys and sign-ins stay on Cloudflare. The server gets what is newly connected the next time you open the app.</p>
      </div>
    </Sheet>
  );
}
