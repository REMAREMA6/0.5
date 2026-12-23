# Perch in 0.5

Perch (`perchai-cli`) is the second agent the app can talk to, next to OpenCode. Switch at the top of the menu.

## How it connects
`bridge/perch-bridge.mjs` runs on the machine, talks to `perch acp`, and answers in the same shapes as OpenCode. The gateway starts it and reaches it through a private port link (`/api/pc/*`).

## Set up a machine
1. `npm install -g perchai-cli`
2. `perch login google` (or `github`) and finish in a browser on that machine.
3. Send one message at chat.perchai.app so the free Starter plan starts.
4. Put `bridge/perch-bridge.mjs` in `~/.05/`.

After changing the bridge, copy it again and stop the old one; the app starts the new one.

## In the app
- Chat, commands, files, stop, approvals, past chats and notifications.
- The first menu under the message box is Perch's permission mode; the second is the model.
- Perch settings: account, usage, skills, any other `perch` command, connectors, delete chats.

## Limits
- Perch answers one chat at a time; others wait their turn.
- Slash commands of the terminal screen do not work in the chat.
- The Starter plan has a monthly allowance, and its data program (training on de-identified data) is on unless turned off in Perch's Settings, under Privacy.
