# 0.5: product recommendation (first version)

2026-12-23. Product management agent method (CIRCLES). **Proposed, not approved**, except the owner's requirement below.

## Owner's requirement
> I should be able to use my app to operate and make changes to OpenCode that is sitting on InstaBox, and also make changes to InstaBox.

This is not limited to any examples or lists in these documents.

## C. Situation
- **Goal:** do real tasks from my phone, in my own app, including what is hard in ChatGPT or Claude, without babysitting it. New product.
- **Limits:** free services only. No deadline given.
- **Today:** code-server, then OpenCode's own web screen: too many steps.
- **Assumption:** one user (me).

## I. Who
Me, on my phone, away from the laptop, operating and changing OpenCode and my InstaBox machine. Other parties: InstaBox, the AI model providers, and services reached through token-proxy.

## R. Need
"A Claude-like app" is the want. The need: *operate and change my own server from my phone, see what is happening, stop or correct it, and find the result later, without setting anything up each time.*

## C. Priority
| Need | How often | Cost if missing | Fits goal |
|---|---|---|---|
| Operate and change OpenCode and InstaBox | every session | high: owner's requirement | high |
| See and steer the work | every task | high: the owner says the app has failed | high |
| Connect with no setup steps | every session | high | high |
| Come back without losing work | often | high | high |
| Reach other services (token-proxy) | some tasks | medium | high |
| Organise (projects, library) | sometimes | low | low |

**Chosen:** operate, change, see and steer. Connecting comes with it, because nothing works without it. **Cut for now:** organising, and matching Claude feature for feature.

## L. Options
- **A. Quick win:** chat screen only, on a server I start by hand.
- **B. Core:** app operates and changes OpenCode and InstaBox, and shows everything.
- **C. Later horizon:** close to Claude as well: projects, library, voice, several engines.

## E. Trade-offs
| | A | B | C |
|---|---|---|---|
| Meets the need | no | yes | yes |
| Comfortable on phone | partly | yes | yes |
| Running cost | free | free | likely hits free limits sooner |
| Drawback | I would still need other screens | much more to build and test; more to protect | long before anything is usable |

## S. Recommendation: B
**First version**
- Installable phone app with a login
- Operate and make changes to OpenCode on InstaBox
- Make changes to InstaBox
- See what is happening, stop, approve and answer
- Past chats
- NVIDIA and Kilo models; token-proxy connected

**Later:** projects, library, search, pinned chats, chat/task switch, quick starters, voice button, other engines.

**Success test:** in the first two weeks, at least 5 real tasks finished from the phone without opening code-server, OpenCode's web screen or the InstaBox dashboard (today: 0).

**Given up:** it will not feel like all of Claude at first.

## Free limits it must live within (checked 2026-12-23)
See also [real-world-limits.md](real-world-limits.md).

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

**Privacy:** big-pickle, the model used in testing, may use chats to improve the model. Never put tokens in a chat.

**For system design:** InstaBox changes must still work when OpenCode is stopped or broken. InstaBox says an HTTP request to a public port wakes a paused machine; this needs testing, with a strong password if used.

## Handoff
- **Approved:** the owner's requirement above; feature list of what Claude's screens show; own front end; OpenCode on InstaBox first; token-proxy stays separate.
- **Proposed:** the rest of this recommendation.
- **Deferred:** the "Later" list.
- **Open:** approval of the first version; which model may see my data.
