// Stand-ins for InstaBox and Perch, so every button can be pressed without anyone's keys.
import http from "node:http";
const perchChats = [{ id: "pc_one", title: "A Perch chat" }];
const box = { id: "test-machine", name: "test-box", state: "running", desiredState: "running", spec: { vcpus: 4, memMiB: 8192, persistentDiskGiB: 20 } };
http.createServer(async (req, res) => {
  let sent = ""; for await (const part of req) sent += part;
  const url = new URL(req.url, "http://x"), path = url.pathname, m = req.method;
  const say = (body, status = 200) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(body)); };
  if (path === "/event") { res.writeHead(200, { "content-type": "text/event-stream" }); return res.write(": hello\n\n"); }
  // Perch
  if (path === "/session" && m === "GET") return say(perchChats);
  if (path.startsWith("/session/") && m === "DELETE") return say(true);
  if (path === "/session/status") return say({});
  if (path.endsWith("/message") || path === "/permission" || path === "/question") return say([]);
  if (path === "/agent") return say([{ name: "auto_review", mode: "primary" }]);
  if (path === "/config/providers") return say({ providers: [] });
  if (path === "/cli") return say({ output: "Test output" });
  if (path === "/mcp-file") return say({ mcpServers: {} });
  // InstaBox
  if (path === "/v1/machines" && m === "GET") return say({ machines: [box] });
  if (path === "/v1/machines/test-machine") return say(box);
  if (path === "/v1/orgs") return say({ orgs: [{ id: "org1" }] });
  if (path === "/v1/snapshots") return say({ snapshots: [{ id: "s1", name: "test-snapshot" }] });
  if (path.endsWith("/ports") && m === "GET") return say({ ports: [{ port: 4096, name: "OpenCode" }] });
  if (path.endsWith("/ports") && m === "POST") return say({ url: sent.includes("4097") ? "http://127.0.0.1:4600" : "http://127.0.0.1:4311", token: "test" });
  if (path.endsWith("/exec")) return say({ exitCode: 0, stdout: "test" });
  if (path.endsWith("/files") && m === "GET") return say({ error: "not found" }, 404);
  return say({ ok: true });
}).listen(4600);
