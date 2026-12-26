# Running 0.5

The app is a Cloudflare Worker (`gateway/worker.js`) that keeps the password and connection details in a Durable Object.

## Using it

1. Open your app and choose a password (8 characters or more). Whoever opens it first chooses it.
2. Menu, then **InstaBox key**: paste your InstaBox API key.

Menu, then **Connections**: connect Cloudflare, Vercel, GitHub and Google, or save a key for another service. They stay on Cloudflare; the server asks 0.5 to make each call.
3. From then on, opening the app wakes the server, starts OpenCode and connects.

Change the password under Menu, **Change password**. If you forget it, set the Worker variable `PASSWORD_RESET` to a new word and deploy again.

## Updating it

1. Merge to `main`, then point the `release` branch at it. GitHub builds `release/index.html`.
2. Upload the Worker with its page address set to that build.

The `deploy` workflow is the older route with a Cloudflare token saved as a secret. It does not set `IB_BASE`, so it needs a real InstaBox key.

## Before real use (not done yet)

Give the OpenCode server a password, and lengthen the app password.

## Tested

On every push, against a real OpenCode 1.19.6 and a stand-in model: password, chat, live words, approve, reject, stop, past chats, saving a setting, running an operation.

On the real server: chat, running a command, approval, stop, pause and wake, the menu lists, and saving a setting.

Not tested on the real server: most other buttons that change things. Not built: phone notifications.

## Voice

Save a Groq key under Connections, "Other services, by key", with the name `groq`, and the mic uses Groq Whisper. Without it, or if Groq fails, Cloudflare Whisper is used.
