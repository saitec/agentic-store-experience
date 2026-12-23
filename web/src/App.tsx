/* Saitec, in the ShopOS design system (2027 Paper: the ShopOS Design System folder in the ShopOS
   warehouse, and saitec/shopos-wild). One path, each screen one phone tall, each one flat paper:
     the opening (Meta blue: the greeting, then sky: Muse shopping) → the day's film (black)
     → Today (paper, torn into a card wall of three looks) → a look (its own colour) → the receipt (a label).
   Nothing is asked: where he is comes from the phone (its position if the browser shares it, else
   its clock), the sizes from the library. Shake the phone (or tap Tell Muse) to leave a note Muse
   reads on its next run. Parts: ui.tsx. Look: saitec.css. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { host, https, money, timeZone, toLooks, type Look, type Piece, type Place, type RawEdition, type RawLibrary } from "@/model";
import { update, useDay, type Day } from "@/store";
import { Btn, Fit, Hen, Pic, Print } from "@/ui";
import { HEADLINES, Shop } from "@/Shop";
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

const media = (q: string) => { try { return matchMedia(q).matches; } catch { return false; } };
const still = () => media("(prefers-reduced-motion: reduce)");
const touch = () => media("(pointer: coarse)");
const hello = () => { const h = new Date().getHours(); return h < 5 ? "Up late" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening"; };
const fmtDate = (d: string) => { const t = new Date(`${d}T12:00:00`); return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
/* each look keeps one paper colour, on its card and on its own page; neighbours differ */
const PAPER = ["blue", "sky", "periwinkle"];
/* a look's paper, and its words: white on Meta blue, ink on the pale blues */
const onBlue = (i: number) => PAPER[i % PAPER.length] === "blue";
const NAVY = { "--g": "var(--navy)", "--gi": "var(--on-blue)" } as CSSProperties;
const paper = (i: number) => ({ "--g": `var(--${PAPER[i % PAPER.length]})`, ...(onBlue(i) ? { "--gi": "var(--on-blue)" } : {}) }) as CSSProperties;

/* ── lights on and off, kept per device. ShopOS asks it on a slip: "Lights off?" ── */
type Theme = "light" | "dark";
function useTheme(): [Theme, () => void] {
  const [t, setT] = useState<Theme>(() => {
    try { const s = localStorage.getItem("saitec:theme"); if (s === "light" || s === "dark") return s; } catch { /* private mode */ }
    return media("(prefers-color-scheme: dark)") ? "dark" : "light";
  });
  useLayoutEffect(() => { const app = document.getElementById("app"); if (app) app.dataset.theme = t; }, [t]);
  return [t, () => { const n = t === "light" ? "dark" : "light"; setT(n); try { localStorage.setItem("saitec:theme", n); } catch { /* fine */ } }];
}

function Bar({ left, theme, flip, onTell }: { left: ReactNode; theme: Theme; flip: () => void; onTell: () => void }) {
  return (
    <header className="top">
      {left}
      <span className="grow" />
      <Btn pale small className="lights" label={theme === "light" ? "Lights off" : "Lights on"} onClick={flip} />
      <Btn pale small label="Tell Muse" onClick={onTell} />
    </header>
  );
}

/* ── The opening, on every open of the store. No taps needed; a tap moves on early.
   1. Meta blue paper, the words boiling: "Evening, Sai. Muse went shopping." "Here's how today looks."
   2. Muse shopping, on sky paper (Shop.tsx)
   3. the day's video full screen (no video: each look's first photo for 1.5 s)
   then Today. ── */
const TEXT_MS = 3600;
const PHOTO_MS = 1500;
type Beat = "text" | "shop" | "film";
function Opening({ name, video, looks, onDone }: { name: string; video?: string; looks: Look[]; onDone: () => void }) {
  const calm = still();
  const photos = looks.map((l) => l.photos[0]).filter(Boolean);
  const [beat, setBeat] = useState<Beat>("text");
  const [line, setLine] = useState(0);
  const [noVideo, setNoVideo] = useState(!video || calm);
  const [k, setK] = useState(0);
  const [ms, setMs] = useState(12000);
  useEffect(() => {
    if (beat === "text") { const t = setTimeout(() => setBeat("shop"), calm ? 1800 : TEXT_MS); return () => clearTimeout(t); }
    if (beat === "shop") return; /* the picks say when they are done */
    if (noVideo && !photos.length) { onDone(); return; }
    const t = noVideo
      ? setTimeout(() => (k < photos.length - 1 ? setK(k + 1) : onDone()), PHOTO_MS)
      : setTimeout(onDone, ms + 1500); /* a stalled video never strands Sai */
    return () => clearTimeout(t);
  });
  const next = () => (beat === "text" ? setBeat("shop") : beat === "shop" ? setBeat("film") : onDone());
  const skip = <Btn pale small label="Skip" className="skip" onClick={(ev) => { ev.stopPropagation(); onDone(); }} />;

  if (beat === "film") return (
    <div role="dialog" aria-label="Today's video" onClick={next} className="film">
      {!noVideo && video
        ? <video src={video} poster={photos[0]} autoPlay muted playsInline aria-label="Today's video"
            onLoadedMetadata={(ev) => { const d = ev.currentTarget.duration; if (d > 0 && isFinite(d)) setMs(Math.min(d, 20) * 1000); }}
            onEnded={onDone} onError={() => setNoVideo(true)} />
        : <img key={k} src={photos[k]} alt="" draggable={false} className={calm ? "" : "drift"} style={{ animationDuration: `${PHOTO_MS + 400}ms` }} />}
      <span className="film__bar"><span key={`${noVideo}-${ms}`} style={{ animationDuration: `${noVideo ? PHOTO_MS * Math.max(photos.length, 1) : ms}ms` }} /></span>
      {skip}
    </div>
  );
  return (
    <div role="dialog" aria-label="Today's opening" onClick={next} className={`opening opening--${beat}`}>
      <header className="top"><span className="mark">Saitec</span><span className="grow" />{skip}</header>
      {beat === "text"
        ? <main className="opening__main">
            <h1 className="lines"><Fit boil>{`${hello()}, ${name}.`}</Fit><Fit boil>Muse went</Fit><Fit boil strip>shopping.</Fit></h1>
            <p className="slip">Here's how today looks.</p>
            <Hen />
          </main>
        : <main className="opening__main">
            <h1 className="lines"><Fit key={line} boil cap="18svh">{HEADLINES[line]}</Fit></h1>
            <Shop looks={looks} still={calm} onBeat={setLine} onDone={() => setBeat("film")} />
          </main>}
    </div>
  );
}

/* ── Today: paper, torn into a card wall of three looks. One screen. ── */
type Away = { place: Place; shops: boolean } | null;
/* "in Dubai", "on the West Coast" */
const inPlace = (city: string) => `${/coast$/i.test(city) ? "on" : "in"} ${city}`;

function Today({ looks, e, away, city, shoppedIn, sizes }: { looks: Look[]; e: RawEdition; away: Away; city: string; shoppedIn: string; sizes: string }) {
  return (
    <main className="page today">
      <section className="today__head">
        <h1 className="lines"><Fit cap="15svh">Today.</Fit></h1>
        <p className="slip">{city} · {sizes}</p>
      </section>
      <section className="wall torn">
        {away && <p className="slip away">You're {inPlace(away.place.city)}. These are from {shoppedIn}. {away.shops ? `Muse shops ${away.place.city} tomorrow.` : `Muse can't shop ${away.place.city} yet.`}</p>}
        <ol className="three">
          {looks.map((l) => (
            <li key={l.slot}>
              <a className="card" style={paper(l.i)} href={`#look/${l.i}`} aria-label={`${l.word} ${money(e.currency, l.total)}`}>
                <Print src={l.photos[0] ?? l.pieces[0]?.img} alt="" tilt={[-1.2, 1, -0.6][l.i % 3]} />
                <span className="card__t">
                  <b className="lines"><Fit cap="7svh">{l.word}</Fit></b>
                  <span className="price">{money(e.currency, l.total)}{l.off > 0 && <s>{l.was.toLocaleString("en")}</s>}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
        <p className="foot">{shoppedIn} prices, checked {fmtDate(e.date)}. {touch() ? "Shake your phone" : "Tap Tell Muse"} to change anything.</p>
      </section>
    </main>
  );
}

/* swipe through the look's photos, native scroll-snap, one dot per photo */
function Photos({ srcs, alt }: { srcs: string[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!srcs.length) return <span className="pic pic--none" />;
  return (
    <span className="print photos">
      <span className="swipe" onScroll={(ev) => { const s = ev.currentTarget; setI(Math.round(s.scrollLeft / Math.max(1, s.clientWidth))); }}>
        {srcs.map((s, k) => <Pic key={s} srcs={[s]} alt={k ? "" : alt} />)}
      </span>
      {srcs.length > 1 && <span className="dots" aria-hidden="true">{srcs.map((s, k) => <i key={s} className={k === i ? "on" : ""} />)}</span>}
    </span>
  );
}

/* ── A look: its photos, its line, the pieces on a printed label, the price. One screen.
   The box beside a piece leaves it out. ── */
function PieceRow({ p, currency, on, onToggle }: { p: Piece; currency: string; on: boolean; onToggle: () => void }) {
  const url = https(p.url);
  const label = `${p.brand} ${p.name}`;
  return (
    <li className={`piece${on ? "" : " is-out"}`}>
      <span className="piece__pic"><Pic srcs={[p.img]} alt="" /></span>
      <span className="piece__t">
        {url ? <a href={url} target="_blank" rel="noopener noreferrer" title={`On ${host(url)}`}>{label}</a> : <b>{label}</b>}
        <small>{p.size}{p.why && on ? ` · ${p.why}` : ""}</small>
      </span>
      <span className="piece__price">{money(currency, p.price)}</span>
      <button type="button" role="switch" className="tick" aria-checked={on} aria-label={`${on ? "Leave out" : "Put back"} ${label}`} onClick={onToggle} />
    </li>
  );
}

function LookPage({ look, e, day, away }: { look: Look; e: RawEdition; day: Day; away: Away }) {
  const picked = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = picked.reduce((a, p) => a + p.price, 0);
  const toggle = (p: Piece) => update({ skipped: day.skipped.includes(p.id) ? day.skipped.filter((x) => x !== p.id) : [...day.skipped, p.id] });
  return (
    <main className="page lookp" style={paper(look.i)}>
      <div className="lookp__pics"><Photos srcs={look.photos} alt={look.name} /></div>
      <div className="lookp__side torn">
        <h1 className="lines"><Fit cap="11svh">{look.word}</Fit></h1>
        {look.why && <p className="lookp__why">{look.why}</p>}
        <ul className="label pieces">
          {look.pieces.map((p) => <PieceRow key={p.id} p={p} currency={e.currency} on={!day.skipped.includes(p.id)} onToggle={() => toggle(p)} />)}
        </ul>
        <div className="buy">
          <span className="buy__sum">
            <b key={total}>{money(e.currency, total)}</b>
            <small>{picked.length} of {look.pieces.length} pieces</small>
          </span>
          {away
            ? <span className="slip stop">{away.shops ? `Muse shops ${away.place.city} tomorrow.` : `Not shoppable from ${away.place.city}.`}</span>
            : <Btn label={picked.length ? "Buy it" : "Pick one"} disabled={!picked.length} onClick={() => go({ k: "checkout", look: look.i })} />}
        </div>
      </div>
    </main>
  );
}

/* ── The receipt: a printed label, black rules on white. One yes: Muse rechecks, pays, ships,
   and says how it went. ── */
type Box = "todo" | "running" | "done" | "stopped";
const BOXES: Record<"checking" | "bought" | "stopped", Box[]> = { checking: ["running", "todo", "todo"], bought: ["done", "done", "running"], stopped: ["stopped", "todo", "todo"] };
const BOX_WORD: Record<Box, string> = { todo: "Next", running: "Now", done: "Done", stopped: "Stopped" };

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
  const title = !sent ? "Muse buys it." : reply?.status === "bought" ? "Bought." : "Sent to Muse.";
  const state = !sent ? (cancelled ? "Cancelled" : "Needs your yes")
    : reply?.status === "bought" ? "Paid" : reply?.status === "stopped" ? "Stopped" : "Checking";
  return (
    <main className="page receipt">
      <section className="label bill">
        <h1 className="lines"><Fit cap="10svh">{title}</Fit></h1>
        <p className="bill__state"><span className="mark-hl">{state}</span></p>
        <ul className="bill__rows">
          {pieces.map((p) => <li key={p.id}><span>{p.brand} {p.name}, {p.size}</span><b>{money(e.currency, p.price)}</b></li>)}
          <li className="bill__total"><span>Total, {city}</span><b>{money(e.currency, total)}</b></li>
        </ul>
        <ol className="bill__steps">
          {["Rechecks price and stock", `Pays ${money(e.currency, total)}`, `Delivers in ${city}`].map((t, k) => (
            <li key={k} className={`is-${boxes[k]}`}><span>{t}</span><b>{BOX_WORD[boxes[k]]}</b></li>
          ))}
        </ol>
        {reply?.note && <p className="bill__note">{reply.note}</p>}
      </section>
      <div className="acts">
        {sent
          ? <>
              <Btn label={copied ? "Copied" : "Copy for Muse"} onClick={copy} />
              {reply?.status !== "bought" && <Btn pale label="Cancel order" onClick={() => update({ order: { ...sent, status: "cancelled" } })} />}
            </>
          : <Btn label="Yes, buy it" className="wide" disabled={!pieces.length} onClick={approve} />}
      </div>
      <p className="foot">If a price, size or stock moved, Muse asks you first.</p>
    </main>
  );
}

/* ── Tell Muse: shake the phone (or tap the slip), say what to change. A postbox: one box,
   one button. Saved with the day's feedback as notes; Muse reads them on its next run. ── */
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
    setTimeout(onClose, 1400);
  };
  const others = day.notes?.length ?? 0;
  return (
    <div className="overlay" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Tell Muse" className="postbox" onClick={(ev) => ev.stopPropagation()}>
        {sent
          ? <div className="sent"><Hen /><h2 className="lines"><Fit>Muse will fix it.</Fit></h2></div>
          : <>
              <div className="postbox__head">
                <h2 className="lines"><Fit cap="9svh">Tell Muse.</Fit></h2>
                <Btn pale small label="Close" onClick={onClose} />
              </div>
              <p>Muse reads this on its next run{others ? `, with your other ${others}` : ""}.</p>
              <textarea autoFocus value={text} onChange={(ev) => setText(ev.target.value)} rows={4} aria-label="What should change?" placeholder="Less black, more linen." />
              <div className="acts">
                {Speech && <Btn pale label={rec ? "Stop" : "Talk"} onClick={talk} />}
                <Btn label="Send it" disabled={!text.trim()} onClick={send} />
              </div>
            </>}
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

/** An empty or broken page: the hen, one line, one way on. main.tsx uses it too. */
export function Empty({ title, line, onRetry }: { title: string; line: string; onRetry: () => void }) {
  return (
    <main className="empty">
      <h1 className="lines"><Fit cap="14svh">{title}</Fit></h1>
      <p className="slip">{line}</p>
      <Btn label="Try again" onClick={onRetry} />
      <Hen />
    </main>
  );
}

/* ── the store ── */
export default function App({ e, lib }: { e: RawEdition | null; lib: RawLibrary }) {
  const looks = useMemo(() => (e ? toLooks(e) : []), [e]);
  const [theme, flip] = useTheme();
  if (!e || !looks.length) return <Empty title="Still cooking." line="Muse brings today's looks every morning. Not here yet." onRetry={() => location.reload()} />;
  return <Store e={e} lib={lib} looks={looks} theme={theme} flip={flip} />;
}

function Store({ e, lib, looks, theme, flip }: { e: RawEdition; lib: RawLibrary; looks: Look[]; theme: Theme; flip: () => void }) {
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

  const back = (to: Route, label: string) => <a className="crumb" href={to.k === "today" ? "#today" : `#${to.k}/${to.look}`}>{label}</a>;
  /* the bar and the page sit on one sheet of the page's colour, so the way back reads on it */
  const page = (left: ReactNode, node: ReactNode, sheet?: CSSProperties) => (
    <div className="sheet" style={sheet}>
      <Bar left={left} theme={theme} flip={flip} onTell={() => setTelling(true)} />
      <div key={location.hash} className="screen">{node}</div>
      {telling && <Tell day={day} city={here.city} onClose={() => setTelling(false)} />}
    </div>
  );
  const wordmark = <button type="button" className="mark" aria-label="Saitec, play the opening again" onClick={() => setOpening(true)}>Saitec</button>;

  switch (r.k) {
    case "today":
      if (opening) return <Opening name={name} video={e.video} looks={looks} onDone={() => setOpening(false)} />;
      return page(wordmark, <Today looks={looks} e={e} away={away} city={here.city} shoppedIn={shoppedIn} sizes={sizes} />);
    case "look":
      return page(back({ k: "today" }, "Today"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />, paper(r.look));
    case "checkout":
      if (away) return page(back({ k: "today" }, "Today"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />, paper(r.look));
      return page(back({ k: "look", look: r.look }, "The look"), <Checkout look={looks[r.look]} e={e} day={day} city={here.city} />, NAVY);
  }
}
