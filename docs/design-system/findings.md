# Problems found: 0.5

- Method: inspection by one agent; automated check with axe-core. No users.
- Version: `main` at d0ff0b2, run locally with a real OpenCode 1.19.6, a stand-in model and stand-in InstaBox services.
- Devices: browser at 360 x 740 (phone size) and 1280 x 800.
- Severity 0 to 4, provisional (one evaluator).

| No. | Where | Problem | Rule | Sev. | Proposed fix | Fixed and checked again |
|---|---|---|---|---|---|---|
| F1 | Action dialogs, e.g. Stop ([screen](screens/phone-stop-machine.png)) | Code names as labels (`discardMemory`, `timeoutSeconds`), `now` asked twice, API address shown | R2; match with the real world | 3 | Plain labels, ask once, tuck away optional fields and the address | Fixed: plain labels, each asked once, rest under "More options" |
| F2 | Release keep-awake ([screen](screens/phone-release-awake.png)) | Asks the person to type a `leaseID` | R3; recognition rather than recall | 3 | List what is held, each with a Release button | Fixed: no ID to type |
| F3 | Chat ([OpenCode](screens/chat-opencode.png), [Perch](screens/chat-perch.png)) | The two look the same apart from the agent list; the screen does not name the server | R1 | 2 | Show the name in the header | Fixed: header and message box name the agent |
| F4 | InstaBox buttons ([screen](screens/phone-instabox-secrets.png)) | "See", "Choose", "List", "Me" do not say what they act on | R4 | 2 | Name the thing: "See secrets" | Fixed: buttons name the thing |
| F5 | Action dialogs | Final button is "Run" or "Confirm" | R4 | 2 | Use the action: "Stop machine" | Fixed: the last button repeats the action |
| F6 | Look-only actions | Opening "See" needs a second press on "Run" | Suitability for the task | 2 | Show the result at once | Fixed: shown at once |
| F7 | InstaBox and OpenCode tabs | The row is cut off on a phone; later tabs are hidden with little sign | Recognition rather than recall | 2 | Show that the row scrolls, or wrap or group the tabs | Fixed: tabs wrap, none hidden |
| F8 | Password, key and message fields | Placeholder is the only visible label | R5 | 2 | Add visible labels | Fixed: visible labels |
| F9 | All operations | A raw list of API addresses | Match with the real world | 2 | Keep it as an advanced screen and say so | Fixed: renamed "Advanced", explained, plain names first |
| F10 | Empty chat screen | Empty heading (axe `empty-heading`, minor) | Self-descriptiveness for screen readers | 1 | Give it text or remove it | Fixed: "New chat" |
| F11 | Connections, "Get a key" | 20 px tall. Below Apple's 44 pt; likely passes WCAG's 24 px rule through its spacing exception | Target size | 1 | Make the tap area taller | Fixed: taller |

## Passed

- The automated check reported no contrast or other failures apart from F10.
- A focus outline shows on the controls tried with the keyboard.
- No sideways page scrolling at phone size.
- Delete chat and the delete or revoke dialogs seen ask first.
- Server not answering: says so and offers "Wake it" and "Try again".

## Noticed, not covered by our rules

- Some dialog fields use text under 16 px, which makes iPhone Safari zoom in when tapped (not tried on an iPhone).

## Not checked

The live server, a real phone, Safari, a screen reader, 200% zoom, full keyboard use, voice recording, sign-ins under Connections, and most of the operation forms.

## Also found while fixing, and fixed

- "Run command" asked for code (JSON); it is now a plain box.
- Removing a key or sign-in happened on one tap; it now asks first.
- Stopping the machine, restoring a snapshot and resetting a worktree had no warning.
- Long lists of providers showed every button at once; each entry now opens.
- Answers were shown as code; they are now readable, with the raw answer underneath.

## Checked again

The 27 checks of the real app, every button (1,239 presses at phone and laptop size) and axe-core on 42 phone screens: no failures. Same limits as below.

## Still open

- "Check a change's progress" still needs its ID typed.
- Lists to choose from (keys, sessions, vault) were not tried with real InstaBox data.
- Explanations taken from the servers still use their words ("sandbox").
- Perch connectors are edited as a file (JSON).
- Users have not tried it: still **not accepted**.
