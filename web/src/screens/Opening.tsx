/* The one bit of theatre: the box shakes, opens, and your clothes come out.
   1.4 seconds, once per box. A tap skips it, and reduced motion never sees it. */
import { useEffect, useRef } from "react";
import { play } from "tonette";
import type { Box } from "../model";
import { Parcel } from "../parts/Parcel";

export function Opening({ box, onDone }: { box: Box; onDone: () => void }) {
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { done.current(); return; }
    const a = setTimeout(() => play("unlock"), 520), b = setTimeout(() => done.current(), 1500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  return (
    <button type="button" className={`opening opening--${box.colour}`} aria-label={`Opening ${box.title}`} data-sound="none" data-plays="unlock" onClick={onDone}>
      <span className="opening__stage">
        {box.pieces.slice(0, 3).map((p, i) => <img key={p.id} className={`opening__piece opening__piece--${i}`} src={p.img} alt="" />)}
        <Parcel colour={box.colour} className="opening__box" />
      </span>
    </button>
  );
}
