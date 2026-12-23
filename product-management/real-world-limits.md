# 0.5: real-world limits the first recommendation missed

2026-12-23. Adds to [recommendation.md](recommendation.md). The "must do" column is **proposed**.

| Limit | What is known | The app must |
|---|---|---|
| InstaBox monthly hours | InstaBox's API can refuse a free machine with `credit_exhausted` when a monthly cap is enforced; it runs again next month (UTC). The number of hours was not found in the docs or on the account. | show that clearly instead of retrying; let the server pause when idle |
| token-proxy asleep | It is on Render's free plan (checked on the account). It sleeps after 15 idle minutes and takes about a minute to wake. | wake it early and show "waking" |
| Big Pickle | Limited; the owner usually has to switch to a free Kilo or NVIDIA model | switch model in one tap, in the same chat |
| Kilo free models | 200 requests an hour per IP address; the free list changes; some require data collection | show when it resets or offer another model |
| NVIDIA free models | about 40 requests a minute (check your own on build.nvidia.com); for testing, not production; NVIDIA records prompts and answers | wait and retry; warn before private work |
| DeepSeek V4.1 Flash 1214 Free | 200K context, 32K output, free for a limited time, daily limit not published, works only through OpenCode | show how full the chat is |
| Weak phone network | not measured | reconnect and reload what was missed |
| Phone pauses background apps | a web app cannot rely on staying connected | keep the work running on the server; tell me when it is done (notification, to be designed) |
| Mobile data cost | not measured | load small; do not re-download whole chats |
| One free machine, no backup | chats live only on that machine | keep a copy somewhere else (where is for design) |
| Free terms can change | InstaBox and the free models can stop being free | keep the server and model replaceable |
| Small control service | Cloudflare Workers free allows 10 ms CPU per request; Render free sleeps | keep that service thin |

Sources: https://instabox.sh/docs/account/limits , https://api.instabox.sh/v1/openapi.json , https://render.com/articles/do-render-apps-sleep-or-have-cold-starts , https://developers.cloudflare.com/workers/platform/limits , https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/gateway/usage-and-billing.md , https://byoklist.com/guides/nvidia-api-key , https://apidog.com/blog/deepseek-v4-1-flash-free-opencode/
