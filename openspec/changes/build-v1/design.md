# Design

## Context
See proposal.md. Inputs: `product-management/handoff.md`, `re/`, `docs/opencode-controls.md`. The server runs OpenCode 1.19.6 on a free InstaBox machine.

```
 phone app ──https──> gateway (Cloudflare Worker) ──> OpenCode  ┐
                          │  login, keys                        ├ InstaBox machine
                          └──────────> InstaBox API ──> machine │
                     keeper (on the machine) <── OpenCode events┘
                     keeper ──> push notification ──> phone
 OpenCode ──> token-proxy ──> NVIDIA, Kilo, GitHub and others
```

| Part | What it does |
|---|---|
| App | The screens. Holds no keys. |
| Gateway | Serves the app, checks the password, passes requests to OpenCode and InstaBox. |
| OpenCode | Does the work. Already exists. |
| Keeper | Restarts OpenCode if it dies, sends notifications, asks the gateway to keep the machine awake. |
| token-proxy | Separate product, plugged in. |

## Goals / Non-Goals
**Goals:** the nine outcomes; free services; simple.
**Non-Goals:** more users; projects, library, voice; a second engine; copying Claude exactly.

## Decisions
These are the architect's choices. The owner can change any of them.

1. **Gateway on a Cloudflare Worker.** It does not sleep. Render was not chosen because it sleeps. A browser talking straight to OpenCode was not chosen because the InstaBox key would have no safe place and nothing could fix a broken server.
2. **App: React, TypeScript, Tailwind, built as an installable web app** and served by the Worker. This is the owner's usual stack without needing a Next.js server.
3. **InstaBox key is a Worker secret**, not sent through token-proxy, so fixing the server never waits for token-proxy to wake.
4. **InstaBox control goes gateway → InstaBox API**, never through OpenCode, so it works when OpenCode is broken.
5. **Stay on OpenCode 1.19.6.** It is what was tested. A newer major version with different settings exists; upgrading is its own change.
6. **One engine boundary.** The screens talk to an "engine" module; only OpenCode is written. Perch can be added later.
7. **"Everything" is met in two layers:** designed controls for common actions, and a generic runner built from the server's own operation list (`/doc`) and InstaBox's API description for the rest.
8. **Approvals use OpenCode's `permission` settings** (ask rules for delete, install, settings and port commands; allow the rest).
9. **Keeper keeps the machine awake with an InstaBox activity lease** while work runs, requested through the gateway so no InstaBox key is on the machine.
10. **Notifications use web push**, sent by the keeper.
11. **Last used model is remembered by the app.** Chats stay where OpenCode stores them.

## Risks / Trade-offs
- [Approval rules match commands; a script could delete or install without asking] → O4 records every gap found; say so in the app. A stronger wall (a separate user account with fewer rights) is not in the first version.
- [One machine, no backup of chats] → open; not decided.
- [InstaBox free plan can end or run out of hours] → owner's decision: stop and find an alternative, or pay if earning.
- [Not proven yet: stop, approvals, reconnect, waking from the app, NVIDIA and Kilo through token-proxy] → each is the first thing to test inside its outcome. If one fails, stop and tell the owner.
- [Cloudflare free: 100,000 requests a day, 10 ms CPU each] → the gateway only passes things through.
- [Model providers may keep or train on what is sent] → show the provider beside the model.

## Migration Plan
New product. Build in outcome order. Going back means turning off the Worker and the published port.

## Open Questions
- Whether to keep a second copy of chats. Not needed for the nine outcomes.
