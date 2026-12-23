# Can the screens reach every feature of OpenCode and InstaBox?

**No.** The first screens cover chatting and a few controls. Most features have no screen yet.

Checked against OpenCode 1.19.6 (188 operations, 36 top-level settings) and the InstaBox API (197 operations). The InstaBox list is in `developer-workspace/evidence/inventory/`.

## The questions asked

1. Can I control OpenCode from the app, with a screen for every setting and interaction?
2. Can I do everything I need on InstaBox from the app?
3. Do the screens have features that connect to those features?

## Meaning of the marks

- **Yes**: there is a control for it (still sample data, nothing is connected).
- **Looks only**: something is shown but does nothing or is fake.
- **Missing**: no screen.

The "All operations" card is **not** all. It lists 11 of 188 OpenCode operations and 8 of 197 InstaBox operations.

## OpenCode

| Feature | Now |
|---|---|
| New chat, switch chat, rename, delete | Yes |
| Search chats, chats by project | Missing |
| Send a message, stop | Yes |
| Approve once, always, reject | Yes |
| See and remove saved "always" approvals | Missing |
| Answer the agent's question | Yes (rejecting a question: missing) |
| Switch agent | Yes (only build and plan) |
| Switch model | Yes (4 sample models) |
| Model variant (thinking level) | Missing |
| Call a helper (@general, @explore) | Yes (only types the name) |
| Run a command (/init, /review) | Yes (only types the name) |
| Run a shell command inside a chat | Missing |
| Attach a file or picture, point to a file | Looks only |
| Undo a change | Looks only |
| Redo an undone change | Missing |
| Branch a chat | Looks only |
| Shorten a long chat | Looks only |
| To-do list and changed files | Looks only |
| Helper (child) chats, background tasks | Missing |
| Edit or delete a single message | Missing |
| Share or unshare a chat | Missing |
| Add, edit, disable an agent (model, prompt, tools, temperature, steps, permissions) | Missing (only raw settings text) |
| Add, edit a command | Missing (only raw settings text) |
| Skills, plug-ins, custom tools, rules (AGENTS.md) | Missing (only a token-proxy switch) |
| MCP: list, add, connect, disconnect, sign in | Missing |
| Providers: add key, sign in, remove, choose visible models | Missing |
| Default model, small model, default agent | Missing |
| Permissions per tool | Missing (only raw settings text) |
| Formatter, code intelligence (LSP) | Missing |
| Compaction, snapshot, sharing, auto update, log level and other settings | Missing (only raw settings text) |
| Projects, switch folder, start git | Missing |
| Browse, read and search files | Missing |
| Git status, differences, apply a patch | Missing |
| Worktrees and workspaces | Missing |
| Terminal | Looks only (not a real terminal) |
| Restart, update OpenCode | Looks only |
| Health and version | Looks only |

### Adding things in OpenCode

The API has no "create agent" operation. Agents, commands and MCP servers are added by changing the settings, or by writing files in the OpenCode folders through the InstaBox file operations. MCP servers can also be added while OpenCode is running. Whether that survives a restart is not checked yet.

## InstaBox

| Feature | Now |
|---|---|
| Start or resume, pause | Yes |
| Stop, rename, resize, idle pause time | Missing |
| Create a machine, templates, fork | Missing |
| Delete the machine | Looks only |
| Run a command | Looks only |
| Terminal, desktop (screen view), SSH access and tokens | Missing |
| Files: browse, open, upload, download | Looks only |
| Ports: list, publish, remove | Looks only (no remove) |
| Snapshots: save, restore, delete, read files | Missing |
| Processes, CPU and memory, disk fullness, logs, command history | Missing |
| Secrets, Vault, machine identity | Missing |
| Keep awake (activity lease) | Missing (planned to be automatic) |
| Usage, free hours, billing | Missing |
| Export data | Missing |
| Webhooks, GitHub jobs | Missing |
| Organisation, members, invites, apps, API keys, sessions | Missing |
| Support tickets, feedback | Missing |

**A real limit:** InstaBox marks a number of operations (API keys, Vault changes, billing) as "signed-in sessions only". The app's API key will probably be refused there, so those may have to stay on the InstaBox website. To be tested.

## Screens to add

1. **Agents**: list, add, edit, disable.
2. **MCP servers**: list, add, connect, sign in.
3. **Models and providers**: keys, sign-in, defaults, visible models.
4. **Permissions**: allow, ask or deny per tool, and saved approvals.
5. **Commands, skills, plug-ins, rules**.
6. **All OpenCode settings**: a form for each of the 36, not raw text.
7. **Chat actions**: undo, redo, branch, shorten, share, search, helper chats, attachments.
8. **Project**: folders, files, git changes, worktrees.
9. **Machine**: details, size, idle time, create, fork, stop.
10. **Monitor**: processes, CPU, memory, disk, logs, history, usage.
11. **Snapshots**.
12. **Access**: terminal, desktop, SSH, ports.
13. **Files** on the machine.
14. **Secrets and Vault**.
15. **Account**: usage, billing, organisation, keys, webhooks, support.
16. **All operations**, built from the two live API descriptions, so nothing is left out and new features appear by themselves.
