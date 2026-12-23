# O8: Be told when a task finishes or needs me

Tells the owner on his phone when to come back, and keeps the machine awake while it is working.

## True when finished
- **Notify on finish and need.** The phone SHALL get a notification when a task finishes, fails, or waits for approval or an answer, with the app closed. *Test:* when a task finishes while the app is closed, a notification arrives and opens that chat.
- **Not paused mid task.** The machine SHALL not be paused for idleness while a task is working. *Test:* when a task waits silently on a model for over 30 minutes, the machine is still running.
- **Idle again afterwards.** The machine SHALL be left to pause when nothing is working; a task waiting for the owner holds it for at most 30 minutes. *Test:* when an approval is left unanswered for an hour, the machine pauses, and after waking the approval is still there.

## How to check
Owner's phone with the app closed; InstaBox status over time.

## Needs first
O3, O4

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/notifications/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
