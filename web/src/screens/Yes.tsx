/* The receipt. The only button in the store that spends money is on this screen. */
import { Button } from "@astryxdesign/core/Button";
import { host, money, type Box, type Edition, type Place } from "../model";
import type { Go } from "../App";
import { day } from "../store";
import { Jolly } from "../parts/Jolly";
import { Bar } from "../parts/Bar";
import { kept } from "./Box";

export function Yes({ box, edition, place, go }: { box: Box; edition: Edition; place: Place; go: Go }) {
  const { skipped } = day.use();
  const pieces = kept(box, skipped), total = pieces.reduce((a, p) => a + p.price, 0), cur = edition.currency;
  const shops = new Set(pieces.map((p) => host(p.url)).filter(Boolean)).size;
  const buy = () => {
    day.set({ muse: null, order: { box: box.id, city: place.city, currency: cur, total, pieces: pieces.map(({ brand, name, size, price, url }) => ({ brand, name, size, price, url })), approvedAt: new Date().toISOString(), status: "sent" } });
    go("done");
  };
  return (
    <main className="yes">
      <Bar back={() => go("box")} />
      <div className="yes__top"><h1 className="h0">Shall I buy it?</h1><Jolly pose="pay" /></div>
      <div className="receipt">
        <ul>{pieces.map((p) => <li key={p.id}><img src={p.img} alt="" /><span><b>{p.name}</b><small>{p.size}</small></span><b>{money(cur, p.price)}</b></li>)}</ul>
        <p className="receipt__total"><span>Total</span><strong>{money(cur, total)}</strong></p>
      </div>
      <p className="lead">I check out at {shops > 1 ? `${shops} shops` : "the shop"} for you. If a price goes up, {pieces.some((p) => p.resized) ? "your size isn't there" : "a size is gone"} or delivery costs extra, I stop and ask.</p>
      <div className="foot foot--bar"><Button label={`Yes, buy it · ${money(cur, total)}`} size="lg" variant="primary" width="100%" data-sound="send" isDisabled={!pieces.length} onClick={buy} /></div>
    </main>
  );
}
