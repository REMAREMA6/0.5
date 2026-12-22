# Other pieces (2026-12-22)

## opencode-manager (commit 3ffe7eba, MIT)
Run on GitHub Actions: built, started and healthy. Memory about 183 MB while idle. Built image 5.02 GB. The first screen asks to create an admin account; nothing was entered, so screens behind it were not observed.
It runs its own OpenCode (reported 2.6.6, which is also its minimum). Our InstaBox machine has 1.19.6. No setting for attaching to a server that is already running was found (documentation and a quick look at the source; unverified).

**Recommendation:** build our own small front end on OpenCode's API and use opencode-manager as a guide.

**For system design:** decide whether to upgrade InstaBox's OpenCode to 2.x before building. The chat test here was on 1.19.6 only.

## Perch AI
Its CLI can be driven by another program through the Agent Client Protocol (`perch acp`), or `perch run`. Source: README of the `perchai-cli` npm package 2.4.153.
- Needs a Perch sign-in.
- Through ACP it ignores MCP servers passed by the app (it uses its own config files), and runs one chat at a time.
- Its licence is proprietary ("see LICENSE").
Not run. Possible as a second back end later.

## token-proxy
Offers an MCP server over Streamable HTTP with a `proxy_request` tool (API, command and transfer modes). OpenCode can be configured with remote MCP servers, but the two have not been connected and tested.
