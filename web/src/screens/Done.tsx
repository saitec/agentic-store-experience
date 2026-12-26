/* After the yes. Three states, told as they are: sent, checking, bought.
   Muse writes `muse` on the day's document; this screen looks for it every 20 seconds. */
import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { play } from "tonette";
import { money, type Edition } from "../model";
import type { Go } from "../App";
import { day, type Muse, type Order } from "../store";
import { Bar } from "../parts/Bar";
import { Check } from "../parts/icons";
import { Jolly } from "../parts/Jolly";

const SAY = {
  sent: ["I'm on it.", "Your yes is saved. I pick it up the next time I run, and nothing is bought before I check the prices."],
  checking: ["Checking now.", "Looking at prices, sizes and delivery at each shop."],
  bought: ["It's yours.", "Ordered and paid."],
  stopped: ["I stopped.", "Nothing more was bought."],
  cancelled: ["Cancelled.", "Nothing was bought."],
} as const;

export function Done({ order, muse, edition, go, tell }: { order: Order; muse: Muse | null; edition: Edition; go: Go; tell: () => void }) {
  const at = order.status === "cancelled" ? "cancelled" : muse?.status ?? "sent";
  const [copied, setCopied] = useState(false);
  const was = useRef(at);
  useEffect(() => {
    if (was.current !== at) { if (at === "bought") play("success"); else if (at === "stopped") play("warning"); else if (at === "checking") play("progress"); }
    was.current = at;
  }, [at]);
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) void day.refresh(); }, 20_000); return () => clearInterval(t); }, []);

  const box = edition.boxes.find((b) => b.id === order.box);
  const step = at === "bought" ? 3 : at === "checking" ? 2 : 1;
  const [title, line] = SAY[at];
  const text = [`Muse, buy this order. I said yes at ${order.approvedAt}.`, ...order.pieces.map((p) => `- ${p.brand} ${p.name}, ${p.size}, ${order.currency} ${p.price}: ${p.url}`), `Total ${order.currency} ${order.total}. Stop and ask me if the price goes up, a size is gone or delivery costs extra.`].join("\n");
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); play("copy"); } catch { play("failure"); } };

  return (
    <main className="done">
      <Bar tell={tell} go={go} />
      <div className={`done__stage done__stage--${box?.colour ?? "blue"}`}><Jolly pose={({ sent: "carry", checking: "shop", bought: "joy", stopped: "shrug", cancelled: "shrug" } as const)[at]} /></div>
      <h1 className="h0">{title}</h1>
      <p className="lead" role="status">{muse?.note && at !== "cancelled" ? muse.note : line}</p>
      {(at === "sent" || at === "checking" || at === "bought") && (
        <ol className="track">{["Sent", "Checking", "Bought"].map((s, i) => <li key={s} className={i < step ? "on" : ""} aria-current={i === step - 1 ? "step" : undefined}><i>{i < step && <Check />}</i>{s}</li>)}</ol>
      )}
      <p className="done__sum">{order.pieces.length} {order.pieces.length === 1 ? "piece" : "pieces"}, <b>{money(order.currency, order.total)}</b></p>
      <div className="done__acts">
        {at === "sent" && <Button label={copied ? "Copied. Paste it to Muse" : "Need it now? Copy for Muse"} size="lg" variant="secondary" width="100%" data-sound="none" data-plays="copy failure" onClick={copy} />}
        <Button label="See the other boxes" size="lg" variant={at === "sent" ? "ghost" : "primary"} width="100%" onClick={() => go("boxes")} />
        {at === "sent" && <Button label="Cancel this order" size="lg" variant="ghost" width="100%" data-sound="delete" onClick={() => day.set({ order: { ...order, status: "cancelled" } })} />}
      </div>
    </main>
  );
}
