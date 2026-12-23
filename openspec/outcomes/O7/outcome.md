# O7: Make changes to InstaBox, even when OpenCode is down

Gives the owner control of his InstaBox machine from the app without depending on OpenCode.

## True when finished
- **Machine control.** The app SHALL show the machine and start, pause, resume it, run commands, work with files and manage ports. *Test:* when the owner publishes a port from the app, it appears on InstaBox.
- **Works when OpenCode is broken.** InstaBox control SHALL not depend on OpenCode running. *Test:* when OpenCode is stopped, the owner can see it, restart it and run commands.
- **Nothing is out of reach.** Every InstaBox operation the account allows SHALL be usable from the app. *Test:* when an operation has no control of its own, the owner can still run it.
- **Confirm destructive actions.** Delete, port and settings changes SHALL ask for confirmation; deleting the machine SHALL require typing its name. *Test:* when the owner taps delete machine, nothing is deleted without the typed name.

## How to check
Stop OpenCode, then fix it from the phone. Do not test machine deletion on the real machine.

## Needs first
O2

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/instabox-control/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
