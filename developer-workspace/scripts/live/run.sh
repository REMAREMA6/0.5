#!/usr/bin/env bash
# Usage: (cd app && npm install && npm run build) && developer-workspace/scripts/live/run.sh <path-to-opencode>
set -e
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"; mkdir "$work/home" "$work/project"; cp "$here/opencode.json" "$work/project/"
git init -q "$work/project"
# OpenCode keeps its data in HOME. It must not sit inside the project it scans.
node "$here/fake-model.mjs" & a=$!
node "$here/serve.mjs" & b=$!
node "$here/fake-services.mjs" & d=$!
(cd "$work/project" && HOME="$work/home" "$1" serve --port 4311 > "$work/opencode.log" 2>&1) & c=$!
trap 'kill $a $b $c $d 2>/dev/null || true; pkill -f "serve --port 4311" || true' EXIT
for i in $(seq 1 60); do curl -sf -m 5 http://127.0.0.1:4311/global/health >/dev/null && break; sleep 2; done
# A brand-new OpenCode installs packages on first use and stops answering for about a minute.
# Send one message, then wait until it has answered quickly for 20 seconds in a row.
o=http://127.0.0.1:4311; j='content-type: application/json'
s=$(curl -sf -m 60 -X POST -H "$j" -d '{}' $o/session | sed 's/.*"id":"\(ses_[^"]*\)".*/\1/')
curl -sf -m 60 -X POST -H "$j" -d '{"parts":[{"type":"text","text":"warm up"}]}' $o/session/$s/prompt_async
calm=0; for i in $(seq 1 240); do sleep 2; if curl -sf -m 1 $o/session >/dev/null; then calm=$((calm+1)); else calm=0; fi; [ $calm -ge 10 ] && break; done
echo "warm-up took about $((i*2)) seconds"
{ python3 "$here/test.py" && python3 "$here/clicks.py"; } || { tail -40 "$work/opencode.log"; ps -eo pcpu,rss,etimes,args | grep "[o]pencode serve"; exit 1; }
