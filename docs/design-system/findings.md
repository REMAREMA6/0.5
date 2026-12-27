# Problems found: 0.5

- Method: inspection by one agent; automated check with axe-core. No users.
- Version: `main` at d0ff0b2, run locally with a real OpenCode 1.19.6, a stand-in model and stand-in InstaBox services.
- Devices: browser at 360 x 740 (phone size) and 1280 x 800.
- Severity 0 to 4, provisional (one evaluator).

| No. | Where | Problem | Rule | Sev. | Proposed fix |
|---|---|---|---|---|---|
| F1 | Action dialogs, e.g. Stop ([screen](screens/phone-stop-machine.png)) | Code names as labels (`discardMemory`, `timeoutSeconds`), `now` asked twice, API address shown | R2; match with the real world | 3 | Plain labels, ask once, tuck away optional fields and the address |
| F2 | Release keep-awake ([screen](screens/phone-release-awake.png)) | Asks the person to type a `leaseID` | R3; recognition rather than recall | 3 | List what is held, each with a Release button |
| F3 | Chat ([OpenCode](screens/chat-opencode.png), [Perch](screens/chat-perch.png)) | The two look the same apart from the agent list; the screen does not name the server | R1 | 2 | Show the name in the header |
| F4 | InstaBox buttons ([screen](screens/phone-instabox-secrets.png)) | "See", "Choose", "List", "Me" do not say what they act on | R4 | 2 | Name the thing: "See secrets" |
| F5 | Action dialogs | Final button is "Run" or "Confirm" | R4 | 2 | Use the action: "Stop machine" |
| F6 | Look-only actions | Opening "See" needs a second press on "Run" | Suitability for the task | 2 | Show the result at once |
| F7 | InstaBox and OpenCode tabs | The row is cut off on a phone; later tabs are hidden with little sign | Recognition rather than recall | 2 | Show that the row scrolls, or wrap or group the tabs |
| F8 | Password, key and message fields | Placeholder is the only visible label | R5 | 2 | Add visible labels |
| F9 | All operations | A raw list of API addresses | Match with the real world | 2 | Keep it as an advanced screen and say so |
| F10 | Empty chat screen | Empty heading (axe `empty-heading`, minor) | Self-descriptiveness for screen readers | 1 | Give it text or remove it |
| F11 | Connections, "Get a key" | 20 px tall. Below Apple's 44 pt; likely passes WCAG's 24 px rule through its spacing exception | Target size | 1 | Make the tap area taller |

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
