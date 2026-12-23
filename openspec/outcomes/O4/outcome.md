# O4: Be asked before anything risky, and answer questions

The agent works on its own but stops for the owner before deleting, installing, or changing settings or ports.

## True when finished
- **Runs on its own.** Ordinary actions SHALL run without asking. *Test:* when the agent reads files or edits project code, no approval is asked.
- **Asks before risky actions.** The agent SHALL ask before deleting, installing, or changing settings or ports. *Test:* when it tries to delete a file, install a package, edit a settings file or open a port, it waits and the app shows exactly what it wants to do.
- **Answer from the phone.** The owner SHALL approve once, approve always, or reject, and answer the agent's questions. *Test:* when the owner rejects a delete, nothing is deleted and the agent is told.

## How to check
Trigger one case of each kind and record what happened. List the ways found that skip the question.

## Needs first
O3

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/approvals/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
