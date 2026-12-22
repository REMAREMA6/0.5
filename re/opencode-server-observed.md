# OpenCode server: observed (2026-12-22)

`opencode-ai@1.19.6`, `opencode serve`, no password, empty Git folder. Run 1: temporary sandbox. Run 2: GitHub Actions (run 51056341824).

## Seen working
- Health and version; 188 operations listed at `/doc`.
- Create a session; run a shell command that writes a file; read it back.
- Send a chat message and get an AI reply (model big-pickle). The file it was asked for was created.
- Events streamed during the turn, including partial reply text (`message.part.delta`), `file.edited` and `session.idle`.

## Not yet exercised
Stopping running work, permission replies, questions, terminal, reconnecting, fork, revert.

Rules: `re/rules/opencode-server.capture.json` (checked against the Software Rules schema; marked incomplete).
