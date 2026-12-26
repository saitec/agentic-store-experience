/* Hold the button and talk. Let go and it is done. A quick tap also works: it listens
   until the next tap, for anyone who cannot hold.
   The phone writes the words down when it can. When it cannot (some in-app browsers),
   the sound itself is saved for Muse to listen to, up to 20 seconds. */
import { useEffect, useRef, useState } from "react";
import { play } from "tonette";
import { voice } from "../store";
import { Mic } from "./icons";

type Rec = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; abort: () => void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const Speech = () => { const w = window as unknown as Record<string, (new () => Rec) | undefined>; return w.SpeechRecognition ?? w.webkitSpeechRecognition; };
/* one saved document holds 60,000 characters */
const ROOM = 58_000, LONGEST = 20_000;

export function Hold({ onWords, onRecorded, label = "Hold to talk", size = "big" }: { onWords: (t: string) => void; onRecorded: () => void; label?: string; size?: "big" | "small" }) {
  const [live, setLive] = useState(false);
  const [heard, setHeard] = useState("");
  const [problem, setProblem] = useState("");
  const stop = useRef<(() => void) | null>(null);
  const down = useRef(0), latched = useRef(false), words = useRef(""), wantsStop = useRef(false);
  useEffect(() => () => stop.current?.(), []);

  const fail = (why: string) => { setLive(false); stop.current = null; setProblem(why); play("failure"); };
  const record = async () => {
    try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(mic, { audioBitsPerSecond: 12_000 }), bits: Blob[] = [];
      const timer = setTimeout(() => r.state === "recording" && r.stop(), LONGEST);
      r.ondataavailable = (e) => bits.push(e.data);
      r.onstop = async () => {
        clearTimeout(timer); mic.getTracks().forEach((t) => t.stop()); setLive(false); stop.current = null; latched.current = false;
        const blob = new Blob(bits, { type: r.mimeType });
        if (blob.size < 1500) return fail("I didn't catch that. Try again.");
        const audio = await new Promise<string>((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.readAsDataURL(blob); });
        if (audio.length > ROOM) return fail("That one is too long for here. Say it shorter, or send it on WhatsApp.");
        voice.set({ audio, type: r.mimeType, heard: false });
        play("stop"); onRecorded();
      };
      r.start(); setLive(true); play("record");
      stop.current = () => r.state === "recording" && r.stop();
      if (wantsStop.current) stop.current();
    } catch { fail("I can't hear you. Allow the microphone, or pick another way."); }
  };
  const begin = () => {
    setProblem(""); setHeard(""); words.current = ""; wantsStop.current = false;
    const S = Speech();
    if (!S) return void record();
    const r = new S();
    let blocked = false;
    r.lang = navigator.language || "en"; r.interimResults = true; r.continuous = true;
    r.onresult = (e) => { words.current = Array.from(e.results).map((x) => x[0].transcript).join(" ").replace(/\s+/g, " ").trim(); setHeard(words.current); };
    r.onerror = (e) => { if (e.error === "service-not-allowed" || e.error === "language-not-supported" || e.error === "network") { blocked = true; void record(); } else if (e.error === "not-allowed") { blocked = true; fail("I can't hear you. Allow the microphone, or pick another way."); } };
    r.onend = () => {
      if (blocked) return;
      setLive(false); stop.current = null; latched.current = false;
      if (words.current) { play("stop"); onWords(words.current); } else fail("I didn't catch that. Try again.");
    };
    try { r.start(); setLive(true); play("record"); stop.current = () => r.stop(); } catch { void record(); }
  };
  const press = () => { if (live) { latched.current = false; stop.current?.(); return; } down.current = Date.now(); begin(); };
  const release = () => {
    if (!down.current) return;
    const quick = Date.now() - down.current < 350; down.current = 0;
    if (quick) { latched.current = true; return; }
    wantsStop.current = true; stop.current?.();
  };
  return (
    <div className={`hold hold--${size} ${live ? "is-live" : ""}`}>
      <button type="button" className="hold__b" aria-pressed={live} aria-label={live ? "Listening. Press to stop" : label} data-sound="none" data-plays="record stop failure"
        onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); press(); }} onPointerUp={release} onPointerCancel={release} onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); } }} onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") release(); }}>
        <Mic />
      </button>
      <p className="hold__say" role="status">{live ? heard || "Listening…" : problem || label}</p>
    </div>
  );
}
