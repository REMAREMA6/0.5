/** Plain words for the names the servers use. */
const LABELS: Record<string, string> = {
  cmd: "Command", argv: "Command, one word per line", cwd: "Folder to run in", envs: "Environment variables", env: "Environment variables",
  secretEnvs: "Secrets to pass in", stdin: "Text to feed the command", historyCommand: "Name shown in history", noHistory: "Leave out of history",
  timeoutSeconds: "Give up after (seconds)", discardMemory: "Forget what is in memory", now: "Stop at once", leaseID: "Name of the keep-awake",
  ttlSeconds: "How long it lasts (seconds)", vcpus: "Processors", memMiB: "Memory (MB)", persistentDiskGiB: "Saved disk (GB)", rootDiskGiB: "System disk (GB)",
  autoSuspendAfterSeconds: "Pause when idle for (seconds)", maxRunMinutes: "Longest run (minutes)", deleteAfterSeconds: "Delete after (seconds)",
  archiveSeconds: "Archive after (seconds)", expiresInDays: "Expires in (days)", expiresInSeconds: "Expires in (seconds)",
  snapshotId: "Snapshot", templateId: "Template", templateVersion: "Template version", imageId: "Image", orgId: "Organisation", org: "Organisation",
  sessionID: "Chat", projectID: "Project", providerID: "Provider", integrationID: "Service", methodID: "Sign-in method", modelID: "Model", messageID: "Message",
  id: "Which one", port: "Port number", path: "File or folder", pattern: "Text to look for", query: "Name to look for", dirs: "Include folders",
  publicKey: "Your SSH public key", desiredState: "Wanted state", spec: "Size", forFork: "For making a copy", rootOnly: "System disk only",
  small_model: "Small model (quick jobs)", model: "Main model", default_agent: "Default agent", mcp: "MCP servers", lsp: "Code intelligence (LSP)",
  noExpiry: "Never expires", gpu: "Graphics card (GPU)", webUrl: "Web address", requireTicket: "Ask for a ticket", viewOnly: "Look only",
  doc_ref: "Page it is about", client_version: "App version", os: "Operating system",
  "$schema": "Settings file format",
  userId: "User ID", avatarUrl: "Picture address", oauthPublishing: "OAuth publishing", monthlyFeeUSD: "Monthly fee (USD)",
  maxVCPUs: "Most processors", maxDiskGiB: "Most disk (GB)", idleChoicesSeconds: "Pause-when-idle choices (seconds)",
};
export function label(name: string) {
  if (LABELS[name]) return LABELS[name];
  // Only the servers' own field names are reworded; a person's own names stay as they typed them.
  if (!/^[A-Za-z_]+$/.test(name)) return name;
  const words = name.replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\bId\b/g, "ID").toLowerCase().replace(/\bid\b/g, "ID");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The server's refusals, in words that say what to do. */
export function plainly(message: string) {
  if (message.includes("use a sign-in session")) return "InstaBox only allows this when you are signed in on its own site.";
  const missing = message.match(/Missing key[^\[]*\[\\?"(\w+)/) ?? message.match(/^Fill in (\w+)$/);
  if (missing) return `Fill in "${label(missing[1])}".`;
  const code = /^(\d{3}) /.exec(message)?.[1];
  const said = /"(?:message|error)":\s*"((?:[^"\\]|\\.)*)"/.exec(message)?.[1];
  if (said) return `${said.replace(/\\"/g, '"')}${code ? ` (error ${code})` : ""}`;
  return message;
}

/** In an answer, "id" is the thing's ID, not a question about which one. */
const shown = (key: string) => (key === "id" ? "ID" : label(key));

function Value({ value, depth }: { value: unknown; depth: number }) {
  if (value === null || value === undefined || value === "") return <span className="text-dim">none</span>;
  if (typeof value === "boolean") return <>{value ? "Yes" : "No"}</>;
  if (typeof value !== "object") return <span className="whitespace-pre-wrap break-words">{String(value)}</span>;
  const list = Array.isArray(value);
  const entries = Object.entries(value as object);
  if (!entries.length) return <span className="text-dim">none</span>;
  if (depth > 3) return <span className="break-all">{JSON.stringify(value)}</span>;
  return (
    <div className="grid gap-1">
      {entries.slice(0, 50).map(([k, v]) => {
        const nested = !!v && typeof v === "object";
        return (
          <div key={k} className={list ? "border-b border-line pb-2" : nested ? "" : "flex flex-wrap gap-x-2"}>
            {!list && <span className="text-dim">{shown(k)}:</span>}
            <div className={`min-w-0 ${nested && !list ? "pl-3" : ""}`}><Value value={v} depth={depth + 1} /></div>
          </div>
        );
      })}
      {entries.length > 50 && <p className="text-dim">and {entries.length - 50} more (see Raw answer)</p>}
    </div>
  );
}

/** A server's answer, readable first, exactly as sent underneath. */
export function Answer({ text }: { text: string }) {
  let value: unknown;
  try { value = JSON.parse(text); } catch { value = undefined; }
  const box = "mt-3 max-h-72 overflow-auto rounded-lg bg-bg p-3 text-sm";
  if (value === null || typeof value !== "object") return <pre role="status" className={box + " whitespace-pre-wrap break-words text-xs"}>{text}</pre>;
  return (
    <>
      <div role="status" className={box}><Value value={value} depth={0} /></div>
      <details className="mt-1 text-xs text-dim"><summary className="min-h-11 cursor-pointer py-3">Raw answer</summary><pre className="max-h-64 overflow-auto rounded-lg bg-bg p-3">{text}</pre></details>
    </>
  );
}
