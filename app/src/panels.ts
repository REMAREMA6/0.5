import { sources, type Source } from "./live-data";
import type { Action } from "./ops";

export type Block = { title: string; note?: string; rows?: string[]; row?: Action[]; actions?: Action[]; from?: Source };
const live = (from: Source, block: Block): Block => ({ ...block, from });
const b = (title: string, rows: string[], row: Action[], actions: Action[] = [], note?: string): Block => ({ title, rows, row, actions, note });
const M = "/v1/machines/{id}";
const O = "/v1/orgs/{id}";

export const opencodePanels: Record<string, Block[]> = {
  "Server": [
    b("OpenCode 1.19.6", [], [], [["Health", "GET /global/health"], ["Update", "POST /global/upgrade"], ["Reload", "POST /global/dispose"], ["Reload this folder", "POST /instance/dispose"], ["Paths", "GET /path"], ["Write a log line", "POST /log"]], "Restarting the program itself is under InstaBox, Machine."),
    b("Code tools", [], [], [["Formatters", "GET /formatter"], ["Code intelligence", "GET /lsp"], ["Tools", "GET /experimental/tool"], ["References", "GET /api/reference"]]),
  ],
  "MCP servers": [
    live(sources.mcp, b("MCP servers", ["github", "filesystem"], [["Connect", "POST /mcp/{name}/connect"], ["Disconnect", "POST /mcp/{name}/disconnect"], ["Sign in", "POST /mcp/{name}/auth/authenticate"], ["Sign out", "DELETE /mcp/{name}/auth"]], [["Add a server", "POST /mcp"], ["Refresh status", "GET /mcp"], ["Resources", "GET /experimental/resource"]])),
  ],
  "Providers": [
    live(sources.providers, b("Providers", ["opencode", "token-proxy (Kilo)", "token-proxy (NVIDIA)"], [["Set key", "PUT /auth/{providerID}"], ["Sign in", "POST /provider/{providerID}/oauth/authorize"], ["Remove key", "DELETE /auth/{providerID}"]], [["All providers", "GET /provider"], ["Sign-in methods", "GET /provider/auth"], ["All models", "GET /api/model"]])),
    b("Integrations", [], [], [["List", "GET /api/integration"], ["Connect with a key", "POST /api/integration/{integrationID}/connect/key"], ["Connect by sign-in", "POST /api/integration/{integrationID}/connect/oauth"]]),
  ],
  "Project": [
    live(sources.projects, b("Projects", ["/home/project"], [["Details", "PATCH /project/{projectID}"], ["Folders", "GET /project/{projectID}/directories"]], [["All projects", "GET /project"], ["Start git here", "POST /project/git/init"]])),
    b("Files", [], [], [["Browse", "GET /file"], ["Open a file", "GET /file/content"], ["Find a file", "GET /find/file"], ["Search text", "GET /find"], ["Find a symbol", "GET /find/symbol"]]),
    b("Git", [], [], [["Status", "GET /vcs/status"], ["Differences", "GET /vcs/diff"], ["Apply a patch", "POST /vcs/apply"]]),
    live(sources.worktrees, b("Worktrees", ["try-new-login"], [["Reset", "POST /experimental/worktree/reset"], ["Remove", "DELETE /experimental/worktree"]], [["New worktree", "POST /experimental/worktree"]])),
    b("Workspaces", [], [], [["List", "GET /experimental/workspace"], ["New", "POST /experimental/workspace"], ["Move a chat", "POST /experimental/control-plane/move-session"]]),
  ],
};

export const instaboxPanels: Record<string, Block[]> = {
  "Monitor": [
    b("This machine", [], [], [["Processes", `GET ${M}/processes`], ["CPU, memory, network", `GET ${M}/metrics`], ["Disk space", `GET ${M}/disk`], ["Logs", `GET ${M}/logs`], ["Command history", `GET ${M}/history`], ["Usage", `GET ${M}/usage`]]),
    b("Keep awake", [], [], [["Keep awake", `PUT ${M}/activity-leases/{leaseID}`], ["Release", `DELETE ${M}/activity-leases/{leaseID}`], ["Wake", `POST ${M}/wake`]]),
  ],
  "Snapshots": [
    live(sources.snapshots, b("Snapshots", ["before-upgrade, 22 Dec"], [["Details", "GET /v1/snapshots/{id}"], ["Look inside", "GET /v1/snapshots/{id}/files"], ["Delete", "DELETE /v1/snapshots/{id}"]], [["Save a snapshot", `POST ${M}/snapshots`], ["Restore", `POST ${M}/restore`], ["List", "GET /v1/snapshots"]])),
  ],
  "Access": [
    b("Terminal and SSH", [], [], [["Open terminal", `POST ${M}/access`], ["SSH details", `GET ${M}/connection-info`], ["SSH certificate", `POST ${M}/connections`], ["New SSH token", `POST ${M}/ssh-tokens`], ["SSH tokens", `GET ${M}/ssh-tokens`], ["Revoke all tokens", `DELETE ${M}/ssh-tokens`]]),
    b("Desktop", [], [], [["Start desktop", `POST ${M}/desktop`], ["Watch or use it", `POST ${M}/desktop/stream`], ["Close all desktop links", `DELETE ${M}/desktop/stream`]]),
    live(sources.ports, b("Ports", ["4096  OpenCode"], [["Remove", `DELETE ${M}/ports/{port}`]], [["Publish a port", `POST ${M}/ports`], ["All ports", "GET /v1/ports"], ["Install port helper", `POST ${M}/port-agent`]])),
    b("App", [], [], [["Status", `GET ${M}/app`], ["Open", `POST ${M}/app/open`], ["Retry", `POST ${M}/app/retry`]]),
  ],
  "Files": [
    b("Files", [], [], [["Open", `GET ${M}/files`], ["Edit", `PUT ${M}/files`], ["Download", `GET ${M}/files/content`], ["Browse a folder", `GET ${M}/files`], ["Upload", `POST ${M}/files/upload-url`]], "There is no delete operation. Delete with a command under Machine."),
  ],
  "Secrets": [
    b("Secrets for this machine", [], [], [["See", `GET ${M}/secrets`], ["Choose", `PATCH ${M}/secrets`], ["Send again", `POST ${M}/secrets`], ["Identities", `GET ${M}/identities`], ["Set identities", `PUT ${M}/identities`]]),
    b("Vault", [], [], [["List", "GET /v1/vault"], ["Add", "PUT /v1/vault/{name}"], ["Import", "POST /v1/vault/import"], ["Delete", "DELETE /v1/vault/{name}"], ["Write to machine", `POST ${M}/vault`]]),
    b("Team secrets", [], [], [["List", `GET ${O}/secrets`], ["Add", `PUT ${O}/secrets/{name}`], ["Delete", `DELETE ${O}/secrets/{name}`]]),
  ],
  "Account": [
    b("Plan and usage", [], [], [["Me", "GET /v1/me"], ["Usage", "GET /v1/usage"], ["Usage by machine", "GET /v1/usage/machines"], ["Top up", `POST ${O}/billing/topup`], ["Change plan", `POST ${O}/billing/plan`], ["Billing page", `POST ${O}/billing/portal`]], "Some of these only work when signed in on InstaBox itself."),
    b("API keys and sign-ins", [], [], [["Keys", "GET /v1/keys"], ["New key", "POST /v1/keys"], ["Revoke key", "DELETE /v1/keys/{id}"], ["Sign-ins", "GET /v1/sessions"], ["Sign one out", "DELETE /v1/sessions/{id}"]]),
    b("Organisation", [], [], [["My organisations", "GET /v1/orgs"], ["Members", `GET ${O}/members`], ["Invite", `POST ${O}/invites`], ["Apps", `GET ${O}/oauth/apps`]]),
    b("Export, webhooks, GitHub", [], [], [["Export data", `POST ${O}/exports`], ["Webhooks", `GET ${O}/webhooks`], ["New webhook", `POST ${O}/webhooks`], ["GitHub jobs", `GET ${O}/github/jobs`]]),
    b("Help", [], [], [["Tickets", "GET /v1/support/tickets"], ["Send feedback", "POST /v1/feedback"]]),
  ],
};
