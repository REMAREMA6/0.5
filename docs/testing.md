# Testing before anything goes live

The `check` workflow runs on every pull request, on `main`, and again before `release` builds the page.
If it fails, no page is built.

1. Server tests (`gateway/*.test.mjs`) and the build with type check.
2. `developer-workspace/scripts/live/test.py`: the real app against a real OpenCode server.
3. `developer-workspace/scripts/live/clicks.py`: presses every button on every screen. It fails when a button does
   nothing, the page breaks, the server answers 500, or a button is added or removed without updating `buttons.txt`.

Run it yourself:

    (cd app && npm install && npm run build) && developer-workspace/scripts/live/run.sh <path-to-opencode>

After adding or removing a button, run it with `UPDATE=1` and check the diff of `buttons.txt`.

## What it cannot prove

InstaBox, Perch, and the GitHub, Google, Cloudflare and Vercel sign-ins are pretend services in these tests.
Check each with your own account the first time you connect it.

The sample preview (the app opened without its server) is not covered.
