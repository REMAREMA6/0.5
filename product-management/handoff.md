# 0.5: product handoff to the architect

2026-12-23.

## Decided by the owner
- The first version in [recommendation.md](recommendation.md) is the one to design.
- "I should be able to use my app to operate and make changes to OpenCode that is sitting on InstaBox, and also make changes to InstaBox." Not limited to any examples.
- Approvals: the agent runs on its own, but asks before deleting, installing, or changing settings or ports.
- Notifications, in V1: tell me when a task finishes or needs me.
- Default model: whichever I used last.
- Login: just me, with one strong password.
- Do not over engineer.
- If InstaBox drops its free plan: stop and find an alternative, or pay if we are earning by then.

## Recommended, not decided
- How the product should deal with the limits in [real-world-limits.md](real-world-limits.md).

## To consider later
- OpenCode Go, $10 a month.

## Software rules
- [rules/product.capture.json](rules/product.capture.json)
- [../re/rules/opencode-server.capture.json](../re/rules/opencode-server.capture.json) (about OpenCode, not about 0.5)

## Not proven
Stop, approvals, reconnecting, waking InstaBox from the app, and NVIDIA or Kilo through token-proxy.
