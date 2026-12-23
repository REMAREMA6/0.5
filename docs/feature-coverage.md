# Can the screens reach every feature of OpenCode and InstaBox?

**Yes, as screens. The app is now connected, and tested against a real OpenCode server with a stand-in model.**

- OpenCode: all 188 operations are listed and open a form. All 36 settings open a form.
- InstaBox: all 197 operations are listed and open a form.
- The common ones also have their own button in a named section.
- A browser test pressed 200 buttons at phone size and 200 at PC size: none was dead.

## Sections

**OpenCode:** Server, Agents, MCP servers, Providers, Permissions, Commands and more, All settings, Project, All operations.

**InstaBox:** Machine, Monitor, Snapshots, Access, Files, Secrets, Account, All operations.

**Chat:** search, undo and bring back, branch, shorten, share, helper chats, attach, point to a file, shell command, edit or delete a message, thinking level.

## Working when connected

Password, chat, words appearing live, approve or reject, stop, past chats, running any operation, saving a setting.

## Not done yet

- Some panels still show sample rows instead of what is on your server.
- Some chat extras listed above are not wired in the connected chat yet.
- Edit forms start empty. They should be filled with the current values.
- Nothing is tested against your server, real InstaBox or real models.
- Which InstaBox operations refuse the API key (marked signed-in sessions only) is not tested.
- Whether an MCP server added while OpenCode runs survives a restart is not tested.

The forms are generated from each service's own API description by `developer-workspace/scripts/gen_api.py`, so new operations and settings appear when it is run again.
