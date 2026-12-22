# 0.5: project report

Date: 2026-12-22

## What it is
My own AI app. A chat box modelled on Claude's, installable on my phone and easy to customise.

## Why
- Connecting to OpenCode on InstaBox today takes too many steps.
- OpenCode's own browser interface and settings are unfamiliar and hard to change.

## Shape
- **Front end:** the 0.5 app.
- **Back end:** OpenCode server on InstaBox first. Other servers (for example Perch AI) can be added or swapped in.
- **token-proxy:** stays a separate product. It plugs into 0.5, and into other AI tools, so agents can do more.
- Work runs on the server, so it continues when the app is closed, within the server's limits.

## Constraints
- Real world: mainly free services.
- Technical: to be set in the system design.
- The app will control a server and reach tokens, so it needs a strong login.

## Plan
| Step | Issue | Agent |
|---|---|---|
| Find what exists | #2 | reverse engineering |
| Plan the product | #3 | product management |
| Design the system | #4 | OpenSpec architect |
| Build and check | #5 | developer |
| Final goal | #6 | |

The agents' workflow is not changed. There is no separate software assurance step: everything is checked while it is built.
