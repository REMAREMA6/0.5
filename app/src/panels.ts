import { sources, type Source } from "./live-data";
import type { Action } from "./ops";

export type Block = { title: string; note?: string; rows?: string[]; row?: Action[]; actions?: Action[]; from?: Source };
const live = (from: Source, block: Block): Block => ({ ...block, from });
const b = (title: string, rows: string[], row: Action[], actions: Action[] = [], note?: string): Block => ({ title, rows, row, actions, note });
const M = "/v1/machines/{id}";
const O = "/v1/orgs/{id}";

export const opencodePanels: Record<string, Block[]> = {
  "Server": [
    b("OpenCode program", [], [], [["Check health", "GET /global/health"], ["Update OpenCode", "POST /global/upgrade"], ["Reload OpenCode", "POST /global/dispose"], ["Reload this folder", "POST /instance/dispose"], ["Show paths", "GET /path"], ["Write a log line", "POST /log"]], "Restarting the program itself is under InstaBox, Machine."),
    b("Code tools", [], [], [["Show formatters", "GET /formatter"], ["Show code intelligence", "GET /lsp"], ["Show tools", "GET /experimental/tool"], ["Show references", "GET /api/reference"]]),
  ],
  "MCP servers": [
    live(sources.mcp, b("MCP servers", ["github", "filesystem"], [["Connect server", "POST /mcp/{name}/connect"], ["Disconnect server", "POST /mcp/{name}/disconnect"], ["Sign in to server", "POST /mcp/{name}/auth/authenticate"], ["Sign out of server", "DELETE /mcp/{name}/auth"]], [["Add server", "POST /mcp"], ["Server status", "GET /mcp"], ["Show resources", "GET /experimental/resource"]])),
  ],
  "Providers": [
    live(sources.providers, b("Providers", ["opencode", "token-proxy (Kilo)", "token-proxy (NVIDIA)"], [["Set provider key", "PUT /auth/{providerID}"], ["Sign in to provider", "POST /provider/{providerID}/oauth/authorize"], ["Remove provider key", "DELETE /auth/{providerID}"]], [["Show all providers", "GET /provider"], ["Show sign-in methods", "GET /provider/auth"], ["Show all models", "GET /api/model"]])),
    b("Integrations", [], [], [["Show integrations", "GET /api/integration"], ["Connect with a key", "POST /api/integration/{integrationID}/connect/key"], ["Connect by sign-in", "POST /api/integration/{integrationID}/connect/oauth"]]),
  ],
  "Project": [
    live(sources.projects, b("Projects", ["/home/project"], [["Edit project", "PATCH /project/{projectID}"], ["Show project folders", "GET /project/{projectID}/directories"]], [["Show all projects", "GET /project"], ["Start git here", "POST /project/git/init"]])),
    b("Files", [], [], [["Browse files", "GET /file"], ["Read a file", "GET /file/content"], ["Find files", "GET /find/file"], ["Search in files", "GET /find"], ["Find symbols", "GET /find/symbol"]]),
    b("Git", [], [], [["Git status", "GET /vcs/status"], ["Show changes", "GET /vcs/diff"], ["Apply patch", "POST /vcs/apply"]]),
    live(sources.worktrees, b("Worktrees", ["try-new-login"], [["Reset worktree", "POST /experimental/worktree/reset"], ["Remove worktree", "DELETE /experimental/worktree"]], [["New worktree", "POST /experimental/worktree"]])),
    b("Workspaces", [], [], [["Show workspaces", "GET /experimental/workspace"], ["New workspace", "POST /experimental/workspace"], ["Move chat", "POST /experimental/control-plane/move-session"]]),
  ],
};

export const instaboxPanels: Record<string, Block[]> = {
  "Monitor": [
    b("This machine", [], [], [["Show processes", `GET ${M}/processes`], ["Show CPU and memory", `GET ${M}/metrics`], ["Show disk space", `GET ${M}/disk`], ["Show logs", `GET ${M}/logs`], ["Show command history", `GET ${M}/history`], ["Show machine usage", `GET ${M}/usage`]]),
    b("Keep awake", [], [], [["Keep awake", `PUT ${M}/activity-leases/{leaseID}`], ["Stop keeping awake", `DELETE ${M}/activity-leases/{leaseID}`], ["Wake machine", `POST ${M}/wake`]]),
  ],
  "Snapshots": [
    live(sources.snapshots, b("Snapshots", ["before-upgrade, 22 Dec"], [["Show details", "GET /v1/snapshots/{id}"], ["Look inside snapshot", "GET /v1/snapshots/{id}/files"], ["Delete snapshot", "DELETE /v1/snapshots/{id}"]], [["Save snapshot", `POST ${M}/snapshots`], ["Restore snapshot", `POST ${M}/restore`], ["Show snapshots", "GET /v1/snapshots"]])),
  ],
  "Access": [
    b("Terminal and SSH", [], [], [["Open terminal", `POST ${M}/access`], ["Show SSH details", `GET ${M}/connection-info`], ["Make SSH certificate", `POST ${M}/connections`], ["New SSH token", `POST ${M}/ssh-tokens`], ["Show SSH tokens", `GET ${M}/ssh-tokens`], ["Revoke all SSH tokens", `DELETE ${M}/ssh-tokens`]]),
    b("Desktop", [], [], [["Start desktop", `POST ${M}/desktop`], ["Watch desktop", `POST ${M}/desktop/stream`], ["Close all desktop links", `DELETE ${M}/desktop/stream`]]),
    live(sources.ports, b("Ports", ["4096  OpenCode"], [["Remove port", `DELETE ${M}/ports/{port}`]], [["Publish a port", `POST ${M}/ports`], ["Show all ports", "GET /v1/ports"], ["Install port helper", `POST ${M}/port-agent`]])),
    b("App", [], [], [["App status", `GET ${M}/app`], ["Open app", `POST ${M}/app/open`], ["Retry app", `POST ${M}/app/retry`]]),
  ],
  "Files": [
    b("Files", [], [], [["Edit a file", `PUT ${M}/files`], ["Download a file", `GET ${M}/files/content`], ["Browse a folder", `GET ${M}/files`], ["Upload a file", `POST ${M}/files/upload-url`]], "There is no delete operation. Delete with a command under Machine."),
  ],
  "Secrets": [
    b("Secrets for this machine", [], [], [["See secrets", `GET ${M}/secrets`], ["Choose secrets", `PATCH ${M}/secrets`], ["Send secrets again", `POST ${M}/secrets`], ["Show identities", `GET ${M}/identities`], ["Set identities", `PUT ${M}/identities`]]),
    b("Vault", [], [], [["Show vault", "GET /v1/vault"], ["Add to vault", "PUT /v1/vault/{name}"], ["Import to vault", "POST /v1/vault/import"], ["Delete from vault", "DELETE /v1/vault/{name}"], ["Write to machine", `POST ${M}/vault`]]),
    b("Team secrets", [], [], [["Show team secrets", `GET ${O}/secrets`], ["Add team secret", `PUT ${O}/secrets/{name}`], ["Delete team secret", `DELETE ${O}/secrets/{name}`]]),
  ],
  "Account": [
    b("Plan and usage", [], [], [["Show my account", "GET /v1/me"], ["Show usage", "GET /v1/usage"], ["Show usage by machine", "GET /v1/usage/machines"], ["Top up credit", `POST ${O}/billing/topup`], ["Change plan", `POST ${O}/billing/plan`], ["Open billing page", `POST ${O}/billing/portal`]], "Some of these only work when signed in on InstaBox itself."),
    b("API keys and sign-ins", [], [], [["Show API keys", "GET /v1/keys"], ["New API key", "POST /v1/keys"], ["Revoke API key", "DELETE /v1/keys/{id}"], ["Show sign-ins", "GET /v1/sessions"], ["Sign out a session", "DELETE /v1/sessions/{id}"]]),
    b("Organisation", [], [], [["Show organisations", "GET /v1/orgs"], ["Show members", `GET ${O}/members`], ["Invite a member", `POST ${O}/invites`], ["Show organisation apps", `GET ${O}/oauth/apps`]]),
    b("Export, webhooks, GitHub", [], [], [["Export my data", `POST ${O}/exports`], ["Show webhooks", `GET ${O}/webhooks`], ["New webhook", `POST ${O}/webhooks`], ["Show GitHub jobs", `GET ${O}/github/jobs`]]),
    b("Help", [], [], [["Show support tickets", "GET /v1/support/tickets"], ["Send feedback", "POST /v1/feedback"]]),
  ],
};
