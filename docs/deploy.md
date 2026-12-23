# Put 0.5 online

You do this once. You type the secrets yourself; they never go in the code.

1. In Cloudflare, make an API token from the "Edit Cloudflare Workers" template. Copy your account ID.
2. In this repository: Settings, then Secrets and variables, then Actions. Add:

| Secret | What it is |
|---|---|
| `CLOUDFLARE_API_TOKEN` | the token from step 1 |
| `CLOUDFLARE_ACCOUNT_ID` | your account ID |
| `INSTABOX_KEY` | an InstaBox API key |
| `MACHINE_ID` | the machine OpenCode runs on |
| `OPENCODE_URL` | the https address of the OpenCode server |
| `OPENCODE_PASSWORD` | only if the OpenCode server has a password |

3. Actions, then **deploy**, then **Run workflow**. The log ends with your app's address.
4. Open that address **right away** and choose your app password (8 characters or more). Whoever opens it first chooses it.

## Your password

- Change it in the app: menu, then **Change password**.
- Forgot it: add a secret `PASSWORD_RESET` with any new word, run **deploy** again, then choose a new password.

## Before real use

Give the OpenCode server a password (`OPENCODE_SERVER_PASSWORD`), add it as `OPENCODE_PASSWORD`, and deploy again. Without one, anyone who finds the server's address can run commands on it.

## What has been tested

Tested on every push with a real OpenCode 1.19.6 server and a stand-in model: choosing and changing the password, chat, live words, approve, reject, stop, past chats, running an operation.

Not tested yet: your real server, real InstaBox, real models, your phone.

Some OpenCode and InstaBox panels still show sample rows.
