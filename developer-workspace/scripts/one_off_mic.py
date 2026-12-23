import pathlib
def edit(path, old, new):
    p = pathlib.Path(path); s = p.read_text()
    assert s.count(old) == 1, (path, old[:60], s.count(old))
    p.write_text(s.replace(old, new))

W = "gateway/worker.js"
edit(W, '''async function forward(request, url, headers) {''', '''/** Turns a voice note into words with Whisper, on the owner's own Cloudflare account. */
async function transcribe(request, env) {
  if (!env.AI) return json({ error: "Voice typing is not set up" }, 503);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (!bytes.length) return json({ error: "Nothing was recorded" }, 400);
  if (bytes.length > 10e6) return json({ error: "That recording is too long" }, 413);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  try {
    const out = await env.AI.run("@cf/openai/whisper-large-v3-turbo", { audio: btoa(binary), language: "en", vad_filter: true });
    return json({ text: (out.text ?? "").trim() });
  } catch (e) {
    return json({ error: "Could not write that down: " + String(e.message).slice(0, 150) }, 502);
  }
}

async function forward(request, url, headers) {''')
edit(W, '''    if (path === "/api/me") return''', '''    if (path === "/api/transcribe" && request.method === "POST") return transcribe(request, env);
    if (path === "/api/me") return''')

edit("gateway/wrangler.toml", '''[[durable_objects.bindings]]''', '''[ai]
binding = "AI"

[[durable_objects.bindings]]''')

pathlib.Path("app/src/Mic.tsx").write_text('''import { Loader2, Mic as MicIcon, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Five minutes is the longest one voice note; it then stops by itself. */
const LONGEST = 5 * 60000;

/** Tap to talk, tap again to stop. The words are handed back to be read before sending. */
export function Mic({ onText, onError }: { onText: (text: string) => void; onError: (why: string) => void }) {
  const [state, setState] = useState<"idle" | "starting" | "listening" | "writing">("idle");
  const recorder = useRef<MediaRecorder | null>(null);
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; if (recorder.current?.state === "recording") recorder.current.stop(); };
  }, []);

  async function write(audio: Blob) {
    setState("writing");
    try {
      const r = await fetch("/api/transcribe", { method: "POST", body: audio, credentials: "same-origin" });
      const out = await r.json().catch(() => ({})) as { text?: string; error?: string };
      if (!r.ok) throw new Error(out.error || "Could not write that down. Try again.");
      if (out.text) onText(out.text); else onError("I did not hear any words.");
    } catch (e) { onError((e as Error).message); }
    setState("idle");
  }

  async function start() {
    onError("");
    setState("starting");
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setState("idle"); return onError("Allow the microphone for 0.5, then tap the mic again."); }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (gone.current) return release();
    const parts: Blob[] = [];
    const rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
    const limit = window.setTimeout(() => rec.state === "recording" && rec.stop(), LONGEST);
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => { clearTimeout(limit); release(); if (!gone.current) write(new Blob(parts, { type: rec.mimeType })); };
    rec.start();
    recorder.current = rec;
    setState("listening");
  }

  const listening = state === "listening";
  return (
    <>
      {state !== "idle" && state !== "starting" && <p role="status" className="sr-only">{listening ? "Listening" : "Writing your words"}</p>}
      <button type="button" aria-label={listening ? "Stop recording" : "Speak"} disabled={state === "starting" || state === "writing"} onClick={() => (listening ? recorder.current?.stop() : start())} className={`grid size-11 shrink-0 place-items-center rounded-lg disabled:opacity-60 ${listening ? "animate-pulse bg-bad text-bg" : "bg-side"}`}>
        {state === "writing" ? <Loader2 size={18} className="animate-spin" /> : listening ? <Square size={16} fill="currentColor" /> : <MicIcon size={18} />}
      </button>
    </>
  );
}
''')

L = "app/src/Live.tsx"
edit(L, '''import { partsFor } from "./attach";''', '''import { partsFor } from "./attach";
import { Mic } from "./Mic";''')
edit(L, '''            {busy
              ? <button aria-label="Stop"''', '''            <Mic onText={(words) => setText((now) => (now.trim() ? now.trimEnd() + " " : "") + words)} onError={setError} />
            {busy
              ? <button aria-label="Stop"''')

T = "developer-workspace/scripts/live/test.py"
edit(T, '''    b = p.chromium.launch()''', '''    b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])''')
edit(T, '''    new_chat(); send("format it")''', '''    new_chat(); pg.get_by_label("Speak").click(); pg.wait_for_timeout(1500); pg.get_by_label("Stop recording").click(); expect(pg.get_by_label("Message")).to_have_value("words from the test voice", timeout=30000); ok("voice-note-written"); pg.get_by_label("Message").fill("")
    new_chat(); send("format it")''')

G = "gateway/test.mjs"
p = pathlib.Path(G); p.write_text(p.read_text() + '''test("a voice note comes back as words, and only for the owner", async () => {
  let asked;
  const e = { ...env, AUTH: memoryAuth(), AI: { run: async (model, input) => { asked = { model, input }; return { text: " hello there " }; } } };
  const c = cookieOf(await post("/api/setup", { password: first }, "", e));
  const audio = new Uint8Array(100000).fill(7);
  assert.equal((await call("/api/transcribe", { method: "POST", body: audio }, e)).status, 401);
  assert.equal(asked, undefined);
  const r = await call("/api/transcribe", { method: "POST", headers: { cookie: c }, body: audio }, e);
  assert.deepEqual(await r.json(), { text: "hello there" });
  assert.equal(Buffer.from(asked.input.audio, "base64").length, 100000);
  assert.equal((await call("/api/transcribe", { method: "POST", headers: { cookie: c }, body: new Uint8Array(0) }, e)).status, 400);
});
''')
