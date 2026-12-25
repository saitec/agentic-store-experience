/* Saitec: three screens, no intro.
     Today (three looks, big photos) → a look (its photo, its pieces, the price) → the receipt (one yes).
   Nothing is asked: where he is comes from the phone (its position if the browser shares it, else
   its clock), the sizes from the library. Tap Tell Muse (or shake the phone) to leave a note Muse
   reads on its next run. Parts: ui.tsx. Look: saitec.css. */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { host, https, money, timeZone, toLooks, type Look, type Piece, type Place, type RawEdition, type RawLibrary } from "@/model";
import { update, useDay, type Day } from "@/store";
import { Btn, Fit, Hen, Pic } from "@/ui";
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
const hello = () => { const h = new Date().getHours(); return h < 5 ? "Up late" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening"; };
const fmtDate = (d: string) => { const t = new Date(`${d}T12:00:00`); return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
/* each look keeps one paper colour, on its card and on its own page; neighbours differ */
const PAPER = ["blue", "sky", "periwinkle"];
/* "T-shirt" never breaks at its hyphen */
const whole = (t: string) => t.replace(/-/g, "\u2060-\u2060");
/* a look's colour, its words, and its button: white on Meta blue, ink on the pale blues */
const paper = (i: number) => (PAPER[i % PAPER.length] === "blue"
  ? { "--g": "var(--blue)", "--gi": "var(--on-blue)", "--btn": "#ffffff", "--on-btn": "#1c2b33" }
  : { "--g": `var(--${PAPER[i % PAPER.length]})` }) as unknown as CSSProperties;

/* light or dark follows the device */
function useTheme() {
  useLayoutEffect(() => {
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const set = () => { const app = document.getElementById("app"); if (app) app.dataset.theme = dark.matches ? "dark" : "light"; };
    set();
    dark.addEventListener("change", set);
    return () => dark.removeEventListener("change", set);
  }, []);
}

/* ── Today: a greeting and three looks, on one screen ── */
type Away = { place: Place; shops: boolean } | null;
/* "in Dubai", "on the West Coast" */
const inPlace = (city: string) => `${/coast$/i.test(city) ? "on" : "in"} ${city}`;

function Today({ looks, e, name, away, shoppedIn }: { looks: Look[]; e: RawEdition; name: string; away: Away; shoppedIn: string }) {
  return (
    <main className="today">
      <header className="today__head">
        <h1 className="lines"><Fit cap="12svh">{`${hello()}, ${name}.`}</Fit></h1>
        <p>{away
          ? `You're ${inPlace(away.place.city)}. These are from ${shoppedIn}. ${away.shops ? `Muse shops ${away.place.city} tomorrow.` : `Muse can't shop ${away.place.city} yet.`}`
          : `Three looks in your size. ${shoppedIn} prices, checked ${fmtDate(e.date)}.`}</p>
      </header>
      <ol className="three">
        {looks.map((l) => (
          <li key={l.slot}>
            <a className="card" style={paper(l.i)} href={`#look/${l.i}`} aria-label={`${l.word} ${money(e.currency, l.total)}`}>
              <span className="card__pic"><Pic srcs={[l.photos[0] ?? l.pieces[0]?.img]} alt="" /></span>
              <span className="card__t">
                <b className="lines"><Fit cap="6.5svh">{l.word}</Fit></b>
                <span className="price">{money(e.currency, l.total)}{l.off > 0 && <s><span className="vh">was </span>{l.was.toLocaleString("en")}</s>}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </main>
  );
}

/* swipe through the look's photos (native scroll-snap); the dots are buttons too, so a tap
   or a key gets through them without a swipe */
function Photos({ srcs, alt }: { srcs: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const box = useRef<HTMLSpanElement>(null);
  if (!srcs.length) return <span className="pic pic--none" />;
  const to = (k: number) => box.current?.scrollTo({ left: k * box.current.clientWidth, behavior: still() ? "auto" : "smooth" });
  return (
    <span className="photos">
      <span ref={box} className="swipe" onScroll={(ev) => { const s = ev.currentTarget; setI(Math.round(s.scrollLeft / Math.max(1, s.clientWidth))); }}>
        {srcs.map((s, k) => <Pic key={s} srcs={[s]} alt={k ? "" : alt} lazy={k > 0} />)}
      </span>
      {srcs.length > 1 && (
        <span className="dots">
          {srcs.map((s, k) => <button key={s} type="button" className="dot" aria-label={`Photo ${k + 1} of ${srcs.length}`} aria-current={k === i} onClick={() => to(k)} />)}
        </span>
      )}
    </span>
  );
}

/* ── A look: its photos, its line, the pieces, the price. One screen.
   The box beside a piece leaves it out. ── */
function PieceRow({ p, currency, on, onToggle }: { p: Piece; currency: string; on: boolean; onToggle: () => void }) {
  const url = https(p.url);
  const label = `${p.brand} ${p.name}`;
  return (
    <li className={`piece${on ? "" : " is-out"}`}>
      <span className="piece__pic"><Pic srcs={[p.img]} alt="" /></span>
      <span className="piece__t">
        {url ? <a href={url} target="_blank" rel="noopener noreferrer" title={`On ${host(url)}`}>{whole(p.name)}</a> : <b>{whole(p.name)}</b>}
        <small>{p.brand}, {p.size}</small>
      </span>
      <span className="price">{money(currency, p.price)}</span>
      <button type="button" role="switch" className="tick" aria-checked={on} aria-label={`${on ? "Leave out" : "Put back"} ${label}`} onClick={onToggle} />
    </li>
  );
}

function LookPage({ look, e, day, away }: { look: Look; e: RawEdition; day: Day; away: Away }) {
  const picked = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = picked.reduce((a, p) => a + p.price, 0);
  const toggle = (p: Piece) => update({ skipped: day.skipped.includes(p.id) ? day.skipped.filter((x) => x !== p.id) : [...day.skipped, p.id] });
  return (
    <main className="lookp" style={paper(look.i)}>
      <div className="lookp__pics"><Photos srcs={look.photos} alt={look.name} /></div>
      <div className="lookp__side">
        <h1 className="lines"><Fit cap="11svh">{look.word}</Fit></h1>
        {look.why && <p className="lookp__why">{look.why}</p>}
        <ul className="pieces">
          {look.pieces.map((p) => <PieceRow key={p.id} p={p} currency={e.currency} on={!day.skipped.includes(p.id)} onToggle={() => toggle(p)} />)}
        </ul>
        <div className="buy">
          <span className="buy__sum" aria-live="polite">
            <b>{money(e.currency, total)}</b>
            <small>{picked.length} of {look.pieces.length} pieces</small>
          </span>
          {away
            ? <span className="stop">{away.shops ? `Muse shops ${away.place.city} tomorrow.` : `Not shoppable from ${away.place.city}.`}</span>
            : <Btn label={picked.length ? "Buy it" : "Pick one"} disabled={!picked.length} onClick={() => go({ k: "checkout", look: look.i })} />}
        </div>
      </div>
    </main>
  );
}

/* ── The receipt. One yes: Muse rechecks, pays, ships, and says how it went. ── */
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
  const [copied, setCopied] = useState<"" | "yes" | "no">("");
  const note = `Muse, please buy for me in ${city}: ${pieces.map((p) => `${p.brand} ${p.name}, ${p.size}, ${money(e.currency, p.price)} (${p.url})`).join("; ")}. Total ${money(e.currency, total)}. Recheck each price first.`;
  const copy = () => {
    const done = (r: "yes" | "no") => { setCopied(r); setTimeout(() => setCopied(""), 1800); };
    if (!navigator.clipboard) return done("no");
    navigator.clipboard.writeText(note).then(() => done("yes"), () => done("no"));
  };
  const title = !sent ? "Muse buys it." : reply?.status === "bought" ? "Bought." : "Sent to Muse.";
  const state = !sent ? (cancelled ? "Cancelled" : "")
    : reply?.status === "bought" ? "Paid" : reply?.status === "stopped" ? "Stopped" : "Checking";
  return (
    <main className="receipt">
      <h1 className="lines"><Fit cap="11svh">{title}</Fit></h1>
      <p role="status">{!sent && !cancelled ? "Muse rechecks every price, then pays. If anything moved, it asks you first." : <>{state}. {reply?.note ?? (sent && reply?.status !== "bought" ? "If a price, size or stock moved, Muse asks you first." : "")}</>}</p>
      <ul className="rows">
        {pieces.map((p) => <li key={p.id}><span>{whole(p.name)}<small>{p.brand}, {p.size}</small></span><b>{money(e.currency, p.price)}</b></li>)}
        <li className="rows__total"><span>Total, {city}</span><b>{money(e.currency, total)}</b></li>
      </ul>
      {sent && <ol className="rows">
        {["Rechecks price and stock", `Pays ${money(e.currency, total)}`, `Delivers in ${city}`].map((t, k) => (
          <li key={k}><span>{t}</span><b>{BOX_WORD[boxes[k]]}</b></li>
        ))}
      </ol>}
      <div className="acts">
        {sent
          ? <>
              <Btn label={copied === "yes" ? "Copied" : copied === "no" ? "Can't copy here" : "Copy for Muse"} onClick={copy} />
              {reply?.status !== "bought" && <Btn pale label="Cancel order" onClick={() => update({ order: { ...sent, status: "cancelled" } })} />}
            </>
          : <Btn label="Yes, buy it" disabled={!pieces.length} onClick={approve} />}
      </div>
    </main>
  );
}

/* ── Tell Muse: shake the phone (or tap the slip), say what to change. A postbox: one box,
   one button. Saved with the day's feedback as notes; Muse reads them on its next run. ── */
type Rec = { start: () => void; stop: () => void; onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; continuous: boolean; interimResults: boolean; lang: string };
const speech = (): (new () => Rec) | null => (window as unknown as Record<string, new () => Rec>).SpeechRecognition ?? (window as unknown as Record<string, new () => Rec>).webkitSpeechRecognition ?? null;

function Tell({ day, city, onClose }: { day: Day; city: string; onClose: () => void }) {
  /* a draft survives closing the box by mistake, until it is sent */
  const [text, keep] = useState(() => { try { return sessionStorage.getItem("saitec:draft") ?? ""; } catch { return ""; } });
  const setText = (t: string) => { keep(t); try { if (t) sessionStorage.setItem("saitec:draft", t); else sessionStorage.removeItem("saitec:draft"); } catch { /* private mode */ } };
  const [sent, setSent] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [rec, setRec] = useState<Rec | null>(null);
  const base = useRef("");
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  /* focus: into the box on open (the text box), kept inside while open, back where it was on close */
  /* who opened the box, noted while rendering, before the text box takes focus */
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null));
  useEffect(() => {
    const key = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") { close.current(); return; }
      if (ev.key !== "Tab" || !box.current) return;
      const all = [...box.current.querySelectorAll<HTMLElement>("button:not([disabled]), textarea")];
      if (!all.length) return;
      const [first, last] = [all[0], all[all.length - 1]];
      if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
      else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
    };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); if (opener?.isConnected) opener.focus({ preventScroll: true }); };
  }, [opener]);
  useEffect(() => () => rec?.stop(), [rec]);
  const Speech = speech();
  const talk = () => {
    if (rec) { rec.stop(); setRec(null); return; }
    if (!Speech) return;
    const r = new Speech();
    r.continuous = true; r.interimResults = true; r.lang = navigator.language || "en";
    base.current = text ? `${text} ` : "";
    r.onresult = (ev) => setText(base.current + Array.from(ev.results).map((x) => x[0].transcript).join(""));
    r.onend = () => setRec(null);
    r.start(); setRec(r); setNudge(false);
  };
  /* Send stays live: an empty note says what is missing, next to the box */
  const send = () => {
    const t = text.trim();
    if (!t) { setNudge(true); field.current?.focus(); return; }
    update({ notes: [...(day.notes ?? []), { at: new Date().toISOString(), screen: location.hash || "#today", text: t, city }] });
    rec?.stop();
    setText("");
    setSent(true);
    setTimeout(() => close.current(), 1400);
  };
  const others = day.notes?.length ?? 0;
  return (
    <div className="overlay" onClick={onClose}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="tell-h" className="postbox" onClick={(ev) => ev.stopPropagation()}>
        {sent
          ? <div className="sent" role="status"><Hen /><h2 id="tell-h" className="lines"><Fit>Muse will fix it.</Fit></h2></div>
          : <>
              <div className="postbox__head">
                <h2 id="tell-h" className="lines"><Fit cap="9svh">Tell Muse.</Fit></h2>
                <Btn pale label="Close" onClick={onClose} />
              </div>
              <label htmlFor="tell-text">What should change? Muse reads it on its next run{others ? `, with your other ${others}` : ""}.</label>
              <textarea id="tell-text" ref={field} autoFocus value={text} rows={4} placeholder="Less black, more linen."
                aria-invalid={nudge || undefined} aria-describedby={nudge ? "tell-nudge" : undefined}
                onChange={(ev) => { setText(ev.target.value); setNudge(false); }} />
              {nudge && <p id="tell-nudge" className="nudge" role="alert">Write a line first{Speech ? ", or tap Talk" : ""}.</p>}
              <div className="acts">
                {Speech && <Btn pale label={rec ? "Stop" : "Talk"} onClick={talk} />}
                <Btn label="Send it" onClick={send} />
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
  useTheme();
  if (!e || !looks.length) return <Empty title="Still cooking." line="Muse brings today's looks every morning. Not here yet." onRetry={() => location.reload()} />;
  return <Store e={e} lib={lib} looks={looks} />;
}

function Store({ e, lib, looks }: { e: RawEdition; lib: RawLibrary; looks: Look[] }) {
  const day = useDay();
  const r = useRoute(looks.length);
  const [telling, setTelling] = useState(false);
  useShake(() => setTelling(true));
  const name = lib.profile?.name ?? "Sai";
  const sizes = (lib.profile?.sizes ?? []).map((s) => s.value).join(" · ") || "M · 30 · UK 9";

  /* the looks were shopped in the edition's currency's country; he may be anywhere */
  const shopCountry = countryOfCurrency(e.currency);
  const shoppedIn = CITIES.find((c) => c.country === shopCountry && c.zones)?.city ?? COUNTRIES[shopCountry as keyof typeof COUNTRIES]?.name ?? e.currency;
  const here = usePlace(true);
  const away: Away = here.country !== shopCountry ? { place: here, shops: !!here.country } : null;
  /* saved with the day's feedback, so Muse shops where he is next */
  useEffect(() => {
    const c = day.context;
    if (!c || c.city !== here.city || c.country !== here.country || c.how !== here.how) update({ context: { ...here, sizes, at: Date.now() } });
    const reshop = away?.shops ? here.country : null;
    if (day.reshop !== reshop) update({ reshop });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [here.city, here.country, here.how]);

  /* after a move, a screen reader starts at the new screen's headline */
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) { moved.current = true; return; }
    const id = requestAnimationFrame(() => { const h = document.querySelector<HTMLElement>("#app .screen h1"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } });
    return () => cancelAnimationFrame(id);
  }, [r.k, r.k === "today" ? -1 : r.look]);

  const back = (to: Route, label: string) => <a className="crumb" href={to.k === "today" ? "#today" : `#${to.k}/${to.look}`}>{label}</a>;
  const page = (left: ReactNode, node: ReactNode) => (
    <>
      <div key={location.hash} className="screen">
        <nav className="top" aria-label="Store">{left}<Btn pale label="Tell Muse" onClick={() => setTelling(true)} /></nav>
        {node}
      </div>
      {telling && <Tell day={day} city={here.city} onClose={() => setTelling(false)} />}
    </>
  );
  const wordmark = <a className="mark" href="#today">Saitec</a>;

  switch (r.k) {
    case "today":
      return page(wordmark, <Today looks={looks} e={e} name={name} away={away} shoppedIn={shoppedIn} />);
    case "look":
      return page(back({ k: "today" }, "Today"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />);
    case "checkout":
      if (away) return page(back({ k: "today" }, "Today"), <LookPage look={looks[r.look]} e={e} day={day} away={away} />);
      return page(back({ k: "look", look: r.look }, "The look"), <Checkout look={looks[r.look]} e={e} day={day} city={here.city} />);
  }
}
