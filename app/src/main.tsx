import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import App from "./App";
import { server } from "./engine";
import Live from "./Live";
import "./index.css";

// A gateway answers /api/me with 200 (signed in) or 401 (locked). Anything else means preview.
async function start() {
  const status = location.protocol.startsWith("http") ? await fetch("/api/me").then(async (r) => { await r.text(); return r.headers.get("content-type")?.includes("json") ? r.status : 0; }).catch(() => 0) : 0;
  server.live = status === 200 || status === 401 || status === 503;
  createRoot(document.getElementById("root")!).render(<>{server.live ? <Live /> : <App />}<Toaster theme="dark" position="top-center" offset={{ top: 72 }} mobileOffset={{ top: 72 }} toastOptions={{ style: { background: "var(--color-card)", borderColor: "var(--color-line)", color: "var(--color-ink)" } }} /></>);
}
start();
