# Put 0.5 online

You do this once. You type the secrets yourself; they never go in the code.

1. On the OpenCode server, set a password (`OPENCODE_SERVER_PASSWORD`) and restart it.
2. In Cloudflare, make an API token from the "Edit Cloudflare Workers" template. Copy your account ID.
3. In this repository: Settings, then Secrets and variables, then Actions. Add:

| Secret | What it is |
|---|---|
| `CLOUDFLARE_API_TOKEN` | the token from step 2 |
| `CLOUDFLARE_ACCOUNT_ID` | your account ID |
| `APP_PASSWORD` | the password you will type to open 0.5 (12 characters or more) |
| `INSTABOX_KEY` | an InstaBox API key |
| `MACHINE_ID` | the machine OpenCode runs on |
| `OPENCODE_URL` | the https address of the OpenCode server |
| `OPENCODE_PASSWORD` | the password from step 1 |

4. Actions, then **deploy**, then **Run workflow**. The log ends with your app's address.
5. Open that address on your phone and type your app password.

## What has been tested

Tested on every push with a real OpenCode 1.19.6 server and a stand-in model: password, chat, live words, approve, reject, stop, past chats, running an operation.

Not tested yet: your real server, real InstaBox, real models, your phone.

Some OpenCode and InstaBox panels still show sample rows.
