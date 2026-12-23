#!/usr/bin/env bash
# Usage: (cd app && npm install && npm run build) && developer-workspace/scripts/live/run.sh <path-to-opencode>
set -e
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"; cp "$here/opencode.json" "$work/"
node "$here/fake-model.mjs" & a=$!
node "$here/serve.mjs" & b=$!
(cd "$work" && HOME="$work" "$1" serve --port 4311 > "$work/opencode.log" 2>&1) & c=$!
trap 'kill $a $b $c 2>/dev/null; pkill -f "serve --port 4311" 2>/dev/null || true' EXIT
for i in $(seq 1 60); do curl -sf http://127.0.0.1:4311/global/health >/dev/null && break; sleep 2; done
python3 "$here/test.py" || { tail -40 "$work/opencode.log"; exit 1; }
