# Reverse engineering: first pass (2026-12-22)

A survey. No software rules yet.

## Existing front ends (all MIT licence)
| Project | Stars | Last push | Note |
|---|---|---|---|
| chriswritescode-dev/opencode-manager | 1126 | 2026-12-22 | Mobile-first, installable, chat, files, Git. First to try. |
| jdormit/opencode-web | 4 | 2026-11-24 | UX inspired by Claude mobile apps. Needs OpenCode 2.0.29 or later. |
| AbdelftahZowail/opencode-webui | 7 | 2026-10-19 | Built for the OpenCode v2 engine. |

## InstaBox free plan limits
- One machine.
- Pauses after 30 idle minutes. A lease can prevent this.
- A run starts at 120 minutes and can grow with use to 480. At the limit it pauses and cannot wake until a cooldown ends.
- Source: https://instabox.sh/docs/machines/auto-pause
