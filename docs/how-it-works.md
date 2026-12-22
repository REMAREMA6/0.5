# How 0.5 works

## Parts
1. **0.5 app** (on the phone): the chat screen. It holds no server keys.
2. **0.5 control service** (small, always online; hosting to be chosen): handles login, wakes or starts the InstaBox machine, and passes messages both ways.
3. **OpenCode server** (on InstaBox): does the work.
4. **token-proxy** (separate): extra abilities and third-party services, over MCP.

## One message
App -> control service (wakes the machine if paused) -> OpenCode server over HTTP -> OpenCode streams events back -> app shows each step.

## Owner requirements
- From the app I can control what happens at the server and know everything happening there. If not, the front end has failed.
- It runs itself. I do not babysit it.
- The Claude app is the main reference for how it behaves.
- A mature, calm design. Nothing shiny. 0.5 keeps its own identity.
