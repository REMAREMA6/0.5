# How you operate OpenCode from 0.5

2026-12-23. **These are examples, not the limit.** The requirement is to operate and make changes to OpenCode on InstaBox, and make changes to InstaBox, from the app.

Actions read from OpenCode 1.19.6's own API description (`/doc`). Listed means it exists; only chat was tested end to end. The phone controls are **proposed**.

| You want to | Control on the phone | OpenCode action |
|---|---|---|
| Send a task | message box | `POST /session/{id}/prompt_async` |
| Watch it work | live steps | `GET /event` |
| Stop | stop button where send is | `POST /session/{id}/abort` |
| Switch agent | picker beside the box: build, plan | `agent` sent with the message; list from `GET /agent` |
| Call a helper agent | type @: general, explore | part of the message |
| Switch model | model picker | `model` sent with the message; list from `GET /config/providers` |
| Model effort | picker, where the model has it | `variant` |
| Approve or deny | card: once, always, reject | `POST /permission/{id}/reply` |
| Answer a question | tappable choices | `POST /question/{id}/reply` |
| New and past chats | side menu | `/session` |
| Run a command | type /: init, review and your own | `POST /session/{id}/command` |
| See changed files | files panel | `GET /session/{id}/diff`, `/file/content` |
| See the to-do list | list in the chat | `GET /session/{id}/todo` |
| Turn plug-ins on or off | plug-ins screen | `/mcp`, `/mcp/{name}/connect` |
| Change settings | settings screen | `PATCH /config`, `PATCH /global/config` |
| Update OpenCode | settings screen | `POST /global/upgrade` |
| Undo the last change | on a message | `/session/{id}/revert`, `/unrevert` |
| Branch a chat | on a message | `/session/{id}/fork` |
| Shorten a long chat | menu | `/session/{id}/summarize` |
| Run a shell command, terminal | terminal screen | `/session/{id}/shell`, `/pty` |
| Search project files | search | `/find`, `/find/file` |

## Your model providers
- NVIDIA and Kilo would be added to OpenCode as OpenAI-compatible providers.
- Proposed: OpenCode calls them **through token-proxy**, so the real keys are never on the InstaBox server.
- Not tested yet: a model reply through this path, tool use with these models, their free limits, and what they keep of your data.
- Open question: where Cloudflare fits in how you use these models now.
