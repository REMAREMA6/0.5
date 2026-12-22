# OpenCode server: observed (2026-12-22)

Ran `opencode-ai@1.19.6` in a temporary sandbox with `opencode serve --port 4096`, in an empty Git folder.

## Seen working
- `GET /global/health` reported healthy, version 1.19.6.
- `GET /doc` lists 188 operations.
- `POST /session` created a session.
- `POST /session/{id}/shell` ran a command that wrote a file and returned its output.
- `GET /file/content` read that file back.
- `GET /event` streamed: session.created, session.status, message.updated, message.part.updated, session.idle and others.

## Listed by the server, not yet exercised
Terminal (`/pty`), questions and permission replies, abort of running work, fork, revert, diff, todo, file search.

## Not tested
- A chat message answered by an AI model.
- opencode-manager.
