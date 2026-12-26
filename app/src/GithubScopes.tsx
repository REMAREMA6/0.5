import { useState } from "react";
import { Button } from "./ui";

type Scope = [name: string, what: string, under?: Scope[]];

/** GitHub's permissions for an OAuth app, grouped the way its token page groups them. */
const SCOPES: Scope[] = [
  ["repo", "Read and change code in public and private repositories", [["repo:status", "Commit statuses"], ["repo_deployment", "Deployment statuses"], ["public_repo", "Public repositories only"], ["repo:invite", "Accept or decline invitations"], ["security_events", "Security alerts"]]],
  ["workflow", "Change GitHub Actions workflow files"],
  ["write:packages", "Publish packages", [["read:packages", "Download packages"]]],
  ["delete:packages", "Delete packages"],
  ["admin:org", "Full control of organisations and teams", [["write:org", "Change membership and projects"], ["read:org", "See membership and teams"]]],
  ["admin:public_key", "Full control of your SSH keys", [["write:public_key", "Add keys"], ["read:public_key", "See keys"]]],
  ["admin:repo_hook", "Full control of repository webhooks", [["write:repo_hook", "Add and test webhooks"], ["read:repo_hook", "See webhooks"]]],
  ["admin:org_hook", "Full control of organisation webhooks"],
  ["gist", "Create and change gists"],
  ["notifications", "Read notifications and mark them read"],
  ["user", "Read and change your profile", [["read:user", "Read your profile"], ["user:email", "See your email addresses"], ["user:follow", "Follow and unfollow people"]]],
  ["delete_repo", "Delete repositories"],
  ["write:discussion", "Read and write team discussions", [["read:discussion", "Read team discussions"]]],
  ["admin:enterprise", "Full control of enterprise accounts", [["manage_runners:enterprise", "Enterprise runners"], ["manage_billing:enterprise", "Enterprise billing"], ["read:enterprise", "See enterprise details"]]],
  ["read:audit_log", "Read the audit log"],
  ["codespace", "Create and manage Codespaces", [["codespace:secrets", "Codespaces secrets"]]],
  ["copilot", "Manage Copilot settings", [["manage_billing:copilot", "Copilot seats and billing"]]],
  ["project", "Read and change projects", [["read:project", "See projects"]]],
  ["admin:gpg_key", "Full control of your GPG keys", [["write:gpg_key", "Add GPG keys"], ["read:gpg_key", "See GPG keys"]]],
  ["admin:ssh_signing_key", "Full control of your SSH signing keys", [["write:ssh_signing_key", "Add signing keys"], ["read:ssh_signing_key", "See signing keys"]]],
];

export function GithubScopes({ saved, onContinue, onBack }: { saved: string; onContinue: (scope: string) => void; onBack: () => void }) {
  const [on, setOn] = useState(() => new Set(saved.split(/\s+/).filter(Boolean)));
  const toggle = (name: string) => setOn((old) => { const next = new Set(old); if (!next.delete(name)) next.add(name); return next; });
  const every = SCOPES.every(([name]) => on.has(name));
  // A ticked group already includes what is under it.
  const chosen = SCOPES.flatMap(([name, , under = []]) => (on.has(name) ? [name] : under.map(([child]) => child).filter((child) => on.has(child))));
  const row = ([name, what]: Scope, parent?: string) => {
    const covered = !!parent && on.has(parent);
    return (
      <label key={name} className={`flex min-h-11 items-start gap-3 py-2 ${parent ? "pl-8" : ""}`}>
        <input type="checkbox" className="mt-0.5 size-5 shrink-0" checked={covered || on.has(name)} disabled={covered} onChange={() => toggle(name)} />
        <span className="min-w-0 text-sm"><b className="font-medium">{name}</b><span className="block text-dim">{what}</span></span>
      </label>
    );
  };
  return (
    <div>
      <label className="flex min-h-11 items-center gap-3 border-b border-line text-sm font-medium">
        <input type="checkbox" className="size-5" checked={every} onChange={() => setOn(new Set(every ? [] : SCOPES.map(([name]) => name)))} />
        Select all
      </label>
      {SCOPES.map((s) => <div key={s[0]} className="border-b border-line">{row(s)}{s[2]?.map((child) => row(child, s[0]))}</div>)}
      <div className="sticky -bottom-4 grid grid-cols-2 gap-2 bg-side py-3">
        <Button onClick={onBack}>Back</Button>
        <Button tone="go" disabled={!chosen.length} onClick={() => onContinue(chosen.join(" "))}>Continue</Button>
      </div>
    </div>
  );
}
