/* Three boxes. Say how today feels and the right one moves to the top. */
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { money, shortDate, today, type Box, type Edition, type Mood, type Place } from "../model";
import type { Go } from "../App";
import { countryOfCurrency, COUNTRIES } from "../places.js";
import { day } from "../store";
import { MOODS } from "../themes.js";
import { Jolly } from "../parts/Jolly";
import { Bar } from "../parts/Bar";
import { Parcel } from "../parts/Parcel";

const N = ["", "One box", "Two boxes", "Three boxes"];
export function Boxes({ edition, name, place, open, go, tell }: { edition: Edition; name: string; place: Place; open: (b: Box) => void; go: Go; tell: () => void }) {
  const d = day.use();
  const fits = (b: Box) => (d.mood && b.moods.includes(d.mood) ? 0 : 1);
  const boxes = [...edition.boxes].sort((a, b) => fits(a) - fits(b) || a.n - b.n);
  const top = d.mood && fits(boxes[0]) === 0 ? boxes[0].id : "";
  const shop = edition.country || countryOfCurrency(edition.currency);
  const countries = COUNTRIES as Record<string, { name: string }>;
  const away = !!place.country && shop in countries && place.country !== shop && place.country in countries;
  const old = edition.date !== today();

  return (
    <main className="boxes">
      <Bar tell={tell} go={go} />
      <div className="yes__top"><h1 className="h0">{N[edition.boxes.length]} for {name || "you"}.</h1><Jolly pose="carry" /></div>
      <div className="moods" role="radiogroup" aria-label="How does today feel?">
        {(Object.keys(MOODS) as Mood[]).map((m) => <button key={m} type="button" role="radio" aria-checked={d.mood === m} className="mood" onClick={() => day.set({ mood: d.mood === m ? null : m })}>{MOODS[m].label}</button>)}
      </div>
      {d.order?.status === "sent" && <Button label="I'm buying your box. See how it's going" size="md" variant="primary" width="100%" onClick={() => go("done")} />}
      <ul className="boxes__list">
        {boxes.map((b) => (
          <li key={b.id} style={{ viewTransitionName: `box-${b.n}` }}>
            <button type="button" className={`crate crate--${b.colour}`} data-sound="lift" onClick={() => open(b)}>
              <span className="crate__text">
                {b.id === top && d.mood && <span className="crate__pick">{MOODS[d.mood].line}</span>}
                <span className="crate__title">{b.title}</span>
                <span className="crate__price"><b>{money(edition.currency, b.total)}</b>{b.off > 0 && <s>{money(edition.currency, b.was)}</s>}</span>
              </span>
              <Parcel colour={b.colour} open={d.opened.includes(b.id)} />
            </button>
          </li>
        ))}
      </ul>
      {away && <Banner status="info" title={`You're in ${place.city}. These come from shops in ${countries[shop].name}.`}
        endContent={d.reshop === place.country ? undefined : <Button label="Shop here next" size="sm" variant="secondary" data-sound="accept" onClick={() => day.set({ reshop: place.country })} />}
        description={d.reshop === place.country ? `Next boxes come from ${countries[place.country].name}.` : undefined} />}
      {old && <p className="note">Packed on {shortDate(edition.date)}. I check every price again before I pay.</p>}
    </main>
  );
}
