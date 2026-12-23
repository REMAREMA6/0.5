# O3: Give tasks, watch them, stop them and come back

The Claude-like chat: tasks go to OpenCode, everything it does is visible, and no work is lost.

## True when finished
- **Send and watch.** The app SHALL start and continue chats and show replies as they arrive, with every action the agent takes openable. *Test:* when a task makes the agent run a command and edit a file, both appear as they happen and can be opened.
- **Stop.** The owner SHALL be able to stop running work from the message box. *Test:* when the owner presses stop during a long command, the work stops and the chat says it was stopped.
- **Past chats.** Past chats SHALL be listed, opened, renamed and deleted. *Test:* when the owner opens a chat from yesterday, the whole chat is there.
- **Nothing lost on reconnect.** Work SHALL continue on the server when the phone is closed or offline. *Test:* when the phone loses network mid task and returns, the app shows what happened meanwhile, without duplicates.

## How to check
Real browser at phone size plus the owner's phone; screenshots of each.

## Needs first
O2

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/chat/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
