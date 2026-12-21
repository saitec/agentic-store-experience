/* Saitec, the zine. One path, three screens:
     the opening (greeting, the day's video) → Today (three looks) → a look → the receipt.
   Nothing is asked: the city comes from the device timezone, the sizes from the library. */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { MARKETS, host, https, marketForCurrency, marketForZone, money, timeZone, toLooks, type Look, type Market, type Piece, type RawEdition, type RawLibrary } from "@/model";
import { update, useDay, type Day } from "@/store";
import { Paper, Pill, Scribble, Slab, W, tilt } from "@/zine";

/* ── routes: #today, #look/<n>, #checkout/<n>. Anything else opens Today. ── */
type Route = { k: "today" } | { k: "look" | "checkout"; look: number };
const parse = (h: string, n: number): Route => {
  const [k, a] = h.replace(/^#/, "").split("/");
  const look = Number(a);
  return (k === "look" || k === "checkout") && Number.isInteger(look) && look >= 0 && look < n ? { k, look } : { k: "today" };
};
const go = (r: Route) => { location.hash = r.k === "today" ? "#today" : `#${r.k}/${r.look}`; };

let todayY = 0; /* back on Today lands where Sai left it, not at the top */
function useRoute(n: number): Route {
  const [r, setR] = useState(() => parse(location.hash, n));
  useEffect(() => {
    const on = () => setR((old) => {
      if (old.k === "today") todayY = window.scrollY;
      const next = parse(location.hash, n);
      requestAnimationFrame(() => window.scrollTo(0, next.k === "today" ? todayY : 0));
      return next;
    });
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, [n]);
  return r;
}

const still = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const hello = () => { const h = new Date().getHours(); return h < 5 ? "Up late" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening"; };
const fmtDate = (d: string) => { const t = new Date(`${d}T12:00:00`); return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
const stickIn = (ms: number, k: number) => ({ animation: `stick 560ms var(--ease-back) ${ms}ms both`, ["--from" as string]: `${k % 2 ? -6 : 6}deg` });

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

function Bar({ left, city, date }: { left: ReactNode; city: string; date: string }) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-3 px-4 sm:px-8">
        {left}
        <span className="flex-1" />
        <span className="mono text-[13px]">{date} · {city}</span>
      </div>
    </header>
  );
}

/* ── The opening, on every open of the store. No taps needed; a tap moves on early.
   1. boiling text: the greeting, "Muse went shopping.", "Here's how today looks."
   2. the day's video full screen (no video: each look's first photo for 1.5 s)
   3. Today. ── */
const TEXT_MS = 3600;
const PHOTO_MS = 1500;
function Opening({ name, video, photos, onDone }: { name: string; video?: string; photos: string[]; onDone: () => void }) {
  const calm = still();
  const [beat, setBeat] = useState<"text" | "film">("text");
  const [noVideo, setNoVideo] = useState(!video || calm);
  const [k, setK] = useState(0);
  const [ms, setMs] = useState(12000);
  useEffect(() => {
    if (beat === "text") { const t = setTimeout(() => setBeat("film"), calm ? 1800 : TEXT_MS); return () => clearTimeout(t); }
    if (noVideo && !photos.length) { onDone(); return; }
    const t = noVideo
      ? setTimeout(() => (k < photos.length - 1 ? setK(k + 1) : onDone()), PHOTO_MS)
      : setTimeout(onDone, ms + 1500); /* a stalled video never strands Sai */
    return () => clearTimeout(t);
  });
  const next = () => (beat === "text" ? setBeat("film") : onDone());
  const skip = (
    <button type="button" onClick={(ev) => { ev.stopPropagation(); onDone(); }}
      className="wig absolute top-[max(16px,env(safe-area-inset-top))] right-4 z-10 h-11 rounded-full border-2 border-black bg-white px-4 text-[18px] text-black active:scale-95">Skip</button>
  );
  if (beat === "text") return (
    <div role="dialog" aria-label="Today's opening" onClick={next} className="fixed inset-0 z-50 flex flex-col justify-center overflow-hidden bg-white px-6 sm:px-16">
      {skip}
      <W as="h1" boil className="text-[clamp(48px,17vw,150px)]" style={stickIn(0, 0)}>{hello()}, {name}.</W>
      <W as="p" className="mt-6 text-[clamp(32px,10vw,72px)]" style={stickIn(750, 1)}>Muse went shopping.</W>
      <W as="p" className="mt-4 text-[clamp(32px,10vw,72px)]" style={stickIn(1500, 2)}><span className="hl">Here's how today looks.</span></W>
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
        <span className="absolute inset-x-4 top-[max(8px,env(safe-area-inset-top))] block h-1.5 overflow-hidden rounded-full bg-white/35">
          <span key={`${noVideo}-${ms}`} className="block h-full origin-left rounded-full bg-white"
            style={{ animation: `story-fill ${noVideo ? PHOTO_MS * Math.max(photos.length, 1) : ms}ms linear both` }} />
        </span>
        {skip}
      </div>
    </div>
  );
}

/* ── Today: three looks, nothing else to read ── */
function Today({ looks, e, away, shoppedIn, sizes }: { looks: Look[]; e: RawEdition; away: Market | null; shoppedIn: string; sizes: string }) {
  return (
    <main className="mx-auto max-w-[1080px] px-4 pt-8 pb-16 sm:px-8 sm:pt-12">
      {away && (
        <div className="mb-14 max-w-[520px]" style={stickIn(100, 1)}>
          <Paper seed={9} cut="torn" rot={-1.5} tape pad={20} color="var(--hl)">
            <W as="p" className="text-[30px]">You're in {away.city}.</W>
            <W as="p" className="mt-2 text-[20px] leading-[1.05]">These are from {shoppedIn}. Muse shops {away.city} tomorrow.</W>
          </Paper>
        </div>
      )}
      <ol className="grid grid-cols-1 gap-16 sm:grid-cols-3 sm:gap-8">
        {looks.map((l) => (
          <li key={l.slot} style={stickIn(120 + l.i * 140, l.i)}>
            <button type="button" onClick={() => go({ k: "look", look: l.i })} aria-label={`${l.word} ${l.name}, ${money(e.currency, l.total)}`}
              className="relative block w-full text-left transition-transform duration-200 active:scale-[0.98]">
              <Paper seed={l.i + 11} rot={[-1.6, 1.4, -1][l.i % 3]} tape pad={8}>
                <span className="relative block aspect-[4/5] overflow-hidden bg-neutral-200">
                  <Pic srcs={[...l.photos, ...l.pieces.map((p) => p.img)]} alt="" className="size-full object-[50%_20%]" />
                  <span className="absolute inset-x-3 bottom-4">
                    <W className="text-[clamp(40px,14vw,56px)] leading-[1.08] text-white sm:text-[42px]"><span className="bars">{l.word}</span></W>
                  </span>
                </span>
              </Paper>
              <span className="absolute -top-5 -right-2">
                <Paper seed={l.i + 40} rot={7} pad={10}>
                  <W className="block text-[26px]">{money(e.currency, l.total)}</W>
                  {l.off > 0 && <W className="strike block text-right text-[15px] text-black/60">{money(e.currency, l.was)}</W>}
                </Paper>
              </span>
              <span className="absolute right-3 -bottom-8"><Clippings pieces={l.pieces.slice(0, 3)} seed={l.i * 5} /></span>
            </button>
            {l.why && <W as="p" className="mt-12 max-w-[92%] text-[20px] leading-[1.05]">{l.why}</W>}
          </li>
        ))}
      </ol>
      <footer className="mt-24 flex flex-col items-center text-center">
        <W as="p" className="text-[48px]">That's it.</W>
        <W as="p" className="mt-2 text-[24px]">New looks tomorrow.</W>
        <span className="mt-2 block h-5 w-56"><Scribble kind="under" seed={5} width={3} className="size-full" /></span>
        <p className="foot mt-8 max-w-[300px]">*Shopped in {shoppedIn}, prices checked {fmtDate(e.date)} on the shops' own pages. Sizes {sizes}.</p>
      </footer>
    </main>
  );
}

/* swipe through the look's photos, native scroll-snap, one dot per photo */
function Photos({ srcs, alt }: { srcs: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  if (!srcs.length) return <span className="block aspect-[9/16] w-full bg-neutral-200" />;
  return (
    <div className="relative">
      <div ref={strip} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(ev) => { const s = ev.currentTarget; setI(Math.round(s.scrollLeft / Math.max(1, s.clientWidth))); }}>
        {srcs.map((s, k) => <Pic key={s} srcs={[s]} alt={k ? "" : alt} className="aspect-[9/16] w-full shrink-0 snap-center object-[50%_20%]" />)}
      </div>
      {srcs.length > 1 && (
        <span className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {srcs.map((s, k) => <span key={s} className={`block size-2 rounded-full border border-black ${k === i ? "bg-white" : "bg-white/40"}`} />)}
        </span>
      )}
    </div>
  );
}

/* ── A look: its photos, its line, the pieces. Tap a piece to leave it out ── */
function PieceRow({ p, k, currency, on, onToggle }: { p: Piece; k: number; currency: string; on: boolean; onToggle: () => void }) {
  const url = https(p.url);
  return (
    <li style={stickIn(120 + k * 90, k)}>
      <button type="button" onClick={onToggle} aria-pressed={on} aria-label={`${on ? "Leave out" : "Put back"} ${p.brand} ${p.name}`} className="flex w-full items-start gap-4 text-left">
        <span className="relative block size-[88px] shrink-0">
          <span className={`block size-full transition-opacity duration-200 ${on ? "" : "opacity-50"}`}>
            <Paper seed={k + 61} pad={4} rot={tilt(k + 61, 5)} className="size-full" inner="size-full">
              <Pic srcs={[p.img]} alt={p.name} className="size-full object-[50%_30%]" />
            </Paper>
          </span>
          {!on && <Scribble kind="x" seed={k + 3} color="var(--mark)" width={6} draw className="absolute -inset-2 size-[calc(100%+16px)]" />}
        </span>
        <span className={`min-w-0 flex-1 transition-opacity duration-200 ${on ? "" : "opacity-50"}`}>
          <span className={`helv line-clamp-2 block text-[15px] leading-[1.2] ${on ? "" : "strike"}`}>{p.brand} {p.name}</span>
          <span className="mono mt-1 block text-[12px]">{p.size}</span>
          {p.why && on && <span className="helv mt-2 block text-[13px] leading-[1.35]"><span className="hl">{p.why}</span></span>}
        </span>
        <span className="flex shrink-0 flex-col items-end">
          <W className={`text-[24px] ${on ? "" : "strike"}`}>{money(currency, p.price)}</W>
          {p.was && p.was > p.price ? <W className="strike mt-1 text-[15px] text-black/55">{p.was}</W> : null}
        </span>
      </button>
      {url && <a href={url} target="_blank" rel="noopener noreferrer" className="mono ml-[104px] inline-flex h-11 items-center text-[12px] underline decoration-2 underline-offset-4">{host(url)} ↗</a>}
    </li>
  );
}

function LookPage({ look, e, day, away }: { look: Look; e: RawEdition; day: Day; away: Market | null }) {
  const picked = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = picked.reduce((a, p) => a + p.price, 0);
  const toggle = (p: Piece) => update({ skipped: day.skipped.includes(p.id) ? day.skipped.filter((x) => x !== p.id) : [...day.skipped, p.id] });
  return (
    <main className="mx-auto max-w-[1080px] px-4 pt-4 pb-40 sm:px-8 sm:pt-8 sm:pb-20">
      <div className="grid grid-cols-1 gap-10 sm:grid-cols-[minmax(0,4fr)_minmax(0,6fr)] sm:gap-14">
        <div className="self-start sm:sticky sm:top-20">
          <Paper seed={look.i + 21} cut="torn" rot={-1} tape pad={8}><Photos srcs={look.photos} alt={look.name} /></Paper>
        </div>
        <section className="flex min-w-0 flex-col">
          <W as="h1" boil className="text-[clamp(52px,17vw,96px)]">{look.word}</W>
          {look.why && <W as="p" className="mt-4 text-[24px] leading-[1.08]"><span className="hl">{look.why}</span></W>}
          <p className="mono mt-10 text-[12px]">tap a piece to leave it out</p>
          <ul className="mt-5 flex flex-col gap-5">
            {look.pieces.map((p, k) => <PieceRow key={p.id} p={p} k={k} currency={e.currency} on={!day.skipped.includes(p.id)} onToggle={() => toggle(p)} />)}
          </ul>
          <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-black bg-white px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] sm:static sm:mt-12 sm:border-0 sm:p-0">
            <div className="mx-auto flex max-w-[1080px] items-center gap-4">
              <span className="flex-1">
                <W key={total} className="block whitespace-nowrap text-[36px]" style={{ animation: "pop 280ms var(--ease-out-strong) both" }}>{money(e.currency, total)}</W>
                <span className="mono text-[12px]">{picked.length} of {look.pieces.length} pieces</span>
              </span>
              {away
                ? <Pill tone="yellow" rot={-2} className="max-w-[60%] text-center text-[17px] whitespace-normal">Muse shops {away.city} tomorrow</Pill>
                : <Slab disabled={!picked.length} onClick={() => go({ k: "checkout", look: look.i })}>{picked.length ? "Buy it" : "Pick one"}</Slab>}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

/* ── The receipt: one yes. Muse rechecks, pays, ships, and says how it went ── */
type Box = "todo" | "running" | "done" | "stopped";
function Step({ title, s, k }: { title: string; s: Box; k: number }) {
  return (
    <li className="flex min-h-10 items-center gap-3">
      <span className="relative block size-7 shrink-0">
        <Scribble kind="box" seed={k + 1} width={2.5} className="absolute inset-0 size-full" />
        {s === "done" && <Scribble kind="check" seed={k + 9} width={4.5} draw className="absolute -inset-1.5 size-[calc(100%+12px)]" />}
        {s === "stopped" && <Scribble kind="x" seed={k + 9} width={4} color="var(--mark)" draw className="absolute -inset-1 size-[calc(100%+8px)]" />}
        {s === "running" && <W boil className="absolute inset-0 flex items-center justify-center pt-1 text-[20px]">...</W>}
      </span>
      <span className="helv flex-1 text-[15px] leading-tight">{title}</span>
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
    <main className="mx-auto flex max-w-[560px] flex-col px-4 pt-6 pb-16 sm:pt-12">
      <W as="h1" boil className="mb-6 text-[clamp(52px,17vw,88px)]">{sent ? (reply?.status === "bought" ? "Bought." : "Sent.") : "Muse buys it."}</W>
      <div className="relative mt-8">
        <Paper seed={99} cut="receipt" rot={-1} pad={22}>
          <div className="mono text-[13px]">
            <div className="flex justify-between"><span>{look.name}</span><span>{city}</span></div>
            <div className="my-3 border-t-2 border-dashed border-black/40" />
            <ul className="flex flex-col gap-1.5">
              {pieces.map((p) => <li key={p.id} className="flex gap-3"><span className="min-w-0 flex-1 truncate">{p.brand} {p.name} · {p.size}</span><span className="tabular-nums">{p.price}</span></li>)}
            </ul>
            <div className="my-3 border-t-2 border-dashed border-black/40" />
            <div className="flex items-baseline justify-between"><span>total</span><W className="text-[34px]"><span className="hl">{money(e.currency, total)}</span></W></div>
            <div className="my-3 border-t-2 border-dashed border-black/40" />
            <ol className="flex flex-col">
              {["Muse rechecks price and stock", `Muse pays ${money(e.currency, total)}`, `Delivered in ${city}`].map((t, k) => <Step key={k} k={k} title={t} s={boxes[k]} />)}
            </ol>
            {reply?.note && <p className="mt-3"><span className="hl">{reply.note}</span></p>}
          </div>
        </Paper>
        {sent && <span className="pointer-events-none absolute -top-9 right-0" style={{ animation: "slap 420ms var(--ease-out-strong) both" }}>
          <Pill rot={-9} className="border-[3px] px-5 text-[44px]">{reply?.status === "bought" ? "Paid" : "Sent"}</Pill>
        </span>}
      </div>
      {sent
        ? <div className="mt-8 flex flex-wrap gap-x-6">
            <button type="button" className={link} onClick={copy}>{copied ? "copied" : "copy for muse chat"}</button>
            {reply?.status !== "bought" && <button type="button" className={link} onClick={() => update({ order: { ...sent, status: "cancelled" } })}>cancel the order</button>}
          </div>
        : <>
            {cancelled && <p className="mono mt-8 text-[13px]"><span className="hl">cancelled. nothing was bought.</span></p>}
            <Slab className="mt-10 w-full" size="h-16 px-6 text-[34px]" disabled={!pieces.length} onClick={approve}>Yes, buy it</Slab>
          </>}
      <p className="foot mt-10">*If a price, size or stock moved, Muse buys nothing and asks you first.</p>
    </main>
  );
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
  const shopped = marketForCurrency(e.currency);
  const shoppedIn = shopped?.city ?? e.currency;
  const name = lib.profile?.name ?? "Sai";
  const sizes = (lib.profile?.sizes ?? []).map((s) => s.value).join(" · ") || "M · 30 · UK 9";

  /* Where Sai is, from the device clock's timezone, saved on every open so Muse
     shops the right city. An unknown zone keeps the city the looks came from. */
  const tz = timeZone();
  const here = marketForZone(tz) ?? shopped ?? MARKETS[0];
  /* Standing in a city the looks were not shopped in: browse, and Muse shops here tomorrow */
  const away = shopped && here.id !== shopped.id ? here : null;
  useEffect(() => {
    const c = day.context;
    if (!c || c.market !== here.id || c.tz !== tz) update({ context: { city: here.city, market: here.id, tz, sizes, at: Date.now() } });
    if (day.reshop !== (away?.id ?? null)) update({ reshop: away?.id ?? null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here.id, away?.id]);

  const back = (to: Route, label: string) => (
    <button type="button" onClick={() => go(to)} className="wig h-11 whitespace-nowrap text-[22px] transition-transform active:scale-95">{"<-"} {label}</button>
  );
  const page = (left: ReactNode, node: ReactNode) => (
    <>
      <Bar left={left} city={here.city} date={fmtDate(e.date)} />
      <div key={location.hash} style={{ animation: "fade-in 220ms ease-out both" }}>{node}</div>
    </>
  );
  const wordmark = <button type="button" aria-label="Play the opening again" onClick={() => setOpening(true)} className="h-11"><W className="text-[26px]">Saitec</W></button>;

  switch (r.k) {
    case "today":
      if (opening) return <Opening name={name} video={e.video} photos={looks.map((l) => l.photos[0]).filter(Boolean)} onDone={() => { setOpening(false); window.scrollTo(0, 0); }} />;
      return page(wordmark, <Today looks={looks} e={e} away={away} shoppedIn={shoppedIn} sizes={sizes} />);
    case "look":
      return page(back({ k: "today" }, "All looks"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />);
    case "checkout":
      if (away) return page(back({ k: "today" }, "All looks"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />);
      return page(back({ k: "look", look: r.look }, "Back"), <Checkout look={looks[r.look]} e={e} day={day} city={here.city} />);
  }
}
