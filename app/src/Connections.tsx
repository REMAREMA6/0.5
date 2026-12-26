import { useCallback, useEffect, useState } from "react";
import { request } from "./engine";
import { Button, inputClass, Sheet } from "./ui";

type OAuth = { id: string; label: string; callback: string; slug: boolean; scope: string; ready: boolean; connected: boolean };
type List = { oauth: OAuth[]; keys: { id: string; base: string }[] };

const WHERE: Record<string, [string, string]> = {
  cloudflare: ["https://dash.cloudflare.com/?to=/:account/oauth-clients", "Manage account → OAuth clients → Create client"],
  vercel: ["https://vercel.com/dashboard/integrations/console", "Integrations Console → Create"],
  github: ["https://github.com/settings/applications/new", "New OAuth App"],
  google: ["https://console.cloud.google.com/apis/credentials", "Create credentials → OAuth client ID → Web application"],
};
/** Every permission GitHub offers an OAuth app. */
const FULL: Record<string, string> = { github: "repo workflow write:packages delete:packages admin:org admin:public_key admin:repo_hook admin:org_hook gist notifications user delete_repo write:discussion admin:enterprise read:audit_log codespace copilot project admin:gpg_key admin:ssh_signing_key" };
const reason = (x: Error) => /"error":"([^"]+)"/.exec(x.message)?.[1] ?? x.message;
const act = (body: unknown) => request<{ url?: string }>("POST", "/connections", body);

function Setup({ service, onSaved, onError }: { service: OAuth; onSaved: () => void; onError: (e: string) => void }) {
  const [data, setData] = useState({ clientId: "", clientSecret: "", slug: "", scope: service.scope });
  const field = (key: keyof typeof data, label: string, type = "text") => (
    <input aria-label={`${service.label} ${label}`} type={type} autoComplete="off" placeholder={label} value={data[key]} onChange={(e) => setData({ ...data, [key]: e.target.value })} className={inputClass} />
  );
  const [link, how] = WHERE[service.id];
  return (
    <form className="mt-2 grid gap-2" onSubmit={(e) => { e.preventDefault(); act({ act: "app", name: service.id, data }).then(onSaved, (x) => onError(reason(x))); }}>
      <p className="text-sm text-dim">Once only: <a className="underline" href={link} target="_blank" rel="noreferrer">{how}</a>, with this redirect URL:</p>
      <p className="select-all break-all rounded-lg border border-line p-2 text-xs">{service.callback}</p>
      {field("clientId", "Client ID")}
      {field("clientSecret", "Client secret", "password")}
      {service.slug ? field("slug", "Integration URL slug") : field("scope", "Permissions (scopes)")}
      {FULL[service.id] && (
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-5" checked={data.scope === FULL[service.id]} onChange={(e) => setData({ ...data, scope: e.target.checked ? FULL[service.id] : service.scope })} />
          Full access, including deleting repositories
        </label>
      )}
      <Button tone="go">Save</Button>
    </form>
  );
}

export function Connections({ onClose }: { onClose: () => void }) {
  const [list, setList] = useState<List>();
  const [setting, setSetting] = useState("");
  const [error, setError] = useState(() => new URLSearchParams(location.search).get("connect_error") ?? "");
  const [key, setKey] = useState({ name: "", base: "", key: "" });
  const load = useCallback(() => { request<List>("GET", "/connections").then(setList, (x) => setError(reason(x))); }, []);
  useEffect(load, [load]);
  const connect = (name: string) => act({ act: "begin", name }).then((r) => { if (r.url) location.href = r.url; }, (x) => setError(reason(x)));
  const remove = (name: string) => act({ act: "remove", name }).then(load, (x) => setError(reason(x)));
  return (
    <Sheet title="Connections" onClose={onClose}>
      <div className="grid gap-3">
        {error && <p role="alert" className="break-words text-sm text-bad">{error}</p>}
        {list?.oauth.map((s) => (
          <section key={s.id} aria-label={s.label} className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center gap-2">
              <b className="flex-1 text-sm">{s.label}{s.connected && <span className="ml-2 font-normal text-accent">Connected</span>}</b>
              {s.ready && <Button tone={s.connected ? "plain" : "go"} onClick={() => connect(s.id)}>{s.connected ? "Reconnect" : "Connect"}</Button>}
              {s.ready ? <Button tone="bad" onClick={() => remove(s.id)}>Remove</Button> : <Button onClick={() => setSetting(setting === s.id ? "" : s.id)}>Set up</Button>}
            </div>
            {setting === s.id && !s.ready && <Setup service={s} onSaved={() => { setSetting(""); setError(""); load(); }} onError={setError} />}
          </section>
        ))}
        <h3 className="mt-2 text-sm font-medium">Other services, by key</h3>
        {list?.keys.map((k) => (
          <div key={k.id} className="flex items-center gap-2 rounded-xl border border-line p-3">
            <p className="min-w-0 flex-1 text-sm"><b>{k.id}</b><span className="block truncate text-dim">{k.base}</span></p>
            <Button tone="bad" onClick={() => remove(k.id)}>Remove</Button>
          </div>
        ))}
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); act({ act: "key", data: key }).then(() => { setKey({ name: "", base: "", key: "" }); setError(""); load(); }, (x) => setError(reason(x))); }}>
          <input aria-label="Service name" placeholder="Name, for example sanity" value={key.name} onChange={(e) => setKey({ ...key, name: e.target.value })} className={inputClass} />
          <input aria-label="API address" placeholder="API address, https://…" value={key.base} onChange={(e) => setKey({ ...key, base: e.target.value })} className={inputClass} />
          <input aria-label="Service key" type="password" autoComplete="off" placeholder="Key" value={key.key} onChange={(e) => setKey({ ...key, key: e.target.value })} className={inputClass} />
          <Button tone="go">Add key</Button>
        </form>
        <p className="text-xs text-dim">Keys and sign-ins stay on Cloudflare. The server gets what is newly connected the next time you open the app.</p>
      </div>
    </Sheet>
  );
}
