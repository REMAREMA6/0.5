# How you operate OpenCode from 0.5

2026-12-23. Actions read from OpenCode 1.19.6's own API description (`/doc`). Listed means it exists; only chat was tested end to end. The phone controls are **proposed**.

| You want to | Control on the phone | OpenCode action | When |
|---|---|---|---|
| Send a task | message box | `POST /session/{id}/prompt_async` | first |
| Watch it work | live steps | `GET /event` | first |
| Stop | stop button where send is | `POST /session/{id}/abort` | first |
| Switch agent | picker beside the box: build, plan | `agent` sent with the message; list from `GET /agent` | first |
| Call a helper agent | type @: general, explore | part of the message | first |
| Switch model | model picker | `model` sent with the message; list from `GET /config/providers` | first |
| Model effort | picker, where the model has it | `variant` | first |
| Approve or deny | card: once, always, reject | `POST /permission/{id}/reply` | first |
| Answer a question | tappable choices | `POST /question/{id}/reply` | first |
| New and past chats | side menu | `/session` | first |
| Run a command | type /: init, review and your own | `POST /session/{id}/command` | first |
| See changed files | files panel | `GET /session/{id}/diff`, `/file/content` | first |
| See the to-do list | list in the chat | `GET /session/{id}/todo` | first |
| Turn plug-ins on or off (token-proxy) | plug-ins screen | `/mcp`, `/mcp/{name}/connect` | first |
| Undo the last change | on a message | `/session/{id}/revert`, `/unrevert` | later |
| Branch a chat | on a message | `/session/{id}/fork` | later |
| Shorten a long chat | menu | `/session/{id}/summarize` | later |
| Run a shell command, terminal | terminal screen | `/session/{id}/shell`, `/pty` | later |
| Search project files | search | `/find`, `/find/file` | later |

## Your model providers
- NVIDIA and Kilo would be added to OpenCode as OpenAI-compatible providers.
- Proposed: OpenCode calls them **through token-proxy**, so the real keys are never on the InstaBox server.
- Not tested yet: a model reply through this path, tool use with these models, their free limits, and what they keep of your data.
- Open question: where Cloudflare fits in how you use these models now.
