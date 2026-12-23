# Handover

## Read first
`product-management/handoff.md`, `openspec/changes/build-v1/design.md`, `openspec/outcomes/*/outcome.md`, `openspec/outcomes-registry.md`.

## Code
`app/` is Vite, React, TypeScript, Tailwind. `npm install && npm run build` makes one file, `dist/index.html`. Everything shown is sample data (`src/data.ts` and fixed text in `Chat.tsx` and `Screens.tsx`).

Checks: `python3 developer-workspace/scripts/shots.py`, also run by `.github/workflows/screens.yml` on branch `ui/screens`.

## Owner
- Plain, short answers. Do what he asks, in the form he asks.
- Work on GitHub: branch, pull request, merge. Commits carry his name, never an AI's.
- Check front-end work in a real browser before saying it is done.

## Access
GitHub and InstaBox are reached through the owner's token-proxy service skills. Ask him for them. Never write their keys here. Cloudflare access is needed for O1.

## Server
OpenCode 1.19.6 on InstaBox. Before publishing anything that reaches it, set a password on it.

## Not proven
Stop, approvals, reconnect, waking from the app, NVIDIA and Kilo through token-proxy.
