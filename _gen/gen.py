import json, pathlib
R=pathlib.Path('.'); C='openspec/changes/build-v1'
def w(p,s):
    p=R/p; p.parent.mkdir(parents=True,exist_ok=True); p.write_text(s.strip()+"\n")

w('openspec/config.yaml','''
schema: spec-driven
skillsScope: project
context: |
  0.5 is the owner's phone app for operating and changing OpenCode on InstaBox, and InstaBox itself.
  Entries in tasks.md are OUTCOMES (what must be true). The developer breaks them into tasks and does not rewrite them.
  This repository is public: never commit passwords, keys, the server's address or machine ids.
  Commits must not name an AI as author or co-author.
  Free services only. Do not over-engineer.
''')

O=[
('O1','access','Install the app on my phone and log in',[],
 'Keeps the app usable only by its owner, installed on a phone, without any server or service key reaching the phone.',
 [('Installable on the phone','The app SHALL be installable from the phone browser and open like an app.','the owner adds it to the home screen','it opens full screen with the 0.5 name and icon'),
  ('One owner login','Every page and request SHALL require one strong password (16 characters or more), after which the phone stays signed in.','someone without the password calls any app address','they are refused and get no data'),
  ('No keys on the phone','Server, InstaBox and provider keys SHALL stay on the server side.','the app files and network traffic on the phone are inspected','no key or server password is found')],
 'Installed on the owner\'s phone; wrong password refused; app files searched for keys.'),
('O2','server-connection','Connect to my server and see its state',['O1'],
 'Lets the owner reach the OpenCode server on InstaBox from the app and always know what state it is in.',
 [('Protected server','The OpenCode server SHALL require a password, held only by the server side of 0.5.','the server is called without the password','it refuses'),
  ('State is always shown','The app SHALL show whether the server is on, paused, waking, or unreachable, and why when known.','the server is paused and the owner opens the app','the app says so and shows waking until it is ready'),
  ('No setup to connect','Opening the app SHALL wake and connect the server without any manual step, whether InstaBox paused it or it was paused by hand.','the machine was paused by hand and the owner sends a message','the app resumes it and delivers the message once')],
 'Pause the machine both ways (idle, by hand) and open the app each time.'),
('O3','chat','Give tasks, watch them, stop them and come back',['O2'],
 'The Claude-like chat: tasks go to OpenCode, everything it does is visible, and no work is lost.',
 [('Send and watch','The app SHALL start and continue chats and show replies as they arrive, with every action the agent takes openable.','a task makes the agent run a command and edit a file','both appear as they happen and can be opened'),
  ('Stop','The owner SHALL be able to stop running work from the message box.','the owner presses stop during a long command','the work stops and the chat says it was stopped'),
  ('Past chats','Past chats SHALL be listed, opened, renamed and deleted.','the owner opens a chat from yesterday','the whole chat is there'),
  ('Nothing lost on reconnect','Work SHALL continue on the server when the phone is closed or offline.','the phone loses network mid task and returns','the app shows what happened meanwhile, without duplicates')],
 'Real browser at phone size plus the owner\'s phone; screenshots of each.'),
('O4','approvals','Be asked before anything risky, and answer questions',['O3'],
 'The agent works on its own but stops for the owner before deleting, installing, or changing settings or ports.',
 [('Runs on its own','Ordinary actions SHALL run without asking.','the agent reads files or edits project code','no approval is asked'),
  ('Asks before risky actions','The agent SHALL ask before deleting, installing, or changing settings or ports.','it tries to delete a file, install a package, edit a settings file or open a port','it waits and the app shows exactly what it wants to do'),
  ('Answer from the phone','The owner SHALL approve once, approve always, or reject, and answer the agent\'s questions.','the owner rejects a delete','nothing is deleted and the agent is told')],
 'Trigger one case of each kind and record what happened. List the ways found that skip the question.'),
('O5','models','Choose the agent and model, including NVIDIA and Kilo',['O3'],
 'Lets the owner switch agent and model in the same chat and use his own NVIDIA and Kilo models through token-proxy.',
 [('Switch agent','The owner SHALL switch agent for the next message and call helper agents.','the owner picks plan and sends','the plan agent answers'),
  ('Switch model','The owner SHALL switch model in the same chat; a new chat SHALL start with the model used last.','the owner switches model, closes the app and starts a new chat','that model is selected'),
  ('NVIDIA and Kilo through token-proxy','NVIDIA and Kilo models SHALL work through token-proxy so their real keys are not on the server.','the owner picks a Kilo model and then an NVIDIA model and gives a task needing a file edit','both reply and edit the file, or the app says which cannot'),
  ('token-proxy as a plug-in','token-proxy SHALL be connected to OpenCode as a separate plug-in that can be turned off.','the owner turns it on and asks the agent to list his repositories','the agent does it through token-proxy')],
 'One real task per provider; search the server configuration for real provider keys.'),
('O6','opencode-control','Do anything OpenCode can do',['O3','O4'],
 'Gives the owner control of everything on the OpenCode server from the app, not a chosen few actions.',
 [('Common actions have controls','Commands, changed files, to-do list, undo, branch, shorten, terminal, settings, plug-ins and update SHALL each have a control.','the owner changes a setting in the app','the server uses the new value'),
  ('Nothing is out of reach','Every operation the running server lists SHALL be usable from the app, including ones without their own control.','the server gains or has an operation with no control','the owner can still find it, fill it in and run it'),
  ('Confirm destructive actions','Delete and settings changes made in the app SHALL ask for confirmation.','the owner taps delete','nothing happens until confirmed')],
 'Compare the server\'s operation list with what the app can run; none missing.'),
('O7','instabox-control','Make changes to InstaBox, even when OpenCode is down',['O2'],
 'Gives the owner control of his InstaBox machine from the app without depending on OpenCode.',
 [('Machine control','The app SHALL show the machine and start, pause, resume it, run commands, work with files and manage ports.','the owner publishes a port from the app','it appears on InstaBox'),
  ('Works when OpenCode is broken','InstaBox control SHALL not depend on OpenCode running.','OpenCode is stopped','the owner can see it, restart it and run commands'),
  ('Nothing is out of reach','Every InstaBox operation the account allows SHALL be usable from the app.','an operation has no control of its own','the owner can still run it'),
  ('Confirm destructive actions','Delete, port and settings changes SHALL ask for confirmation; deleting the machine SHALL require typing its name.','the owner taps delete machine','nothing is deleted without the typed name')],
 'Stop OpenCode, then fix it from the phone. Do not test machine deletion on the real machine.'),
('O8','notifications','Be told when a task finishes or needs me',['O3','O4'],
 'Tells the owner on his phone when to come back, and keeps the machine awake while it is working.',
 [('Notify on finish and need','The phone SHALL get a notification when a task finishes, fails, or waits for approval or an answer, with the app closed.','a task finishes while the app is closed','a notification arrives and opens that chat'),
  ('Not paused mid task','The machine SHALL not be paused for idleness while a task is working.','a task waits silently on a model for over 30 minutes','the machine is still running'),
  ('Idle again afterwards','The machine SHALL be left to pause when nothing is working; a task waiting for the owner holds it for at most 30 minutes.','an approval is left unanswered for an hour','the machine pauses, and after waking the approval is still there')],
 'Owner\'s phone with the app closed; InstaBox status over time.'),
('O9','limits','See limits clearly instead of errors (recommended, not yet approved)',['O3','O5'],
 'When a free service refuses, the owner sees what happened and what to do next.',
 [('Explain server limits','Cooldown, monthly hours used up, and token-proxy waking SHALL be shown in plain words, with no retry loop.','InstaBox answers that monthly hours are used up','the app says so and stops retrying'),
  ('Explain model limits','When a model refuses for a limit, the app SHALL say so and offer another model in the same chat.','a model returns a limit error','the owner can switch and resend')],
 'Feed each refusal to the app (simulated is fine; label it simulated).'),
]

w(C+'/proposal.md','''
# Proposal

## Why
The owner needs to operate and change OpenCode on InstaBox, and InstaBox itself, from his phone, seeing everything that happens. Today that takes code-server or OpenCode's own web screen.

## What Changes
- A new installable phone app with its own Claude-like front end.
- A small server side that holds the keys and reaches OpenCode and InstaBox.
- A small program on the InstaBox machine for notifications.
- token-proxy connected as a separate plug-in.

## Capabilities

### New Capabilities
'''+"\n".join(f"- `{o[1]}`: {o[4]}" for o in O)+'''

### Modified Capabilities

## Impact
New code in this repository. Uses Cloudflare Workers, InstaBox, OpenCode 1.19.6 and token-proxy.
''')

for i,cap,title,dep,purpose,reqs,check in O:
    s=f"# Spec Delta\n\n## Purpose\n\n{purpose}\n\n## ADDED Requirements\n"
    for n,t,wh,th in reqs:
        s+=f"\n### Requirement: {n}\n{t}\n\n#### Scenario: {n}\n- **WHEN** {wh}\n- **THEN** {th}\n"
    w(C+f'/specs/{cap}/spec.md',s)

w(C+'/design.md','''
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
''')

tasks="# Outcomes\n\nEach box is an outcome, one GitHub issue each. The developer breaks them into tasks.\n"
reg="# Outcomes registry\n\n| ID | Outcome | Needs first | Issue | Status |\n|---|---|---|---|---|\n"
for n,(i,cap,title,dep,purpose,reqs,check) in enumerate(O,1):
    tasks+=f"\n## {n}. {title}\n\n- [ ] {n}.1 {i}: {title}. Verify: {check}\n"
    reg+=f"| [{i}](outcomes/{i}/outcome.md) | {title} | {', '.join(dep) or '-'} | ISSUE_{i} | not started |\n"
    body=f"# {i}: {title}\n\n{purpose}\n\n## True when finished\n"+"".join(f"- **{r[0]}.** {r[1]} *Test:* when {r[2]}, {r[3]}.\n" for r in reqs)
    body+=f"\n## How to check\n{check}\n\n## Needs first\n{', '.join(dep) or 'Nothing.'}\n\n## Rules for the work\n- Spec: `openspec/changes/build-v1/specs/{cap}/spec.md`; design: `openspec/changes/build-v1/design.md`.\n- Record behaviour in the software rules. Done means proven, not written.\n- Public repo: no passwords, keys, server address or machine ids.\n"
    if i=='O1': body+="- Needs from the owner: Cloudflare access, and he sets the password himself.\n"
    w(f'openspec/outcomes/{i}/outcome.md',body)
w(C+'/tasks.md',tasks); w('openspec/outcomes-registry.md',reg)

cap=json.load(open('product-management/rules/product.capture.json'))
cap.update(captureId="05-architecture-001",createdAt="2026-12-23T05:30:00Z",purpose="Intended behaviour of 0.5, declared by the architect. None of it is built or proven.")
cap['collector']={"name":"openspec-architect"}
cap['declaredContracts']=[cap['declaredContracts'][0],{"contractId":"c-arch","contractType":"architecture","title":"0.5 first version design","issuer":"openspec-architect","artifact":{"uri":"openspec/changes/build-v1/design.md"},"scope":"0.5 first version","statements":[{"statementId":f"s-{o[0].lower()}-{k}","text":r[1]} for o in O for k,r in enumerate(o[5],1)]}]
w('openspec/rules/architecture.capture.json',json.dumps(cap,indent=1))
