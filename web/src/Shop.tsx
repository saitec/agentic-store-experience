/* The opening's middle beat: Muse shopping, on sky paper. Built only from today's edition:
   the shops counted, the three picks and their prices are the real pieces.
     Muse is shopping.  a slip says how many shops Muse looked at
     Best deals.        the deepest markdown lands, printed on paper, "32% off" on its slip
     Best fits.         a piece in his size lands, "Your M"
     Best drops.        the newest piece lands, "New"
     Made for you.      all three are down
   About 6 s, then the opening moves on. Reduced motion shows the last frame. */
import { useEffect, useMemo, useState } from "react";
import { host, type Look, type Piece } from "./model";
import { Print } from "./ui";

type Pick = { piece: Piece; tag: "deal" | "fit" | "drop" };
export const HEADLINES = ["Muse is shopping.", "Best deals.", "Best fits.", "Best drops.", "Made for you."];

/* the three picks, from the day's own looks: the deepest markdown, a piece in his size, the newest drop */
export function picksOf(looks: Look[]): Pick[] {
  const all = looks.flatMap((l) => l.pieces.map((p) => ({ p, slot: l.slot })));
  const off = (p: Piece) => (p.was && p.was > p.price ? 1 - p.price / p.was : 0);
  const deal = [...all].sort((a, b) => off(b.p) - off(a.p))[0]?.p;
  const drop = all.find((x) => x.slot === "drops" && x.p !== deal)?.p ?? all.find((x) => x.p !== deal)?.p;
  const fit = all.find((x) => x.slot !== "drops" && x.slot !== "discounts" && x.p !== deal && x.p !== drop)?.p ?? all.find((x) => x.p !== deal && x.p !== drop)?.p;
  return ([[deal, "deal"], [fit, "fit"], [drop, "drop"]] as const).filter((x): x is [Piece, Pick["tag"]] => !!x[0]).map(([piece, tag]) => ({ piece, tag }));
}

const say = ({ piece, tag }: Pick) =>
  tag === "deal" ? (piece.was && piece.was > piece.price ? `${Math.round((1 - piece.price / piece.was) * 100)}% off` : "A deal") : tag === "fit" ? `Your ${piece.size || "size"}` : "New";
const TILT = [-3, 2, -1.5];

export function Shop({ looks, still, onBeat, onDone }: { looks: Look[]; still: boolean; onBeat: (b: number) => void; onDone: () => void }) {
  const picks = useMemo(() => picksOf(looks), [looks]);
  const shops = useMemo(() => new Set(looks.flatMap((l) => l.pieces.map((p) => host(p.url) || p.brand))).size, [looks]);
  /* landed: how many picks are down. One timer per step, so a re-render never restarts it. */
  const [landed, setLanded] = useState(still ? picks.length : 0);
  const done = landed >= picks.length;
  useEffect(() => {
    onBeat(done ? 4 : landed + 1);
    if (done) { const t = setTimeout(onDone, still ? 2400 : 1600); return () => clearTimeout(t); }
    const t = setTimeout(() => setLanded(landed + 1), landed === 0 ? 1500 : 1300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [landed]);

  return (
    <section className="shop" aria-label="Muse shopping">
      <p className="slip shop__count">Looked at {shops} shop{shops === 1 ? "" : "s"}{done ? ". Kept three." : "."}</p>
      <div className="shop__picks">
        {picks.map((k, j) => (
          <span key={j} className={`shop__pick${landed > j ? " is-in" : ""}`}>
            {landed > j && (
              <Print src={k.piece.img} alt={`${k.piece.brand} ${k.piece.name}`} tilt={TILT[j]}>
                <span className="tag">{say(k)}<small>{k.piece.brand}</small></span>
              </Print>
            )}
          </span>
        ))}
      </div>
    </section>
  );
}
