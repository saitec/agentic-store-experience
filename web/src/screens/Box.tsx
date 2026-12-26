/* One box, opened. You in the clothes, why Muse picked them, what is inside. */
import { Button } from "@astryxdesign/core/Button";
import { Switch } from "@astryxdesign/core/Switch";
import { https, host, money, type Box } from "../model";
import type { Go } from "../App";
import { day, type Order } from "../store";
import { Jolly } from "../parts/Jolly";
import { Bar } from "../parts/Bar";
import { Out, Why } from "../parts/icons";

export const kept = (b: Box, skipped: string[]) => b.pieces.filter((p) => !skipped.includes(p.id));

export function BoxScreen({ box, currency, order, go, tell }: { box: Box; currency: string; order: Order | null; go: Go; tell: () => void }) {
  const { skipped } = day.use();
  const pieces = kept(box, skipped), total = pieces.reduce((a, p) => a + p.price, 0);
  const flip = (id: string, on: boolean) => day.set({ skipped: on ? skipped.filter((x) => x !== id) : [...skipped, id] });
  const busy = order?.status === "sent";
  return (
    <main className="box">
      <Bar back={() => go("boxes")} tell={tell} />
      <div className="box__head"><h1 className="h0">{box.title}</h1><p className="lead">{box.why}</p></div>
      {box.photos.length > 0 && (
        <div className="shots" tabIndex={box.photos.length > 1 ? 0 : undefined}>
          {box.photos.map((p, i) => <img key={p} src={p} alt={`You wearing the ${box.title.toLowerCase()} box${box.photos.length > 1 ? `, photo ${i + 1}` : ""}`} width={1080} height={1920} />)}
        </div>
      )}
      <div className="box__side">
        {box.reasons.length > 0 && (
          <section className={`why why--${box.colour}`}>
            <h2 className="h2">Why I picked it</h2>
            <ul>{box.reasons.map((r) => <li key={r.text}><Why from={r.from} />{r.text}</li>)}</ul>
            <Jolly pose="hi" />
          </section>
        )}
        <section>
          <h2 className="h2">Inside</h2>
          <ul className="pieces">
            {box.pieces.map((p) => {
              const on = !skipped.includes(p.id);
              return (
                <li key={p.id} className={on ? "piece" : "piece is-out"}>
                  <img src={p.img} alt="" />
                  <div className="piece__text">
                    <h3>{p.name}</h3>
                    <p>{[p.brand, p.size].filter(Boolean).join(", ")}</p>
                    <p className="piece__price"><b>{money(currency, p.price)}</b>{p.was && p.was > p.price && <s>{money(currency, p.was)}</s>}</p>
                    {https(p.url) && <a href={https(p.url)} target="_blank" rel="noreferrer">{host(p.url)}<Out /></a>}
                  </div>
                  <Switch label={`Keep ${p.name}`} isLabelHidden value={on} onChange={(v) => flip(p.id, v)} />
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <div className="foot foot--bar">
        {busy ? <Button label="See your order" size="lg" variant="primary" width="100%" onClick={() => go("done")} />
          : <Button label={pieces.length ? `I want this · ${money(currency, total)}` : "Keep at least one piece"} size="lg" variant="primary" width="100%" isDisabled={!pieces.length} data-sound="add" onClick={() => go("yes", box)} />}
      </div>
    </main>
  );
}
