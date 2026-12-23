// SAMPLE DATA ONLY. Nothing here comes from a real server. Replace with the engine module (design.md, decision 6).
export const chats = ["Fix the login page", "Set up token-proxy plug-in", "Clean old logs", "Update README"];
export const agents = [
  { id: "build", note: "Does the work" },
  { id: "plan", note: "Plans, changes nothing" },
];
export const models = [
  { id: "DeepSeek V4.1 Flash Free", from: "OpenCode" },
  { id: "Big Pickle", from: "OpenCode" },
  { id: "A Kilo free model", from: "Kilo, through token-proxy" },
  { id: "An NVIDIA free model", from: "NVIDIA, through token-proxy" },
];
export const commands = ["/init", "/review", "/customize-opencode"];
export const openCodeOps = [
  "GET /global/health", "GET /session", "POST /session/{id}/abort", "POST /session/{id}/fork",
  "POST /session/{id}/revert", "POST /session/{id}/summarize", "PATCH /config", "POST /global/upgrade",
  "GET /mcp", "POST /pty", "GET /find/file",
];
export const instaboxOps = [
  "GET /v1/machines", "GET /v1/me", "GET /v1/templates", "POST /v1/machines/{id}/suspend",
  "POST /v1/machines/{id}/resume", "POST /v1/machines/{id}/exec", "POST /v1/machines/{id}/ports",
  "DELETE /v1/machines/{id}",
];
