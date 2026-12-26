import { Loader2, Mic as MicIcon, Square, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/** Five minutes is the longest one voice note; it then stops by itself. */
const LONGEST = 5 * 60000;
/** A pause this long ends a phrase, and its words are written while you go on talking. */
const PAUSE = 700;
/** Without any pause, the words are still written this often. */
const PHRASE = 15000;

/** Adds a phrase to what is already in the box, and takes the last one back. */
const add = (words: string) => (now: string) => (now.trim() ? now.trimEnd() + " " : "") + words;
const remove = (words: string) => (now: string) => (now.trimEnd().endsWith(words) ? now.trimEnd().slice(0, -words.length).trimEnd() : now);

/** Tap to talk, tap again to stop. Words appear phrase by phrase, so a wrong one can be said again at once. */
export function Mic({ setText, onBusy, onError }: { setText: (change: (now: string) => string) => void; onBusy: (busy: boolean) => void; onError: (why: string) => void }) {
  const [state, setState] = useState<"idle" | "starting" | "listening" | "writing">("idle");
  const [phrases, setPhrases] = useState<string[]>([]);
  const stopNow = useRef<() => void>(() => {});
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => { gone.current = true; stopNow.current(); };
  }, []);
  useEffect(() => { onBusy(state !== "idle"); }, [state, onBusy]);

  async function write(audio: Blob) {
    const r = await fetch("/api/transcribe", { method: "POST", body: audio, credentials: "same-origin" });
    const out = await r.json().catch(() => ({})) as { text?: string; error?: string; note?: string };
    if (!r.ok) throw new Error(out.error || "Could not write that down. Say it again.");
    // Words still arrive when Groq fails, but say so.
    if (out.note && !gone.current) onError(`${out.note}. Cloudflare wrote this instead.`);
    return out.text ?? "";
  }

  async function start() {
    onError("");
    setPhrases([]);
    setState("starting");
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { setState("idle"); return onError("Allow the microphone for 0.5, then tap the mic again."); }
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (gone.current) return release();

    const sound = new AudioContext();
    const ear = sound.createAnalyser();
    ear.fftSize = 2048;
    sound.createMediaStreamSource(stream).connect(ear);
    void sound.resume();
    const wave = new Float32Array(ear.fftSize);

    // Phrases are sent as soon as they end, but always added in the order they were said.
    let order = Promise.resolve();
    let written = 0, failed = false;
    const send = (audio: Blob) => {
      const words = write(audio);
      words.catch(() => {});
      order = order.then(() => words).then((said) => {
        if (!said || gone.current) return;
        written++;
        setText(add(said));
        setPhrases((all) => [...all, said]);
      }).catch((e) => { failed = true; if (!gone.current) onError((e as Error).message); });
    };
    const record = () => {
      const parts: Blob[] = [];
      const rec = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      rec.ondataavailable = (e) => parts.push(e.data);
      rec.onstop = () => { if (!gone.current) send(new Blob(parts, { type: rec.mimeType })); };
      rec.start();
      return rec;
    };

    let rec = record();
    let began = Date.now(), spoke = 0, quiet = Date.now(), floor = 1;
    const listen = window.setInterval(() => {
      ear.getFloatTimeDomainData(wave);
      const loud = Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length);
      // The room's own noise is the quietest level heard; speech stands well above it.
      floor = Math.min(floor * 1.02 + 0.0001, loud);
      const now = Date.now();
      if (loud > Math.max(0.012, floor * 3)) { spoke++; quiet = now; }
      if ((spoke >= 3 && now - quiet >= PAUSE) || now - began >= PHRASE) {
        const old = rec;
        rec = record();
        old.stop();
        began = quiet = now;
        spoke = 0;
      }
    }, 100);
    const limit = window.setTimeout(() => stopNow.current(), LONGEST);

    stopNow.current = () => {
      stopNow.current = () => {};
      clearInterval(listen);
      clearTimeout(limit);
      rec.addEventListener("stop", () => {
        release();
        void sound.close();
        if (gone.current) return;
        order.then(() => {
          if (gone.current) return;
          if (!written && !failed) onError("I did not hear any words.");
          setState("idle");
        });
      });
      if (!gone.current) setState("writing");
      rec.stop();
    };
    setState("listening");
  }

  const listening = state === "listening";
  const undo = () => { setText(remove(phrases[phrases.length - 1])); setPhrases(phrases.slice(0, -1)); };
  return (
    <>
      {(listening || state === "writing") && (
        <div className="order-first flex min-h-11 basis-full items-center justify-between gap-2 px-2 text-sm text-dim">
          <p role="status">{listening ? "Listening. Pause to see your words." : "Writing your words…"}</p>
          <button type="button" onClick={undo} disabled={!phrases.length} className="flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-side px-3 disabled:opacity-40"><Undo2 size={16} />Remove last</button>
        </div>
      )}
      <button type="button" aria-label={listening ? "Stop recording" : "Speak"} disabled={state === "starting" || state === "writing"} onClick={() => (listening ? stopNow.current() : start())} className={`grid size-11 shrink-0 place-items-center rounded-lg disabled:opacity-60 ${listening ? "animate-pulse bg-bad text-bg" : "bg-side"}`}>
        {state === "writing" ? <Loader2 size={18} className="animate-spin" /> : listening ? <Square size={16} fill="currentColor" /> : <MicIcon size={18} />}
      </button>
    </>
  );
}
