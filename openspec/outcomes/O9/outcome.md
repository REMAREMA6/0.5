# O9: See limits clearly instead of errors (recommended, not yet approved)

When a free service refuses, the owner sees what happened and what to do next.

## True when finished
- **Explain server limits.** Cooldown, monthly hours used up, and token-proxy waking SHALL be shown in plain words, with no retry loop. *Test:* when InstaBox answers that monthly hours are used up, the app says so and stops retrying.
- **Explain model limits.** When a model refuses for a limit, the app SHALL say so and offer another model in the same chat. *Test:* when a model returns a limit error, the owner can switch and resend.

## How to check
Feed each refusal to the app (simulated is fine; label it simulated).

## Needs first
O3, O5

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/limits/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
