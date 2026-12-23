# 0.5: product recommendation (first version)

2026-12-23. Product management agent method (CIRCLES). **Proposed, not approved.**

## C. Situation
- **Goal:** do real tasks from my phone, in my own app, including what is hard in ChatGPT or Claude, without babysitting it. New product.
- **Limits:** free services only. No deadline given.
- **Today:** code-server, then OpenCode's own web screen: too many steps.
- **Assumption:** one user (me).

## I. Who
Me, on my phone, away from the laptop, wanting a task done on my InstaBox machine. Other parties: InstaBox, the AI model provider, and services reached through token-proxy.

## R. Need
"A Claude-like app" is the want. The need (my inference from the owner's words): *hand a task to my own server from my phone, see what it is doing and stop or correct it, and find the result later, without setting anything up each time.*

## C. Priority
| Need | How often | Cost if missing | Fits goal |
|---|---|---|---|
| See and steer the work | every task | high: the owner says the app has failed | high |
| Connect with no setup steps | every session | high | high |
| Come back without losing work | often | high | high |
| Reach other services (token-proxy) | some tasks | medium | high |
| Organise (projects, library) | sometimes | low | low |

**Chosen:** see and steer the work. Connecting comes with it, because nothing works without it. **Cut for now:** organising, and matching Claude feature for feature.

## L. Options
- **A. Quick win:** chat screen only, on a server I start by hand.
- **B. Core:** app wakes the server, chats, shows each action, stop, approve, past chats.
- **C. Later horizon:** close to Claude: projects, library, files panel, voice, several engines.

## E. Trade-offs
| | A | B | C |
|---|---|---|---|
| Meets the need | no, setup stays | yes | yes |
| Comfortable on phone | partly | yes | yes |
| Running cost | free | free | likely hits free limits sooner |
| Drawback | I would still babysit | more to build and test | long before anything is usable |

## S. Recommendation: B
**First version**
- Installable phone app with a login
- Wake and connect to the server from the app; show its state
- New chat and past chats
- Replies as they are written; each action shown and openable
- Stop, approve or deny, answer questions
- Model picker and permission mode
- Attach a file and download a file
- token-proxy connected (it is a setting on the server)

**Later:** projects, library, search, pinned chats, chat/task switch, quick starters, voice button (the phone keyboard can already type by voice), side panel, other engines.

**Success test:** in the first two weeks, at least 5 real tasks finished from the phone without opening code-server, OpenCode's web screen or the InstaBox dashboard (today: 0).

**Given up:** it will not feel like all of Claude at first.

## Free limits it must live within (checked 2026-12-23)
| Service | Limit | Effect |
|---|---|---|
| InstaBox | 1 machine, 4 vCPU / 8 GiB, 20 GiB disk, 100 GiB traffic a month | enough for one user |
| InstaBox | pauses after 30 idle minutes; a run lasts 120 up to 480 minutes; after a full run, a wait of 5 to 20 minutes, longer if repeated | the app must show this and wait |
| InstaBox | 3 starts a minute, 100 a day | do not retry in a loop |
| Free models in OpenCode | free "for a limited time", limits not published; some providers may train on the data | model must be changeable |
| Cloudflare Workers | 100,000 requests a day, does not sleep | candidate host |
| Render | sleeps after 15 idle minutes, about 1 minute to wake | slower candidate |
| GitHub Actions | free for this public repo | testing |

Sources: https://instabox.sh/docs/account/limits , https://instabox.sh/docs/machines/auto-pause , https://opencode.ai/docs/zen , https://render.com/articles/do-render-apps-sleep-or-have-cold-starts

**Privacy:** big-pickle, the model used in testing, may use chats to improve the model. Recommended default: a free model listed as zero-retention (today DeepSeek V4.1 Flash Free). Never put tokens in a chat.

**For system design:** InstaBox says an HTTP request to a public port wakes a paused machine. That might remove the need for a separate always-on control service. It needs testing, and a strong password if used.

## Handoff
- **Approved:** feature list of what Claude's screens show; own front end; OpenCode on InstaBox first; token-proxy stays separate.
- **Proposed:** everything in this recommendation, and the rules in `rules/product.capture.json`.
- **Deferred:** the "Later" list.
- **Open:** approval of the first version; which model may see my data.
