# O1: Install the app on my phone and log in

Keeps the app usable only by its owner, installed on a phone, without any server or service key reaching the phone.

## True when finished
- **Installable on the phone.** The app SHALL be installable from the phone browser and open like an app. *Test:* when the owner adds it to the home screen, it opens full screen with the 0.5 name and icon.
- **One owner login.** Every page and request SHALL require one strong password (16 characters or more), after which the phone stays signed in. *Test:* when someone without the password calls any app address, they are refused and get no data.
- **No keys on the phone.** Server, InstaBox and provider keys SHALL stay on the server side. *Test:* when the app files and network traffic on the phone are inspected, no key or server password is found.

## How to check
Installed on the owner's phone; wrong password refused; app files searched for keys.

## Needs first
Nothing.

## Rules for the work
- Spec: `openspec/changes/build-v1/specs/access/spec.md`; design: `openspec/changes/build-v1/design.md`.
- Record behaviour in the software rules. Done means proven, not written.
- Public repo: no passwords, keys, server address or machine ids.
- Needs from the owner: Cloudflare access, and he sets the password himself.
