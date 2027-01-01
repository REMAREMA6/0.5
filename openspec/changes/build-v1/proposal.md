# Proposal

## Why
The owner needs to operate and change OpenCode on InstaBox, and InstaBox itself, from his phone, seeing everything that happens. Today that takes code-server or OpenCode's own web screen.

## What Changes
- A new installable phone app with its own Claude-like front end.
- A small server side that holds the keys and reaches OpenCode and InstaBox.
- Translators on the InstaBox machine so any agent server answers the app the same way.
- Connections to other services, voice typing, notifications and a free model on the machine.

## Capabilities

### New Capabilities
- `access`: Keeps the app usable only by its owner, installed on a phone, without any server or service key reaching the phone.
- `server-connection`: Lets the owner reach the OpenCode server on InstaBox from the app and always know what state it is in.
- `chat`: The Claude-like chat: tasks go to OpenCode, everything it does is visible, and no work is lost.
- `approvals`: The agent works on its own but stops for the owner before deleting, installing, or changing settings or ports.
- `models`: Lets the owner switch agent and model in the same chat and use his own providers, including a free model on the machine.
- `opencode-control`: Gives the owner control of everything on the OpenCode server from the app, not a chosen few actions.
- `instabox-control`: Gives the owner control of his InstaBox machine from the app without depending on OpenCode.
- `notifications`: Tells the owner on his phone when to come back, and keeps the machine awake while it is working.
- `limits`: When a free service refuses, the owner sees what happened and what to do next.
- `engines`: One OpenCode shared with the terminal, and room for other agent servers.
- `connections`: Services the owner signs in to once, used by agents without seeing the keys.
- `voice`: Speak instead of typing.
- `delivery`: Nothing goes live untested, and a fresh machine sets itself up.

### Modified Capabilities

## Impact
New code in this repository. Uses Cloudflare Workers, InstaBox, the OpenCode installed on the machine, and optionally token-proxy.
