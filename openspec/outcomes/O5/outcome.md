# O5: Choose the agent and model, including NVIDIA and Kilo

Lets the owner switch agent and model in the same chat and use his own NVIDIA and Kilo models through token-proxy.

## True when finished
- **Switch agent.** The owner SHALL switch agent for the next message and call helper agents. *Test:* when the owner picks plan and sends, the plan agent answers.
- **Switch model.** The owner SHALL switch model in the same chat; a new chat SHALL start with the model used last. *Test:* when the owner switches model, closes the app and starts a new chat, that model is selected.
- **NVIDIA and Kilo through token-proxy.** NVIDIA and Kilo models SHALL work through token-proxy so their real keys are not on the server. *Test:* when the owner picks a Kilo model and then an NVIDIA model and gives a task needing a file edit, both reply and edit the file, or the app says which cannot.
- **token-proxy as a plug-in.** token-proxy SHALL be connected to OpenCode as a separate plug-in that can be turned off. *Test:* when the owner turns it on and asks the agent to list his repositories, the agent does it through token-proxy.

## How to check
One real task per provider; search the server configuration for real provider keys.

## Needs first
O3

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/models/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
