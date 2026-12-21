/* The opening's middle beat: Muse going shopping, as a small mock browser
   (stageshow kit). Built only from today's edition: the photos, prices,
   sizes and shop names are the real pieces Muse picked; every other tile is
   filler. Story, one beat per headline:
     Best deals.    the cursor lands on the biggest markdown, its old price is struck, it flies to the tray
     Best fits.     a piece in Sai's size gets his size ticked, flies to the tray
     Best drops.    the newest piece gets a NEW stamp, flies to the tray
     Made for you.  the tray holds all three, stamped "for Sai"
   About 8 s, then the opening moves on. Reduced motion shows the last frame. */
import { useMemo, useRef, useState } from "react";
import { Stage } from "./kit/stage";
import type { Act } from "./kit/act";
import { Window } from "./kit/window";
import { Fly } from "./kit/motion/Fly";
import { Swap } from "./kit/motion/Swap";
import type { Rect } from "./kit/measure";
import { host, type Look, type Piece } from "./model";
import { W } from "./zine";
import "./shop.css";

type Pick = { piece: Piece; tag: "deal" | "fit" | "drop" };
type S = { beat: number; on: number; fly: number; landed: number };
const START: S = { beat: 0, on: -1, fly: -1, landed: 0 };
const END: S = { beat: 4, on: -1, fly: -1, landed: 3 };
export const HEADLINES = ["Muse is shopping.", "Best deals.", "Best fits.", "Best drops.", "Made for you."];

/* the three picks, from the day's own looks: the deepest markdown, a piece in his size, the newest drop */
export function picksOf(looks: Look[]): Pick[] {
  const all = looks.flatMap((l) => l.pieces.map((p) => ({ p, slot: l.slot })));
  const off = (p: Piece) => (p.was && p.was > p.price ? 1 - p.price / p.was : 0);
  const deal = [...all].sort((a, b) => off(b.p) - off(a.p))[0]?.p;
  const drop = all.find((x) => x.slot === "drops" && x.p !== deal)?.p ?? all.find((x) => x.p !== deal)?.p;
  const fit = all.find((x) => x.slot === "gaps" && x.p !== deal && x.p !== drop)?.p ?? all.find((x) => x.p !== deal && x.p !== drop)?.p;
  return ([[deal, "deal"], [fit, "fit"], [drop, "drop"]] as const).filter((x): x is [Piece, Pick["tag"]] => !!x[0]).map(([piece, tag]) => ({ piece, tag }));
}

/* where the picks sit in the grid (compact is 3 across, wide 5 across) */
const AT = { compact: [1, 3, 5], wide: [1, 7, 3] };
const TILES = { compact: 12, wide: 15 };

export function Shop({ looks, currency, onDone }: { looks: Look[]; currency: string; onDone: () => void }) {
  const picks = useMemo(() => picksOf(looks), [looks]);
  const done = useRef(onDone);
  done.current = onDone;
  /* the headline lives on the page, outside the scaled stage; the script moves it on */
  const [beat, setBeat] = useState(0);
  const others = looks.flatMap((l) => l.pieces).filter((p) => !picks.some((k) => k.piece === p));

  /* one script for the scene's life: a new function would restart the stage on every headline */
  const script = useMemo(() => async (a: Act<S>) => {
    await a.wait(500);
    for (let k = 0; k < picks.length; k++) {
      a.put({ beat: k + 1 });
      setBeat(k + 1);
      await a.move(`pick-${k}`);
      await a.set({ on: k });
      await a.wait(650);
      await a.click();
      await a.set({ fly: k });
      await a.wait(780);
      await a.set({ landed: k + 1 });
      await a.wait(200);
    }
    await a.set({ beat: 4, on: -1, fly: -1 });
    setBeat(4);
    await a.wait(1600);
    done.current();
  }, [picks.length]);

  return (
    <div className="shop">
      <W as="h2" boil className="shop-head"><Swap id={String(beat)}>{HEADLINES[beat]}</Swap></W>
      <Stage<S> width={760} height={520} compact={{ below: 600, width: 358, height: 520 }} initial={START} poster={END}
        play="once" script={script} cursor={{ at: { x: 300, y: 40 }, style: "arrow", ripple: true }} className="shop-stage">
        {(s, rect, layout) => {
          const lay = layout === "compact" ? "compact" : "wide";
          const slots = AT[lay];
          let filler = 0;
          return (
            <>
              <Window title="Muse" className="shop-window">
                <div className="shop-grid">
                  {Array.from({ length: TILES[lay] }, (_, i) => {
                    const k = slots.indexOf(i);
                    if (k >= 0 && picks[k]) {
                      const { piece, tag } = picks[k];
                      const lit = s.on === k || (s.landed > k && s.beat === 4);
                      return (
                        <div key={i} className="shop-tile" data-lit={lit || undefined} data-gone={s.landed > k || s.fly === k || undefined}>
                          <span className="shop-thumb" data-target={`pick-${k}`} data-cursor="pointer"><img src={piece.img} alt="" draggable={false} /></span>
                          <span className="shop-host">{host(piece.url) || piece.brand}</span>
                          <span className="shop-tag" data-in={s.on === k || s.landed > k || undefined}>
                            {tag === "deal" && piece.was ? <><s>{piece.was}</s> <b>{currency} {piece.price}</b></> : tag === "fit" ? <b>{piece.size} ✓</b> : <b>NEW</b>}
                          </span>
                        </div>
                      );
                    }
                    const p = others[filler++ % Math.max(1, others.length)];
                    return (
                      <div key={i} className="shop-tile">
                        <span className="shop-thumb">{p && filler <= others.length ? <img src={p.img} alt="" draggable={false} /> : null}</span>
                        <span className="shop-bar" style={{ width: [54, 40, 62, 46][i % 4] }} />
                      </div>
                    );
                  })}
                </div>
              </Window>
              <div className="shop-tray" data-in={s.beat >= 1 || undefined}>
                <W className="shop-tray-label">For Sai</W>
                <div className="shop-slots">
                  {picks.map((k, j) => (
                    <span key={j} className="shop-slot" data-target={`slot-${j}`}>
                      {s.landed > j && <img src={k.piece.img} alt="" draggable={false} />}
                    </span>
                  ))}
                </div>
              </div>
              {picks.map((k, j) => (
                <Fly key={j} go={s.fly === j} from={rect(`pick-${j}`) as Rect} to={rect(`slot-${j}`) as Rect} duration={760} className="shop-fly">
                  <span className="shop-flyer" style={{ width: rect(`pick-${j}`).width, height: rect(`pick-${j}`).height }}>
                    <img src={k.piece.img} alt="" draggable={false} />
                  </span>
                </Fly>
              ))}
            </>
          );
        }}
      </Stage>
    </div>
  );
}
