# O6: Do anything OpenCode can do

Gives the owner control of everything on the OpenCode server from the app, not a chosen few actions.

## True when finished
- **Common actions have controls.** Commands, changed files, to-do list, undo, branch, shorten, terminal, settings, plug-ins and update SHALL each have a control. *Test:* when the owner changes a setting in the app, the server uses the new value.
- **Nothing is out of reach.** Every operation the running server lists SHALL be usable from the app, including ones without their own control. *Test:* when the server gains or has an operation with no control, the owner can still find it, fill it in and run it.
- **Confirm destructive actions.** Delete and settings changes made in the app SHALL ask for confirmation. *Test:* when the owner taps delete, nothing happens until confirmed.

## How to check
Compare the server's operation list with what the app can run; none missing.

## Needs first
O3, O4

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/opencode-control/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
