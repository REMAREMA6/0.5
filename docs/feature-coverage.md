# Can the screens reach every feature of OpenCode and InstaBox?

**Yes, as screens. Nothing is connected yet.**

- OpenCode: all 188 operations are listed and open a form. All 36 settings open a form.
- InstaBox: all 197 operations are listed and open a form.
- The common ones also have their own button in a named section.
- A browser test pressed 200 buttons at phone size and 200 at PC size: none was dead.

## Sections

**OpenCode:** Server, Agents, MCP servers, Providers, Permissions, Commands and more, All settings, Project, All operations.

**InstaBox:** Machine, Monitor, Snapshots, Access, Files, Secrets, Account, All operations.

**Chat:** search, undo and bring back, branch, shorten, share, helper chats, attach, point to a file, shell command, edit or delete a message, thinking level.

## Not done yet

- All data is sample data. Pressing Run only says which operation would be called.
- Lists such as files, processes and logs are buttons, not real views, until real results exist.
- Edit forms start empty. They will be filled with the current values once connected.
- Which InstaBox operations refuse the API key (marked signed-in sessions only) is not tested.
- Whether an MCP server added while OpenCode runs survives a restart is not tested.

The forms are generated from each service's own API description by `developer-workspace/scripts/gen_api.py`, so new operations and settings appear when it is run again.
