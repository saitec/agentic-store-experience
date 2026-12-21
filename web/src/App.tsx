/* Saitec, the zine. One path, three screens, each one phone screen tall:
     the opening (greeting → Muse shopping → the day's video) → Today (three looks) → a look → the receipt.
   Nothing is asked: where he is comes from the phone (its position if the browser
   shares it, else its clock), the sizes from the library. Shake the phone (or tap
   "Tell Muse") to leave a note Muse reads on its next run. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { host, https, money, timeZone, toLooks, type Look, type Piece, type Place, type RawEdition, type RawLibrary } from "@/model";
import { update, useDay, type Day } from "@/store";
import { Paper, Pill, Scribble, Slab, W, tilt } from "@/zine";
import { Shop } from "@/Shop";
import { CITIES, COUNTRIES, countryOfCurrency, fromPosition, fromZone } from "@/places";

/* ── routes: #today, #look/<n>, #checkout/<n>. Anything else opens Today. ── */
type Route = { k: "today" } | { k: "look" | "checkout"; look: number };
const parse = (h: string, n: number): Route => {
  const [k, a] = h.replace(/^#/, "").split("/");
  const look = Number(a);
  return (k === "look" || k === "checkout") && Number.isInteger(look) && look >= 0 && look < n ? { k, look } : { k: "today" };
};
const go = (r: Route) => { location.hash = r.k === "today" ? "#today" : `#${r.k}/${r.look}`; };
function useRoute(n: number): Route {
  const [r, setR] = useState(() => parse(location.hash, n));
  useEffect(() => {
    const on = () => setR(parse(location.hash, n));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, [n]);
  return r;
}

const still = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const touch = () => { try { return matchMedia("(pointer: coarse)").matches; } catch { return false; } };
const hello = () => { const h = new Date().getHours(); return h < 5 ? "Up late" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening"; };
const fmtDate = (d: string) => { const t = new Date(`${d}T12:00:00`); return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
const stickIn = (ms: number, k: number) => ({ animation: `stick 560ms var(--ease-back) ${ms}ms both`, ["--from" as string]: `${k % 2 ? -6 : 6}deg` });
/* every screen is exactly the phone's height under the bar: nothing to scroll */
const SCREEN = "h-[calc(100svh-56px-env(safe-area-inset-top))]";

function Pic({ srcs, alt, className = "" }: { srcs: string[]; alt: string; className?: string }) {
  const [i, setI] = useState(0);
  if (i >= srcs.length) return <span className={`${className} block bg-neutral-200`} aria-label={alt} />;
  return <img src={srcs[i]} alt={alt} draggable={false} decoding="async" onError={() => setI(i + 1)} className={`${className} object-cover`} />;
}

/* the pieces of a look as little paper clippings */
function Clippings({ pieces, size = 64, seed = 0 }: { pieces: Piece[]; size?: number; seed?: number }) {
  return (
    <span className="flex">
      {pieces.map((p, k) => (
        <span key={p.id} className={`block ${k ? "-ml-3" : ""}`} style={{ width: size, height: size }}>
          <Paper seed={seed + k + 3} pad={3} rot={tilt(seed + k + 3, 8)} className="size-full" inner="size-full">
            <Pic srcs={[p.img]} alt="" className="size-full object-[50%_30%]" />
          </Paper>
        </span>
      ))}
    </span>
  );
}

function Bar({ left, city, onTell }: { left: ReactNode; city: string; onTell: () => void }) {
  return (
    <header className="sticky top-0 z-30 bg-white pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-3 px-4 sm:px-8">
        {left}
        <span className="flex-1" />
        <span className="mono truncate text-[13px]">{city}</span>
        <button type="button" onClick={onTell} className="wig h-9 shrink-0 rounded-full border-2 border-black px-3 text-[17px] active:scale-95">Tell Muse</button>
      </div>
    </header>
  );
}

/* ── The opening, on every open of the store. No taps needed; a tap moves on early.
   1. the greeting, boiling softly: "Evening, Sai." "Muse went shopping." "Here's how today looks."
   2. Muse shopping: the mock browser (Shop.tsx)
   3. the day's video full screen (no video: each look's first photo for 1.5 s)
   then Today. ── */
const TEXT_MS = 3600;
const PHOTO_MS = 1500;
type Beat = "text" | "shop" | "film";
function Opening({ name, video, looks, currency, onDone }: { name: string; video?: string; looks: Look[]; currency: string; onDone: () => void }) {
  const calm = still();
  const photos = looks.map((l) => l.photos[0]).filter(Boolean);
  const [beat, setBeat] = useState<Beat>("text");
  const [noVideo, setNoVideo] = useState(!video || calm);
  const [k, setK] = useState(0);
  const [ms, setMs] = useState(12000);
  useEffect(() => {
    if (beat === "text") { const t = setTimeout(() => setBeat("shop"), calm ? 1800 : TEXT_MS); return () => clearTimeout(t); }
    if (beat === "shop") { if (!calm) return; const t = setTimeout(() => setBeat("film"), 2500); return () => clearTimeout(t); } /* moving: the scene says when it is done */
    if (noVideo && !photos.length) { onDone(); return; }
    const t = noVideo
      ? setTimeout(() => (k < photos.length - 1 ? setK(k + 1) : onDone()), PHOTO_MS)
      : setTimeout(onDone, ms + 1500); /* a stalled video never strands Sai */
    return () => clearTimeout(t);
  });
  const next = () => (beat === "text" ? setBeat("shop") : beat === "shop" ? setBeat("film") : onDone());
  const skip = (
    <button type="button" onClick={(ev) => { ev.stopPropagation(); onDone(); }}
      className="wig absolute top-[max(12px,env(safe-area-inset-top))] right-4 z-[60] h-11 rounded-full border-2 border-black bg-white px-4 text-[18px] text-black active:scale-95">Skip</button>
  );
  if (beat === "text") return (
    <div role="dialog" aria-label="Today's opening" onClick={next} className="fixed inset-0 z-50 flex flex-col justify-center overflow-hidden bg-white px-6 sm:px-16">
      {skip}
      {/* the stick-in animates the line, the boil animates the letters: two elements, or one cancels the other */}
      <div style={stickIn(0, 0)}><W as="h1" className="boil-soft text-[clamp(48px,17vw,150px)]">{hello()}, {name}.</W></div>
      <div className="mt-6" style={stickIn(750, 1)}><W as="p" className="boil-soft text-[clamp(32px,10vw,72px)]" style={{ animationDelay: "-0.5s" }}>Muse went shopping.</W></div>
      <div className="mt-4" style={stickIn(1500, 2)}><W as="p" className="boil-soft text-[clamp(32px,10vw,72px)]" style={{ animationDelay: "-1.1s" }}><span className="hl">Here's how today looks.</span></W></div>
    </div>
  );
  if (beat === "shop") return (
    <div role="dialog" aria-label="Muse shopping" onClick={next}>
      <Shop looks={looks} currency={currency} onDone={() => setBeat("film")} />
      {skip}
    </div>
  );
  return (
    <div role="dialog" aria-label="Today's video" onClick={next} className="fixed inset-0 z-50 flex justify-center bg-black">
      <div className="relative h-full w-full sm:aspect-[9/16] sm:w-auto">
        {!noVideo && video
          ? <video src={video} poster={photos[0]} autoPlay muted playsInline aria-label="Today's video"
              onLoadedMetadata={(ev) => { const d = ev.currentTarget.duration; if (d > 0 && isFinite(d)) setMs(Math.min(d, 20) * 1000); }}
              onEnded={onDone} onError={() => setNoVideo(true)}
              className="absolute inset-0 size-full object-cover" style={{ animation: "fade-in 300ms ease-out both" }} />
          : <img key={k} src={photos[k]} alt="" draggable={false} className="absolute inset-0 size-full object-cover object-[50%_20%]"
              style={{ animation: calm ? undefined : `fade-in 260ms ease-out both, drift ${PHOTO_MS + 400}ms linear both` }} />}
        <span className="absolute inset-x-4 top-[max(4px,env(safe-area-inset-top))] block h-1.5 overflow-hidden rounded-full bg-white/35">
          <span key={`${noVideo}-${ms}`} className="block h-full origin-left rounded-full bg-white"
            style={{ animation: `story-fill ${noVideo ? PHOTO_MS * Math.max(photos.length, 1) : ms}ms linear both` }} />
        </span>
        {skip}
      </div>
    </div>
  );
}

/* ── Today: three looks, one screen. Phone: three rows. Wider: three columns. ── */
type Away = { place: Place; shops: boolean } | null;
/* "in Dubai", "on the West Coast" */
const inPlace = (city: string) => `${/coast$/i.test(city) ? "on" : "in"} ${city}`;
function AwayNote({ away, shoppedIn }: { away: NonNullable<Away>; shoppedIn: string }) {
  return (
    <Paper seed={9} cut="torn" rot={-1} pad={10} color="var(--hl)" className="mb-3 shrink-0">
      <W as="p" className="text-[19px] leading-[1.05]">
        You're {inPlace(away.place.city)}. These are from {shoppedIn}. {away.shops ? `Muse shops ${away.place.city} tomorrow.` : `Muse can't shop ${away.place.city} yet.`}
      </W>
    </Paper>
  );
}

function Today({ looks, e, away, shoppedIn, sizes, onTell }: { looks: Look[]; e: RawEdition; away: Away; shoppedIn: string; sizes: string; onTell: () => void }) {
  return (
    <main className={`mx-auto flex ${SCREEN} max-w-[1080px] flex-col px-4 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] sm:px-8 sm:pt-4`}>
      {away && <AwayNote away={away} shoppedIn={shoppedIn} />}
      <ol className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-3 gap-4 sm:grid-cols-3 sm:grid-rows-1 sm:gap-8">
        {looks.map((l) => (
          <li key={l.slot} className="min-h-0" style={stickIn(120 + l.i * 140, l.i)}>
            <button type="button" onClick={() => go({ k: "look", look: l.i })} aria-label={`${l.word} ${l.name}, ${money(e.currency, l.total)}`}
              className="flex size-full min-h-0 gap-4 text-left transition-transform duration-200 active:scale-[0.98] sm:flex-col sm:gap-3">
              <Paper seed={l.i + 11} rot={[-1.6, 1.4, -1][l.i % 3]} tape pad={5} className="h-full shrink-0 sm:h-auto sm:min-h-0 sm:flex-1" inner="h-full">
                <span className="relative block aspect-[4/5] h-full overflow-hidden bg-neutral-200 sm:aspect-auto sm:w-full">
                  <Pic srcs={[...l.photos, ...l.pieces.map((p) => p.img)]} alt="" className="size-full object-[50%_20%]" />
                  <span className="absolute inset-x-2 bottom-2 hidden sm:block">
                    <W className="text-[38px] leading-[1.08] text-white"><span className="bars">{l.word}</span></W>
                  </span>
                </span>
              </Paper>
              <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 sm:flex-none">
                <W fit="clamp(26px,8vw,34px)" className="leading-[1] sm:hidden">{l.word}</W>
                <span className="flex items-baseline gap-2">
                  <W className="text-[24px]">{money(e.currency, l.total)}</W>
                  {l.off > 0 && <W className="strike text-[15px] text-black/60">{l.was}</W>}
                </span>
                {l.why && <W as="p" className="line-clamp-2 text-[16px] leading-[1.25]">{l.why}</W>}
                <span className="mt-1 hidden min-[380px]:block sm:hidden"><Clippings pieces={l.pieces.slice(0, 3)} size={40} seed={l.i * 5} /></span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="foot mt-3 shrink-0 text-center">
        *{shoppedIn} prices, checked {fmtDate(e.date)}. Sizes {sizes}.{" "}
        <button type="button" onClick={onTell} className="underline decoration-2 underline-offset-2">{touch() ? "Shake your phone" : "Tap Tell Muse"} to change anything.</button>
      </p>
    </main>
  );
}

/* swipe through the look's photos, native scroll-snap, one dot per photo */
function Photos({ srcs, alt }: { srcs: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!srcs.length) return <span className="block size-full bg-neutral-200" />;
  return (
    <div className="relative size-full">
      <div className="flex size-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(ev) => { const s = ev.currentTarget; setI(Math.round(s.scrollLeft / Math.max(1, s.clientWidth))); }}>
        {srcs.map((s, k) => <Pic key={s} srcs={[s]} alt={k ? "" : alt} className="size-full shrink-0 snap-center object-[50%_20%]" />)}
      </div>
      {srcs.length > 1 && (
        <span className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
          {srcs.map((s, k) => <span key={s} className={`block size-2 rounded-full border border-black ${k === i ? "bg-white" : "bg-white/40"}`} />)}
        </span>
      )}
    </div>
  );
}

/* ── A look: its photos, its line, the pieces, the price. One screen. Tap a piece to leave it out ── */
function PieceRow({ p, k, currency, on, onToggle }: { p: Piece; k: number; currency: string; on: boolean; onToggle: () => void }) {
  const url = https(p.url);
  return (
    <li className="flex items-center gap-3" style={stickIn(120 + k * 90, k)}>
      <button type="button" onClick={onToggle} aria-pressed={on} aria-label={`${on ? "Leave out" : "Put back"} ${p.brand} ${p.name}`} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="relative block size-[52px] shrink-0">
          <span className={`block size-full transition-opacity duration-200 ${on ? "" : "opacity-50"}`}>
            <Paper seed={k + 61} pad={3} rot={tilt(k + 61, 5)} className="size-full" inner="size-full">
              <Pic srcs={[p.img]} alt={p.name} className="size-full object-[50%_30%]" />
            </Paper>
          </span>
          {!on && <Scribble kind="x" seed={k + 3} color="var(--mark)" width={5} draw className="absolute -inset-1.5 size-[calc(100%+12px)]" />}
        </span>
        <span className={`min-w-0 flex-1 transition-opacity duration-200 ${on ? "" : "opacity-50"}`}>
          <span className={`helv block truncate text-[14px] leading-[1.25] ${on ? "" : "strike"}`}>{p.brand} {p.name}</span>
          <span className="helv line-clamp-2 block text-[12px] leading-[1.35]"><span className="mono">{p.size}</span>{p.why && on ? <> · <span className="hl">{p.why}</span></> : null}</span>
        </span>
        <W className={`shrink-0 text-[21px] ${on ? "" : "strike"}`}>{money(currency, p.price)}</W>
      </button>
      {url && <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`${p.brand} ${p.name} on ${host(url)}`} className="mono flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-black text-[15px]">↗</a>}
    </li>
  );
}

function LookPage({ look, e, day, away }: { look: Look; e: RawEdition; day: Day; away: Away }) {
  const picked = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = picked.reduce((a, p) => a + p.price, 0);
  const toggle = (p: Piece) => update({ skipped: day.skipped.includes(p.id) ? day.skipped.filter((x) => x !== p.id) : [...day.skipped, p.id] });
  return (
    <main className={`mx-auto grid ${SCREEN} max-w-[1080px] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto_auto] gap-3 px-4 pt-1 pb-[max(10px,env(safe-area-inset-bottom))] sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-[minmax(0,1fr)_auto] sm:gap-x-12 sm:px-8 sm:pt-4`}>
      <div className="flex min-h-0 gap-4 sm:row-span-2">
        {/* as tall as the screen allows, but never wider than about half the phone */}
        <Paper seed={look.i + 21} cut="torn" rot={-1} tape pad={5} className="h-full max-h-[calc((100vw-32px)*0.6*16/9)] shrink-0 self-center sm:max-h-none" inner="h-full">
          <span className="block aspect-[9/16] h-full overflow-hidden"><Photos srcs={look.photos} alt={look.name} /></span>
        </Paper>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 sm:hidden">
          <W as="h1" boil fit="clamp(34px,10vw,48px)" className="leading-[1]">{look.word}</W>
          {look.why && <W as="p" className="text-[18px] leading-[1.08]"><span className="hl">{look.why}</span></W>}
        </div>
      </div>
      <section className="flex min-h-0 min-w-0 flex-col justify-center">
        <div className="hidden sm:block">
          <W as="h1" boil fit="clamp(52px,6vw,88px)" className="leading-[1]">{look.word}</W>
          {look.why && <W as="p" className="mt-3 text-[24px] leading-[1.08]"><span className="hl">{look.why}</span></W>}
        </div>
        <p className="mono text-[12px] sm:mt-8">tap a piece to leave it out</p>
        <ul className="mt-2 flex flex-col gap-2">
          {look.pieces.map((p, k) => <PieceRow key={p.id} p={p} k={k} currency={e.currency} on={!day.skipped.includes(p.id)} onToggle={() => toggle(p)} />)}
        </ul>
      </section>
      <div className="flex items-center gap-4 border-t-2 border-black pt-3 sm:border-0">
        <span className="flex-1">
          <W key={total} className="block whitespace-nowrap text-[34px] leading-none" style={{ animation: "pop 280ms var(--ease-out-strong) both" }}>{money(e.currency, total)}</W>
          <span className="mono text-[12px]">{picked.length} of {look.pieces.length} pieces</span>
        </span>
        {away
          ? <Pill tone="yellow" rot={-2} className="max-w-[60%] text-center text-[17px] whitespace-normal">{away.shops ? `Muse shops ${away.place.city} tomorrow` : `Not shoppable from ${away.place.city}`}</Pill>
          : <Slab disabled={!picked.length} onClick={() => go({ k: "checkout", look: look.i })}>{picked.length ? "Buy it" : "Pick one"}</Slab>}
      </div>
    </main>
  );
}

/* ── The receipt: one yes. Muse rechecks, pays, ships, and says how it went ── */
type Box = "todo" | "running" | "done" | "stopped";
function Step({ title, s, k }: { title: string; s: Box; k: number }) {
  return (
    <li className="flex min-h-9 items-center gap-3">
      <span className="relative block size-6 shrink-0">
        <Scribble kind="box" seed={k + 1} width={2.5} className="absolute inset-0 size-full" />
        {s === "done" && <Scribble kind="check" seed={k + 9} width={4.5} draw className="absolute -inset-1.5 size-[calc(100%+12px)]" />}
        {s === "stopped" && <Scribble kind="x" seed={k + 9} width={4} color="var(--mark)" draw className="absolute -inset-1 size-[calc(100%+8px)]" />}
        {s === "running" && <W boil className="absolute inset-0 flex items-center justify-center pt-1 text-[18px]">...</W>}
      </span>
      <span className="helv flex-1 text-[14px] leading-tight">{title}</span>
    </li>
  );
}

const BOXES: Record<"checking" | "bought" | "stopped", Box[]> = { checking: ["running", "todo", "todo"], bought: ["done", "done", "running"], stopped: ["stopped", "todo", "todo"] };

function Checkout({ look, e, day, city }: { look: Look; e: RawEdition; day: Day; city: string }) {
  const pieces = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = pieces.reduce((a, p) => a + p.price, 0);
  const sent = day.order?.look === look.slot && day.order.status === "sent" ? day.order : null;
  const cancelled = !sent && day.order?.look === look.slot && day.order.status === "cancelled";
  const reply = sent ? day.muse : null;
  const boxes: Box[] = sent ? BOXES[reply?.status ?? "checking"] : ["todo", "todo", "todo"];
  const approve = () => update({
    order: { look: look.slot, city, currency: e.currency, total, pieces: pieces.map(({ brand, name, size, price, url }) => ({ brand, name, size, price, url })), approvedAt: new Date().toISOString(), status: "sent" },
    muse: null,
  });
  const [copied, setCopied] = useState(false);
  const note = `Muse, please buy for me in ${city}: ${pieces.map((p) => `${p.brand} ${p.name}, ${p.size}, ${money(e.currency, p.price)} (${p.url})`).join("; ")}. Total ${money(e.currency, total)}. Recheck each price first.`;
  const copy = () => navigator.clipboard?.writeText(note).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  const link = "mono inline-flex h-11 items-center text-[13px] underline decoration-2 underline-offset-4";
  return (
    <main className={`mx-auto flex ${SCREEN} max-w-[560px] flex-col px-4 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] sm:pt-8`}>
      <W as="h1" boil className="text-[clamp(48px,15vw,80px)] leading-none">{sent ? (reply?.status === "bought" ? "Bought." : "Sent.") : "Muse buys it."}</W>
      <div className="relative mt-6 min-h-0">
        <Paper seed={99} cut="receipt" rot={-1} pad={18}>
          <div className="mono text-[13px]">
            <div className="flex justify-between"><span>{look.name}</span><span>{city}</span></div>
            <div className="my-2.5 border-t-2 border-dashed border-black/40" />
            <ul className="flex flex-col gap-1">
              {pieces.map((p) => <li key={p.id} className="flex gap-3"><span className="min-w-0 flex-1 truncate">{p.brand} {p.name} · {p.size}</span><span className="tabular-nums">{p.price}</span></li>)}
            </ul>
            <div className="my-2.5 border-t-2 border-dashed border-black/40" />
            <div className="flex items-baseline justify-between"><span>total</span><W className="text-[30px]"><span className="hl">{money(e.currency, total)}</span></W></div>
            <div className="my-2.5 border-t-2 border-dashed border-black/40" />
            <ol className="flex flex-col">
              {["Muse rechecks price and stock", `Muse pays ${money(e.currency, total)}`, `Delivered in ${city}`].map((t, k) => <Step key={k} k={k} title={t} s={boxes[k]} />)}
            </ol>
            {reply?.note && <p className="mt-2"><span className="hl">{reply.note}</span></p>}
          </div>
        </Paper>
        {sent && <span className="pointer-events-none absolute -top-8 right-0" style={{ animation: "slap 420ms var(--ease-out-strong) both" }}>
          <Pill rot={-9} className="border-[3px] px-5 text-[40px]">{reply?.status === "bought" ? "Paid" : "Sent"}</Pill>
        </span>}
      </div>
      <span className="min-h-4 flex-1" />
      {sent
        ? <div className="flex flex-wrap gap-x-6">
            <button type="button" className={link} onClick={copy}>{copied ? "copied" : "copy for muse chat"}</button>
            {reply?.status !== "bought" && <button type="button" className={link} onClick={() => update({ order: { ...sent, status: "cancelled" } })}>cancel the order</button>}
          </div>
        : <>
            {cancelled && <p className="mono mb-3 text-[13px]"><span className="hl">cancelled. nothing was bought.</span></p>}
            <Slab className="w-full" size="h-16 px-6 text-[32px]" disabled={!pieces.length} onClick={approve}>Yes, buy it</Slab>
          </>}
      <p className="foot mt-3">*If a price, size or stock moved, Muse buys nothing and asks you first.</p>
    </main>
  );
}

/* ── Tell Muse: shake the phone (or tap the button), say what to change. Saved
   with the day's feedback as notes; Muse reads them on its next run. ── */
type Rec = { start: () => void; stop: () => void; onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; continuous: boolean; interimResults: boolean; lang: string };
const speech = (): (new () => Rec) | null => (window as unknown as Record<string, new () => Rec>).SpeechRecognition ?? (window as unknown as Record<string, new () => Rec>).webkitSpeechRecognition ?? null;

function Tell({ day, city, onClose }: { day: Day; city: string; onClose: () => void }) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const [rec, setRec] = useState<Rec | null>(null);
  const base = useRef("");
  useEffect(() => { const k = (ev: KeyboardEvent) => ev.key === "Escape" && onClose(); addEventListener("keydown", k); return () => { removeEventListener("keydown", k); rec?.stop(); }; }, [onClose, rec]);
  const Speech = speech();
  const talk = () => {
    if (rec) { rec.stop(); setRec(null); return; }
    if (!Speech) return;
    const r = new Speech();
    r.continuous = true; r.interimResults = true; r.lang = navigator.language || "en";
    base.current = text ? `${text} ` : "";
    r.onresult = (ev) => setText(base.current + Array.from(ev.results).map((x) => x[0].transcript).join(""));
    r.onend = () => setRec(null);
    r.start(); setRec(r);
  };
  const send = () => {
    const t = text.trim();
    if (!t) return;
    update({ notes: [...(day.notes ?? []), { at: new Date().toISOString(), screen: location.hash || "#today", text: t, city }] });
    rec?.stop();
    setSent(true);
    setTimeout(onClose, 1300);
  };
  return (
    <div role="dialog" aria-label="Tell Muse" className="fixed inset-0 z-[70] flex items-end justify-center bg-black/30 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-[520px] px-3 pb-[max(12px,env(safe-area-inset-bottom))]" onClick={(ev) => ev.stopPropagation()} style={{ animation: "stick 420ms var(--ease-back) both", ["--from" as string]: "4deg" }}>
        <Paper seed={77} cut="torn" rot={-1} pad={18}>
          {sent
            ? <W as="p" boil className="py-6 text-center text-[40px]">Muse will fix it.</W>
            : <>
                <W as="h2" boil className="text-[36px] leading-none">Tell Muse.</W>
                <textarea autoFocus value={text} onChange={(ev) => setText(ev.target.value)} rows={4} placeholder="what should change? e.g. less black, more linen"
                  className="helv mt-3 block w-full resize-none rounded-md border-2 border-black p-3 text-[16px] font-normal outline-none" />
                <div className="mt-3 flex items-center gap-3">
                  {Speech && <button type="button" onClick={talk} className={`wig h-12 rounded-full border-2 border-black px-4 text-[20px] ${rec ? "bg-hl" : ""}`}>{rec ? "Stop" : "Talk"}</button>}
                  <span className="flex-1" />
                  <Slab disabled={!text.trim()} onClick={send} size="h-12 px-5 text-[24px]">Send</Slab>
                </div>
                <p className="foot mt-3">*Muse reads this on its next run{day.notes?.length ? `, with your other ${day.notes.length}` : ""}.</p>
              </>}
        </Paper>
      </div>
    </div>
  );
}

/* a hard shake: two big jolts within 0.8 s. iOS asks once for motion access, on the first tap */
function useShake(on: () => void) {
  const cb = useRef(on);
  cb.current = on;
  useEffect(() => {
    let last = 0, hits: number[] = [], prev: [number, number, number] | null = null;
    const motion = (ev: DeviceMotionEvent) => {
      const a = ev.accelerationIncludingGravity;
      if (!a || a.x == null || a.y == null || a.z == null) return;
      const now = Date.now();
      if (prev) {
        const jolt = Math.abs(a.x - prev[0]) + Math.abs(a.y - prev[1]) + Math.abs(a.z - prev[2]);
        if (jolt > 28) { hits = [...hits.filter((t) => now - t < 800), now]; if (hits.length >= 2 && now - last > 2000) { last = now; hits = []; cb.current(); } }
      }
      prev = [a.x, a.y, a.z];
    };
    const ask = () => {
      const D = window.DeviceMotionEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
      D?.requestPermission?.().catch(() => {});
    };
    addEventListener("devicemotion", motion);
    addEventListener("pointerdown", ask, { once: true });
    return () => { removeEventListener("devicemotion", motion); removeEventListener("pointerdown", ask); };
  }, []);
}

/* ── where he is: the clock at once; the phone's position too, if the browser
   shares it (asked once per device, after the opening) ── */
function usePlace(ready: boolean): Place {
  const tz = timeZone();
  const [place, setPlace] = useState<Place>(() => fromZone(tz) as Place);
  useEffect(() => {
    if (!ready || !navigator.geolocation) return;
    let asked = false;
    try { asked = localStorage.getItem("saitec:geo") === "asked"; } catch { /* private mode */ }
    const locate = () => navigator.geolocation.getCurrentPosition((p) => setPlace(fromPosition(p.coords.latitude, p.coords.longitude, tz) as Place), () => {}, { maximumAge: 3600e3, timeout: 8000 });
    const perm = navigator.permissions?.query({ name: "geolocation" as PermissionName });
    if (perm) perm.then((s) => { if (s.state === "granted" || (s.state === "prompt" && !asked)) locate(); }, () => {});
    else if (!asked) locate();
    try { localStorage.setItem("saitec:geo", "asked"); } catch { /* fine */ }
  }, [ready, tz]);
  return place;
}

function Cooking() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-6 px-4">
      <W as="h1" boil className="text-[72px]">Still cooking.</W>
      <W as="p" className="text-[24px]">Muse brings today's looks every morning. Not here yet.</W>
      <div><Slab onClick={() => location.reload()}>Try again</Slab></div>
    </main>
  );
}

/* ── the store ── */
export default function App({ e, lib }: { e: RawEdition | null; lib: RawLibrary }) {
  const looks = useMemo(() => (e ? toLooks(e) : []), [e]);
  if (!e || !looks.length) return <Cooking />;
  return <Store e={e} lib={lib} looks={looks} />;
}

function Store({ e, lib, looks }: { e: RawEdition; lib: RawLibrary; looks: Look[] }) {
  const day = useDay();
  const r = useRoute(looks.length);
  /* every open of the store on Today plays the opening first */
  const [opening, setOpening] = useState(r.k === "today");
  useEffect(() => { if (r.k !== "today") setOpening(false); }, [r.k]);
  const [telling, setTelling] = useState(false);
  useShake(() => { if (!opening) setTelling(true); });
  const name = lib.profile?.name ?? "Sai";
  const sizes = (lib.profile?.sizes ?? []).map((s) => s.value).join(" · ") || "M · 30 · UK 9";

  /* the looks were shopped in the edition's currency's country; he may be anywhere */
  const shopCountry = countryOfCurrency(e.currency);
  const shoppedIn = CITIES.find((c) => c.country === shopCountry && c.zones)?.city ?? COUNTRIES[shopCountry as keyof typeof COUNTRIES]?.name ?? e.currency;
  const here = usePlace(!opening);
  const away: Away = here.country !== shopCountry ? { place: here, shops: !!here.country } : null;
  /* saved with the day's feedback, so Muse shops where he is next */
  useEffect(() => {
    const c = day.context;
    if (!c || c.city !== here.city || c.country !== here.country || c.how !== here.how) update({ context: { ...here, sizes, at: Date.now() } });
    const reshop = away?.shops ? here.country : null;
    if (day.reshop !== reshop) update({ reshop });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here.city, here.country, here.how]);

  const back = (to: Route, label: string) => (
    <button type="button" onClick={() => go(to)} className="wig h-11 whitespace-nowrap text-[22px] transition-transform active:scale-95">{"<-"} {label}</button>
  );
  const page = (left: ReactNode, node: ReactNode) => (
    <>
      <Bar left={left} city={here.city} onTell={() => setTelling(true)} />
      <div key={location.hash} style={{ animation: "fade-in 220ms ease-out both" }}>{node}</div>
      {telling && <Tell day={day} city={here.city} onClose={() => setTelling(false)} />}
    </>
  );
  const wordmark = <button type="button" aria-label="Play the opening again" onClick={() => setOpening(true)} className="h-11"><W className="text-[26px]">Saitec</W></button>;

  switch (r.k) {
    case "today":
      if (opening) return <Opening name={name} video={e.video} looks={looks} currency={e.currency} onDone={() => setOpening(false)} />;
      return page(wordmark, <Today looks={looks} e={e} away={away} shoppedIn={shoppedIn} sizes={sizes} onTell={() => setTelling(true)} />);
    case "look":
      return page(back({ k: "today" }, "All looks"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />);
    case "checkout":
      if (away) return page(back({ k: "today" }, "All looks"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />);
      return page(back({ k: "look", look: r.look }, "Back"), <Checkout look={looks[r.look]} e={e} day={day} city={here.city} />);
  }
}
