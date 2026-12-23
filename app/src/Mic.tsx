import { Loader2, Mic as MicIcon, Square } from "lucide-react";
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
