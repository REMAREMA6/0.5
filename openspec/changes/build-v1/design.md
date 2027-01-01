# Architecture of 0.5

Written 2027-01-01 from the code on `main` and the owner's decisions. Where today's code differs from this design, it is listed under "Today against this design". The change keeps its first name, `build-v1`, so links to it still work.

## Context

0.5 is the owner's own AI app. It installs on his phone, looks and works like Claude, and is the screen for the agents that work on his InstaBox machine.

The owner's requirements, in order of weight:
1. Whatever can be done with `opencode` in the server's terminal can be done from 0.5 (issue #71). Same program, service, sign-ins, models and chats.
2. From the app he can see and control what happens on the server and on the machine. If not, the front end has failed.
3. It runs itself. He does not babysit it.
4. Free services. Do not over-engineer.
5. Other agent servers can be added or swapped in.

## The picture

```mermaid
flowchart LR
  phone["Phone or PC: 0.5 app"] -->|HTTPS, one sign-in| gw["Gateway: Cloudflare Worker + one Durable Object"]
  gw -->|private port links| oc
  gw -->|private port links| pc
  gw -->|InstaBox API| box["InstaBox: start, files, ports, commands"]
  subgraph machine["InstaBox machine"]
    oc["OpenCode engine: terminal service behind a translator"]
    pc["Perch engine: Perch behind a translator"]
    local["Free model: llama-server"]
  end
  oc --> local
  oc -->|model calls| providers["Model providers"]
  gw --> others["GitHub, Google, Cloudflare, Vercel, voice"]
  gw -->|web push| phone
```

## The parts

| Part | Job | Code | What it keeps |
|---|---|---|---|
| App | Screens: chat, InstaBox, agent settings, Connections | `app/` (React, TypeScript, Tailwind) | Last agent, model, engine. No keys |
| Gateway | Serves the app, checks the password, wakes the machine, passes requests on, sends notifications, holds connections | `gateway/` | Password hash, sign-ins and keys, port links, notification list |
| Translator (one per engine) | Runs on the machine and makes an agent server answer in 0.5's shape | `bridge/` | OpenCode: nothing. Perch: its chats |
| OpenCode | Does the work. Owns its chats, models, sign-ins and settings | not ours | On the machine |
| Perch | Second agent | not ours | On the machine |
| Free model | A small open model served on the machine, no key, no cost | systemd service `local-model` | Model file |
| InstaBox | The machine, and the API that controls it | not ours | Disk |

The gateway is thin: it checks who is asking, adds the right key and passes the request on. Work never lives in it or on the phone, so closing the app stops nothing.

## How the main things happen

**Opening the app.** The app signs in, then asks the gateway to start. The gateway wakes the machine if it is paused, writes the connection instructions on it, starts the engine if it is not running, copies the current translator over, and opens private port links. The app shows which step it is on.

**Sending a message.** App → gateway → translator → engine. The engine's events stream back the same way. If the phone drops, it reads the chat again on return.

**Approvals and questions.** The engine stops and asks. The app shows exactly what it wants to do. The answer goes back to the engine. The engine enforces the rule, not the app.

**Notifications.** When a task is sent through 0.5 the gateway notes it and checks on it every 15 seconds. It pushes when the task finishes, needs approval, is stuck, or the server stops answering. The push carries no content; the phone fetches the words itself.

**Voice.** The app records, the gateway writes it down (Groq, else Cloudflare), and the words appear in the box before sending.

**Connections.** The owner signs in to a service or saves its key once. Agents on the machine call the service through the gateway with a key of their own, and only that service's host is reachable.

**Machine control.** App → gateway → InstaBox API. It never goes through an agent, so it works when the agent is broken.

## The engine contract

This is what lets 0.5 grow. The chat screen knows only these calls. An agent server joins by having a translator that answers them.

| Call | Meaning |
|---|---|
| `GET /health` | Is it up |
| `GET, POST /session`; `PATCH, DELETE /session/{id}` | List, start, rename, delete chats |
| `GET /session/{id}/message` | Read a chat |
| `POST /session/{id}/prompt_async` | Send, with agent, model, variation and files |
| `POST /session/{id}/abort` | Stop |
| `GET /session/status` | Which chats are working |
| `GET /permission`, `POST /permission/{id}/reply` | Approvals |
| `GET /question`, `POST /question/{id}/reply` | Questions |
| `GET /agent`, `GET /config/providers` | What can be picked |
| `GET /event` | Live words and steps |

An engine that cannot do something answers with an empty list or a plain "not available here", and the app hides or explains it. It never pretends.

## Decisions

"Owner" means he decided it. "Architect" means he can change it.

1. **One OpenCode (Owner).** 0.5 uses the service the terminal uses, for chat and for every settings and operations screen. 0.5 starts it the way typing `opencode` does and names no version or path. The second server on port 4096 goes away.
2. **Every engine sits behind the contract above (Architect).** Screens do not special-case an engine beyond what it says it can do.
3. **Gateway on a Cloudflare Worker (Architect).** It does not sleep and costs nothing.
4. **InstaBox control goes straight to the InstaBox API (Architect).**
5. **No proxy service in the path of model or service calls (Owner).** token-proxy is a separate product that may plug in as an extra tool; 0.5 does not depend on it.
6. **Each key is entered once (Owner).** It serves every place that needs it.
7. **"OpenCode" (his account) and "OpenCode Go" (a paid key) are two providers (Owner)** and are never mixed.
8. **Free models are labelled by what they cost, not where they run (Owner).** The small model appears as "InstaBox (free)".
9. **Everything the machine needs is set up from this repository (Architect).** A new or wiped machine gets translators, the free model and instructions without steps done by hand. Downloads and installs follow the approval rule.
10. **Screens follow the design system (Owner)** in `docs/design-system/`, with established component libraries, and show no sample data once connected.
11. **Two layers for "everything" (Architect).** Proper controls for common actions, and a generic runner built from each service's own list of operations for the rest.
12. **Web push from the gateway (Architect).** No extra program on the machine.
13. **Nothing goes live untested (Owner).** Every test, the build and every button in a real browser, against the same OpenCode generation the owner runs.

## Where secrets and data live

| Thing | Where | Reaches the phone? |
|---|---|---|
| App password | Gateway, salted hash only | No |
| Sign-in | Signed cookie, 30 days | Yes, as a cookie scripts cannot read |
| InstaBox key | Gateway | No |
| OAuth sign-ins and service keys | Gateway | No |
| Agent key for calling the gateway | Gateway and the machine | No |
| Model keys | See open question 1 | No |
| Private port links and tokens | Gateway | No |
| Chats | OpenCode and Perch, on the machine | Shown, not stored |

## Growing 0.5

| To add | Do this | Leave alone |
|---|---|---|
| An agent server | A translator in `bridge/`, one entry in the gateway's engine list, one choice in the app | Chat screen |
| A model provider | Add it to OpenCode's settings; it appears in the picker by itself | App |
| A connected service | One entry in `gateway/connect.js` | Agents |
| A control | A panel entry that names the operation | Gateway |

As the app grows, each area (chat, machine, agent settings, connections, sign-in) keeps its own files. The connected chat screen is already the largest file and is the first to split.

## Today against this design

Seen in the code or on the machine on 2027-01-01.

1. Two OpenCodes run. Chat uses the terminal's (2.6.6 that day). Settings and operations screens use a second server from an older install (1.19.6). Decision 1 is only half done.
2. The connected chat cannot yet do what the terminal can: commands, changed files, undo, branch, shorten and shell are missing from the translator.
3. Automatic tests run against OpenCode 1.19.6, not the generation the chat uses.
4. Neither the translators nor the server on 4096 asks for a password of its own; the private port link is the only wall.
5. The app password minimum is 8 characters; the access spec says 16.
6. Only tasks sent from 0.5 notify. A task started in the terminal does not. A failed task is not told apart from a finished one.
7. Nothing keeps the machine from pausing during a long silent task on purpose. Whether the gateway's checks count as activity is not proven.
8. The free model and the Perch translator were put on the machine by hand.
9. Right after the OpenCode service starts, its model list can be empty for a few seconds.
10. The free model has room for 16,000 tokens and OpenCode's own instructions use about 8,000, so long chats will not fit. Its first reply took about 90 seconds; the next about 12.
11. There are two release routes (`release` branch and the `deploy` workflow).
12. Skills uploaded from the phone, and getting files back from a chat, are not built.

## Risks / Trade-offs
- [Approval rules match commands; a script could delete without asking] → record each gap found and say so in the app.
- [InstaBox free plan can end or run out of hours] → owner's decision: stop and find another, or pay if earning.
- [One machine, no second copy of chats] → open question 2.
- [The engine's API changes between versions] → only the translator knows it; test it against the real one.
- [Cloudflare free limits: requests a day, processor time per request] → the gateway only passes things through.
- [Model providers may keep or train on what is sent] → show the provider beside the model.

## Migration Plan

In the order of `openspec/tasks-registry.md`: finish the single OpenCode first, because most other work sits on it. The older server is removed only after every screen that used it works on the new one.

## Open Questions

For the owner. Nothing here was decided for him.

1. **Where do model keys live?** On 2026-12-27 he asked to add keys in 0.5 once; today the gateway keeps them and model calls pass through it. On 2026-12-31 he said keys should go directly on the server because calls were being blocked. Recommended: keep entering them once in 0.5, and have 0.5 write them to the machine so calls go straight to the provider. That puts real keys on the machine.
2. **Should there be a second copy of chats?**
3. **Must the app password be 16 characters, or stay at 8?**
4. **Which release route stays?**
