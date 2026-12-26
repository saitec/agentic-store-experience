/* The day opens here: ten seconds of you, with music made for the morning.
   Browsers start video silent, so the sound button is big and in the way. */
import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import type { Film } from "../model";
import type { Go } from "../App";
import { SoundOff, SoundOn } from "../parts/icons";

const hello = () => { const h = new Date().getHours(); return h < 5 ? "Still up" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; };
const WORDS = ["", "one box", "two boxes", "three boxes"];

export function FilmScreen({ film, name, count, go }: { film: Film; name: string; count: number; go: Go }) {
  const v = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    /* sound is allowed once they have tapped anything: after onboarding, or a replay */
    el.muted = false;
    el.play().then(() => setMuted(false)).catch(() => { el.muted = true; setMuted(true); el.play().catch(() => { /* the poster stays */ }); });
    const hide = () => { if (document.hidden) el.pause(); else el.play().catch(() => {}); };
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  const flip = () => {
    const el = v.current; if (!el) return;
    if (el.muted) el.currentTime = 0;
    el.muted = !el.muted; setMuted(el.muted); el.play().catch(() => {});
  };
  return (
    <main className="film">
      <h1 className="h0">{hello()}{name && `, ${name}`}.</h1>
      <div className="film__card">
        <video ref={v} src={film.src} poster={film.poster || undefined} playsInline loop muted preload="auto" aria-label="Today's film: you find three boxes at the door" />
        <button type="button" className="film__sound" aria-pressed={!muted} data-sound="none" onClick={flip}>{muted ? <SoundOff /> : <SoundOn />}{muted ? "Play the music" : "Sound on"}</button>
      </div>
      <div className="foot"><Button label={`See my ${WORDS[count] || "boxes"}`} size="lg" variant="secondary" width="100%" className="film__go" data-sound="receive" onClick={() => go("boxes")} /></div>
    </main>
  );
}
