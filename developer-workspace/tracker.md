# Tracker

## Now
- [x] Screens with sample data, phone and PC (`app/`)
- [x] Password, gateway (`gateway/`) and live chat, with a live test on every push
- [ ] Owner sets the secrets and runs the deploy workflow (`docs/deploy.md`)
- [ ] Try it on the real server and fix what breaks
- [ ] Replace sample rows in panels with real data; fill edit forms with current values

## Outcomes (none is finished until tried on the real server)
| Issue | Outcome | Connected |
|---|---|---|
| #19 | O1 install and log in | login yes, install no |
| #20 | O2 connect to server | yes, stand-in only |
| #21 | O3 chat, stop, past chats | yes, stand-in only |
| #22 | O4 approvals and questions | approvals tested, questions not |
| #23 | O5 agents and models | pickers yes, not tested |
| #24 | O6 everything OpenCode can do | operations yes, panels partly |
| #25 | O7 InstaBox | wired, not tested |
| #26 | O8 notifications | no |
| #27 | O9 limit messages | no |

## Notes for the next developer
- A brand-new OpenCode installs packages on first use and does not answer for about a minute. The live test warms it up first.
- The live test is `developer-workspace/scripts/live/run.sh <path-to-opencode>`.
