// SAMPLE DATA ONLY. Nothing here comes from a real server. Replace with the engine module (design.md, decision 6).
export const chats = ["Fix the login page", "Set up token-proxy plug-in", "Clean old logs", "Update README"];
export const agents = [
  { id: "build", note: "Does the work" },
  { id: "plan", note: "Plans, changes nothing" },
  { id: "general", note: "Helper for bigger jobs" },
  { id: "explore", note: "Helper that only looks" },
];
export const models = [
  { id: "DeepSeek V4.1 Flash Free", from: "OpenCode" },
  { id: "Big Pickle", from: "OpenCode" },
  { id: "A Kilo free model", from: "Kilo, through token-proxy" },
  { id: "An NVIDIA free model", from: "NVIDIA, through token-proxy" },
];
export const commands = ["/init", "/review", "/customize-opencode"];
