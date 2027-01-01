# O5: Choose the agent and model

Lets the owner switch agent and model in the same chat and use his own model providers, including a free model on the machine.

## True when finished
- **Switch agent.** The owner SHALL switch agent for the next message and call helper agents. *Test:* when the owner picks plan and sends, the plan agent answers.
- **Switch model.** The owner SHALL switch model in the same chat; a new chat SHALL start with the model used last. *Test:* when the owner switches model, closes the app and starts a new chat, that model is selected.
- **Own providers, key entered once.** The owner SHALL add a provider's key once and use its models without any proxy service in between.
- **Account and paid key kept apart.** The OpenCode account and an OpenCode Go key SHALL be separate providers.
- **Free model on the machine.** A small open model SHALL run on the machine, start by itself, and be listed as free.

## How to check
One real task per provider; restart the machine and send a message to the free model.

## Needs first
O3

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/models/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
