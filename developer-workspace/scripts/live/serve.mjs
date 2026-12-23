// Runs the gateway on this computer for testing: the built app plus the worker.
import http from "node:http";
import { readFileSync } from "node:fs";
import { Readable } from "node:stream";
import { memoryAuth } from "../../../gateway/memory.mjs";
import worker from "../../../gateway/worker.js";
const page = readFileSync(new URL("../../../app/dist/index.html", import.meta.url));
const env = { AI: { run: async () => ({ text: "words from the test voice" }) }, PUSH_EVERY: "1000", AUTH: memoryAuth({ PUSH_EVERY: "1000", OPENCODE_URL: "http://127.0.0.1:4311" }), MACHINE_ID: "test-machine", INSTABOX_KEY: "none", OPENCODE_URL: "http://127.0.0.1:4311", ASSETS: { fetch: () => new Response(page, { headers: { "content-type": "text/html" } }) } };
http.createServer(async (req, res) => {
  const stop = new AbortController(); res.on("close", () => stop.abort());
  const body = ["GET", "HEAD"].includes(req.method) ? undefined : Readable.toWeb(req);
  const out = await worker.fetch(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body, duplex: "half", signal: stop.signal }), env);
  res.writeHead(out.status, Object.fromEntries(out.headers));
  if (!out.body) return res.end();
  Readable.fromWeb(out.body).on("error", () => res.end()).pipe(res);
}).listen(4500);
