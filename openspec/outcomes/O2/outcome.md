# O2: Connect to my server and see its state

Lets the owner reach the OpenCode server on InstaBox from the app and always know what state it is in.

## True when finished
- **Protected server.** The OpenCode server SHALL require a password, held only by the server side of 0.5. *Test:* when the server is called without the password, it refuses.
- **State is always shown.** The app SHALL show whether the server is on, paused, waking, or unreachable, and why when known. *Test:* when the server is paused and the owner opens the app, the app says so and shows waking until it is ready.
- **No setup to connect.** Opening the app SHALL wake and connect the server without any manual step, whether InstaBox paused it or it was paused by hand. *Test:* when the machine was paused by hand and the owner sends a message, the app resumes it and delivers the message once.

## How to check
Pause the machine both ways (idle, by hand) and open the app each time.

## Needs first
O1

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/server-connection/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
