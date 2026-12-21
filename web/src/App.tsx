/* Saitec v6, the zine. One path: Today → Story → Look → Checkout. No onboarding:
   the city comes from the timezone and the sizes from the library, saved on the
   first open without a single tap. #setup is the city picker behind the 📍 chip.
   Diagram: docs/diagrams/state-machine.svg. Look: docs/design-review.md. */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  MARKETS, host, https, localTime, marketForCurrency, marketForZone, money, timeZone, toLooks,
  type Look, type Market, type Piece, type RawEdition, type RawLibrary,
} from "@/model";
import { update, useDay, type Day, type StepState } from "@/store";
import { Paper, Pill, Scribble, Slab, W, tilt } from "@/zine";

/* ── routes ─────────────────────────────────────────────── */
type Route = { k: "today" } | { k: "story"; look: number } | { k: "look"; look: number } | { k: "checkout"; look: number };

const parse = (h: string, n: number): Route | null => {
  const [k, a] = h.replace(/^#/, "").split("/");
  const look = Number(a);
  const ok = Number.isInteger(look) && look >= 0 && look < n;
  switch (k) {
    /* setup and elsewhere were screens before v6; nothing is asked now, so both open Today */
    case "today": case "elsewhere": case "setup": return { k: "today" };
    case "story": case "look": case "checkout": return ok ? { k, look } : null;
    default: return null;
  }
};
const hashOf = (r: Route) => ("look" in r ? `#${r.k}/${r.look}` : `#${r.k}`);
const go = (r: Route) => { location.hash = hashOf(r); };

function useRoute(n: number): Route {
  const get = () => parse(location.hash, n) ?? { k: "today" as const };
  const [r, setR] = useState<Route>(get);
  useEffect(() => {
    const on = () => { setR(get()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return r;
}

/* ── words ── one big line per look, said the way Sai would say it */
const WORD: Record<string, (l: Look) => string> = {
  discounts: (l) => (l.off >= 10 ? `${l.off}% off.` : "Steal."),
  drops: () => "Just dropped.",
  gaps: () => "New for you.",
  personal: () => "So you.",
};
const wordOf = (l: Look) => (WORD[l.slot] ?? (() => l.name))(l);
const hello = () => { const h = new Date().getHours(); return h < 5 ? "Up late" : h < 12 ? "Morning" : h < 17 ? "Afternoon" : "Evening"; };
const COUNT = ["No looks", "One look", "Two looks", "Three looks", "Four looks", "Five looks"];

/* ── shared bits ────────────────────────────────────────── */
function Pic({ srcs, alt, className = "", fit = "cover" }: { srcs: string[]; alt: string; className?: string; fit?: "cover" | "contain" }) {
  const [i, setI] = useState(0);
  if (i >= srcs.length) return <span className={`${className} block bg-neutral-200`} aria-label={alt} />;
  return (
    <img src={srcs[i]} alt={alt} draggable={false} decoding="async" onError={() => setI(i + 1)}
      className={`${className} ${fit === "cover" ? "object-cover" : "object-contain"}`} />
  );
}

function Bar({ city, date, left }: { city: string; date: string; left?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-3 px-4 sm:px-8">
        {left ?? <W className="text-[26px]">Saitec</W>}
        <span className="mono hidden pt-1 text-[13px] min-[360px]:inline">{date}</span>
        <span className="flex-1" />
        <span aria-label={`You're in ${city}`} className="mono flex h-10 items-center gap-1 rounded-full border-2 border-black bg-white px-3 text-[13px]">
          <span aria-hidden>📍</span>{city}
        </span>
      </div>
    </header>
  );
}

/* little product clippings, fanned like they were stuck down by hand */
function Clippings({ pieces, size = 64, seed = 0, className = "" }: { pieces: Piece[]; size?: number; seed?: number; className?: string }) {
  return (
    <span className={`flex ${className}`}>
      {pieces.map((p, k) => (
        <span key={p.id} className={`block ${k ? "-ml-3" : ""}`} style={{ width: size, height: size }}>
          <Paper seed={seed + k + 3} cut="scissor" pad={3} rot={tilt(seed + k + 3, 8)} className="size-full" inner="size-full">
            <Pic srcs={[p.img]} alt="" className="size-full object-[50%_30%]" />
          </Paper>
        </span>
      ))}
    </span>
  );
}

/* ── Opening: Muse's experience, every time the store opens. No taps needed.
   1. boiling text: the greeting, "Muse went shopping.", "Here's how today looks."
   2. the day's video, full screen (a look's `video`; without one, the looks' photos)
   3. the three outfits (Today). A tap moves on early; Skip jumps to the looks. ── */
const TEXT_MS = 3600;
const PHOTO_MS = 1500;
function Opening({ name, looks, onDone }: { name: string; looks: Look[]; onDone: () => void }) {
  const film = looks.find((l) => l.video);
  const photos = looks.map((l) => l.cover[0]).filter((s): s is string => !!s);
  const calm = still();
  const [beat, setBeat] = useState<"text" | "film">("text");
  const [noVideo, setNoVideo] = useState(!film?.video || calm);
  const [k, setK] = useState(0);
  const [ms, setMs] = useState(12000);
  const next = () => (beat === "text" ? setBeat("film") : onDone());
  useEffect(() => {
    if (beat === "text") { const t = setTimeout(() => setBeat("film"), calm ? 1800 : TEXT_MS); return () => clearTimeout(t); }
    if (noVideo) {
      if (!photos.length) { onDone(); return; }
      const t = setTimeout(() => (k < photos.length - 1 ? setK(k + 1) : onDone()), PHOTO_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(onDone, ms + 1500); /* a stalled video never strands Sai */
    return () => clearTimeout(t);
  });
  const lines: [string, string, boolean][] = [
    [`${hello()}, ${name}.`, "text-[76px] sm:text-[150px]", true],
    ["Muse went shopping.", "mt-6 text-[40px] sm:text-[72px]", false],
    ["Here's how today looks.", "mt-4 text-[40px] sm:text-[72px]", false],
  ];
  const skip = (
    <button type="button" onClick={(ev) => { ev.stopPropagation(); onDone(); }}
      className="wig absolute top-[max(16px,env(safe-area-inset-top))] right-4 z-10 h-10 rounded-full border-2 border-black bg-white px-4 text-[18px] text-black active:scale-95">Skip {"->"}</button>
  );
  if (beat === "text") return (
    <div role="dialog" aria-label="Today's opening" onClick={next} className="fixed inset-0 z-50 flex flex-col justify-center overflow-hidden bg-white px-6 sm:px-16">
      {skip}
      {lines.map(([t, cls, boil], i) => (
        <W key={i} as={i ? "p" : "h1"} boil={boil} className={cls}
          style={{ animation: `stick 560ms var(--ease-back) ${i * 750}ms both`, ["--from" as string]: `${i % 2 ? -5 : 5}deg` }}>
          {i === 2 ? <span className="hl">{t}</span> : t}
        </W>
      ))}
    </div>
  );
  return (
    <div role="dialog" aria-label="Today's video" onClick={next} className="fixed inset-0 z-50 flex justify-center bg-black">
      <div className="relative h-full w-full sm:aspect-[9/16] sm:w-auto">
        {!noVideo && film?.video
          ? <video src={film.video} poster={film.cover[0]} autoPlay muted playsInline aria-label={`${film.name}, today's video`}
              onLoadedMetadata={(ev) => { const d = ev.currentTarget.duration; if (d > 0 && isFinite(d)) setMs(Math.min(d, 20) * 1000); }}
              onEnded={onDone} onError={() => setNoVideo(true)}
              className="absolute inset-0 size-full object-cover" style={{ animation: "fade-in 300ms ease-out both" }} />
          : <img key={k} src={photos[k]} alt="" draggable={false}
              className="absolute inset-0 size-full object-cover object-[50%_20%]"
              style={{ animation: calm ? undefined : `fade-in 260ms ease-out both, drift ${PHOTO_MS + 400}ms linear both` }} />}
        <div className="absolute inset-x-0 top-0 flex gap-1.5 px-4 pt-[max(8px,env(safe-area-inset-top))]">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/35">
            <span className="block h-full origin-left rounded-full bg-white"
              style={{ animation: `story-fill ${noVideo ? PHOTO_MS * Math.max(photos.length, 1) : ms}ms linear both` }} key={`${noVideo}-${ms}`} />
          </span>
        </div>
        {skip}
        <span className="absolute bottom-[max(24px,env(safe-area-inset-bottom))] left-4">
          <Pill rot={-4} className="text-[24px]">{noVideo ? `Look ${k + 1}` : "Today, on you"}</Pill>
        </span>
      </div>
    </div>
  );
}

/* ── Today: three looks, no questions ── */
function Today({ looks, e, name, portrait, away, shoppedIn, sizes, onReplay }: {
  looks: Look[]; e: RawEdition; name: string; portrait: string[]; away: Market | null; shoppedIn: string; sizes: string; onReplay: () => void;
}) {
  return (
    <main className="mx-auto max-w-[1080px] px-4 pt-6 pb-20 sm:px-8 sm:pt-12">
      <section className="relative min-h-[200px] pr-[104px] sm:pr-[200px]">
        <W as="h1" boil className="text-[52px] sm:text-[112px]">Here's how today looks.</W>
        <span className="absolute top-1 right-0 w-[96px] sm:w-[176px]" style={{ animation: "stick 600ms var(--ease-back) 120ms both", ["--from" as string]: "-10deg" }}>
          <Paper seed={4} cut="none" pad={5} rot={5} tape className="jig">
            <Pic srcs={portrait} alt={name} className="aspect-[3/4] w-full object-[50%_20%]" />
          </Paper>
        </span>
      </section>
      <div className="relative mt-6 flex items-center gap-1">
        <W className="text-[26px] sm:text-[34px]"><span className="hl">{COUNT[looks.length] ?? `${looks.length} looks`}. All on you.</span><span className="text-mark">*</span></W>
        <span className="relative block h-9 w-12 shrink-0 translate-y-3 rotate-[40deg]"><Scribble kind="arrow" seed={2} width={3} className="absolute inset-0 size-full" /></span>
      </div>
      <p className="foot mt-3 max-w-[78%] sm:max-w-[480px]">*shopped in {shoppedIn}, prices checked {fmtDate(e.date)} on the shops' own pages. Your sizes: {sizes}.</p>
      <button type="button" onClick={onReplay} className="mono mt-3 inline-flex h-8 items-center text-[12px] underline decoration-2 underline-offset-4">play the opening again</button>

      {away && (
        <div className="mt-10 max-w-[520px]" style={{ animation: "stick 520ms var(--ease-back) 300ms both" }}>
          <Paper seed={9} cut="torn" rot={-1.5} tape pad={20} color="var(--hl)">
            <W as="p" className="text-[30px]">You're in {away.city}.</W>
            <W as="p" className="mt-2 text-[20px] leading-[1.05]">These were shopped in {shoppedIn}. Muse shops {away.city} tomorrow.</W>
          </Paper>
        </div>
      )}

      <ol className="mt-14 grid grid-cols-1 gap-16 sm:grid-cols-3 sm:gap-8">
        {looks.map((l) => (
          <li key={l.slot} style={{ animation: `stick 600ms var(--ease-back) ${260 + l.i * 140}ms both`, ["--from" as string]: `${l.i % 2 ? -7 : 7}deg` }}>
            <button type="button" onClick={() => go({ k: "story", look: l.i })} aria-label={`${wordOf(l)} ${l.name}, ${money(e.currency, l.total)}. Open`}
              className="group relative block w-full text-left transition-transform duration-200 active:scale-[0.98]">
              <Paper seed={l.i + 11} cut="scissor" rot={[-1.6, 1.4, -1][l.i % 3]} tape pad={8}>
                <span className="relative block aspect-[4/5] overflow-hidden bg-neutral-200">
                  {l.video && !still()
                    ? <video src={l.video} poster={l.cover[0]} autoPlay muted loop playsInline aria-hidden
                        className="size-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.04]" />
                    : <Pic srcs={l.cover} alt="" className="size-full object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.04]" />}
                  <span className="absolute top-3 left-3"><Pill rot={-4} className="text-[18px]">Look {l.i + 1}</Pill></span>
                  <span className="absolute inset-x-3 bottom-4">
                    <W className="text-[56px] leading-[1.08] text-white sm:text-[42px]"><span className="bars">{wordOf(l)}</span></W>
                  </span>
                </span>
              </Paper>
              <span className="absolute -top-5 -right-2 w-auto">
                <Paper seed={l.i + 40} cut="scissor" rot={7} pad={10}>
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

      <footer className="mt-28 flex flex-col items-center text-center">
        <W as="p" className="text-[48px]">That's it.</W>
        <W as="p" className="mt-2 text-[24px]">New looks tomorrow morning.</W>
        <span className="mt-2 block h-5 w-56"><Scribble kind="under" seed={5} width={3} className="size-full" /></span>
      </footer>
    </main>
  );
}

/* ── Story: full bleed, tap through, swipe up for the pieces ── */
const STORY_MS = 5000;
const stop = { onPointerDown: (ev: React.PointerEvent) => ev.stopPropagation(), onPointerUp: (ev: React.PointerEvent) => ev.stopPropagation() };
function Story({ look }: { look: Look }) {
  const [shots, setShots] = useState(look.shots);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ms, setMs] = useState(STORY_MS);
  const startY = useRef<number | null>(null);
  const vid = useRef<HTMLVideoElement | null>(null);
  const toLook = () => go({ k: "look", look: look.i });
  const next = () => (i < shots.length - 1 ? setI(i + 1) : toLook());
  const prev = () => setI(Math.max(0, i - 1));
  const isVideo = !!shots[Math.min(i, shots.length - 1)]?.video;
  useEffect(() => { setMs(STORY_MS); }, [i]);
  useEffect(() => {
    if (isVideo) {
      if (paused) { vid.current?.pause(); return; }
      vid.current?.play().catch(() => {});
      const t = setTimeout(next, ms + 1500); /* a stalled video never strands Sai */
      return () => clearTimeout(t);
    }
    if (paused || !shots.length) return;
    const t = setTimeout(next, STORY_MS);
    return () => clearTimeout(t);
  });
  useEffect(() => {
    const k = (ev: KeyboardEvent) => {
      if (ev.key === "ArrowRight") next(); else if (ev.key === "ArrowLeft") prev();
      else if (ev.key === "ArrowUp" || ev.key === "Enter") toLook(); else if (ev.key === "Escape") go({ k: "today" });
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });
  useEffect(() => { shots.forEach((s) => { const im = new Image(); im.src = s.src; }); }, [shots]);
  if (!shots.length) { toLook(); return null; }
  const shot = shots[Math.min(i, shots.length - 1)];
  return (
    <div className="fixed inset-0 z-50 flex justify-center bg-black" role="dialog" aria-label={`${look.name}, photo ${i + 1} of ${shots.length}`}>
      <div className="relative h-full w-full sm:aspect-[9/16] sm:w-auto"
        onPointerDown={(ev) => { startY.current = ev.clientY; setPaused(true); }}
        onPointerUp={(ev) => {
          setPaused(false);
          const dy = startY.current == null ? 0 : startY.current - ev.clientY;
          startY.current = null;
          if (dy > 60) return toLook();
          if (Math.abs(dy) > 10) return;
          const r = (ev.currentTarget as HTMLElement).getBoundingClientRect();
          if (ev.clientX - r.left < r.width / 3) prev(); else next();
        }}
        onPointerCancel={() => { setPaused(false); startY.current = null; }}>
        {shot.video
          ? <video key={shot.video} ref={vid} src={shot.video} poster={shot.src || undefined} autoPlay muted playsInline aria-label={look.name}
              onLoadedMetadata={(ev) => { const d = ev.currentTarget.duration; if (d > 0 && isFinite(d)) setMs(Math.min(d, 20) * 1000); }}
              onEnded={next} onError={() => setShots((s) => s.filter((x) => x !== shot))}
              className="absolute inset-0 size-full object-cover" style={{ animation: "fade-in 260ms ease-out both" }} />
          : <img key={shot.src} src={shot.src} alt={shot.caption || look.name} draggable={false}
              onError={() => setShots((s) => s.filter((x) => x !== shot))}
              className="absolute inset-0 size-full object-cover" style={{ animation: "fade-in 260ms ease-out both" }} />}
        <div className="absolute inset-x-0 top-0 flex gap-1.5 px-4 pt-[max(14px,env(safe-area-inset-top))]">
          {shots.map((_, k) => (
            <span key={k} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/35">
              <span className="block h-full origin-left rounded-full bg-white"
                style={k < i ? undefined : k === i
                  ? { animation: `story-fill ${ms}ms linear both`, animationPlayState: paused ? "paused" : "running" }
                  : { transform: "scaleX(0)" }} />
            </span>
          ))}
        </div>
        <div className="absolute inset-x-4 top-[max(36px,calc(env(safe-area-inset-top)+26px))] flex items-start justify-between">
          <Pill rot={-4} className="text-[22px]">{wordOf(look)}</Pill>
          <button type="button" aria-label="Close" {...stop} onClick={() => go({ k: "today" })}
            className="wig flex size-11 items-center justify-center rounded-full border-2 border-black bg-white pt-0.5 text-[24px] text-black active:scale-90">X</button>
        </div>
        <div className="absolute inset-x-4 bottom-[max(18px,env(safe-area-inset-bottom))] flex items-end justify-between gap-4">
          {shot.caption ? <W className="max-w-[48%] text-[17px] leading-[1.3] text-white"><span className="bars">{shot.caption}</span></W> : <span />}
          <span {...stop}><Slab tone="white" rot={-2} size="h-12 px-5 text-[22px]" onClick={toLook}>See the pieces</Slab></span>
        </div>
      </div>
    </div>
  );
}

/* ── Look: the pieces. Tap one to cross it out ── */
function PieceRow({ p, k, currency, on, onToggle }: { p: Piece; k: number; currency: string; on: boolean; onToggle: () => void }) {
  const url = https(p.url);
  const reason = p.reasons?.[0] ?? p.why;
  return (
    <li style={{ animation: `stick 520ms var(--ease-back) ${120 + k * 90}ms both`, ["--from" as string]: `${k % 2 ? -5 : 5}deg` }}>
      <button type="button" onClick={onToggle} aria-pressed={on} aria-label={`${on ? "Leave out" : "Put back"} ${p.brand} ${p.name}`}
        className="flex w-full items-start gap-4 text-left">
        <span className="relative block size-[96px] shrink-0">
          <span className={`block size-full transition-opacity duration-200 ${on ? "" : "opacity-50"}`}>
            <Paper seed={k + 61} cut="scissor" pad={4} rot={tilt(k + 61, 5)} className="size-full" inner="size-full">
              <Pic srcs={[p.img]} alt={p.name} className="size-full object-[50%_30%]" />
            </Paper>
          </span>
          {!on && <Scribble key="x" kind="x" seed={k + 3} color="var(--mark)" width={6} draw className="absolute -inset-2 size-[calc(100%+16px)]" />}
        </span>
        <span className={`min-w-0 flex-1 pt-1 transition-opacity duration-200 ${on ? "" : "opacity-50"}`}>
          <span className="mono block text-[12px]">{p.brand}</span>
          <span className={`helv mt-0.5 line-clamp-2 block text-[15px] leading-[1.2] ${on ? "" : "strike"}`}>{p.name}</span>
          <span className="mono mt-1 block text-[12px]">{p.size}</span>
          {reason && on && <span className="helv mt-2 block text-[13px] leading-[1.35]"><span className="hl">{reason}</span></span>}
        </span>
        <span className="flex shrink-0 flex-col items-end pt-1">
          <W className={`text-[26px] ${on ? "" : "strike"}`}>{money(currency, p.price)}</W>
          {p.was && p.was > p.price ? <W className="strike mt-1 text-[15px] text-black/55">{p.was}</W> : null}
        </span>
      </button>
      {url && <a href={url} target="_blank" rel="noopener noreferrer" className="mono mt-2 ml-[112px] inline-flex h-8 items-center text-[12px] underline decoration-2 underline-offset-4 hover:bg-[var(--sel)]">see it on {host(url)} ↗</a>}
    </li>
  );
}

function LookPage({ look, e, day, away, n }: { look: Look; e: RawEdition; day: Day; away: Market | null; n: number }) {
  const picked = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = picked.reduce((a, p) => a + p.price, 0);
  const toggle = (p: Piece) => update({ skipped: day.skipped.includes(p.id) ? day.skipped.filter((x) => x !== p.id) : [...day.skipped, p.id] });
  const hero = [look.shots[1]?.src, look.shots[0]?.src, ...look.cover].filter((s): s is string => !!s);
  return (
    <main className="mx-auto max-w-[1080px] px-4 pt-4 pb-40 sm:px-8 sm:pt-8 sm:pb-20">
      <div className="grid grid-cols-1 gap-10 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:gap-14">
        <div className="relative self-start sm:sticky sm:top-20">
          <button type="button" onClick={() => go({ k: "story", look: look.i })} aria-label="Play the photos" className="block w-full">
            <Paper seed={look.i + 21} cut="torn" rot={-2} tape pad={8}>
              <Pic srcs={hero} alt={look.name} className="aspect-[3/4] w-full object-[50%_25%]" />
            </Paper>
          </button>
          <span className="pointer-events-none absolute right-4 -bottom-4"><Pill tone="yellow" rot={5} className="text-[18px]">Tap to play</Pill></span>
        </div>
        <section className="flex min-w-0 flex-col">
          <span className="mono text-[13px] sm:mt-4">look {look.i + 1} of {n} · {look.name}</span>
          <W as="h1" boil className="mt-3 text-[64px] sm:text-[96px]">{wordOf(look)}</W>
          {look.why && <W as="p" className="mt-4 text-[24px] leading-[1.08]"><span className="hl">{look.why}</span></W>}
          <div className="mt-10 flex items-baseline justify-between gap-4">
            <W as="h2" className="text-[32px]">The pieces</W>
            <span className="mono text-[12px]">tap one to cross it out</span>
          </div>
          <ul className="mt-6 flex flex-col gap-7">
            {look.pieces.map((p, k) => <PieceRow key={p.id} p={p} k={k} currency={e.currency} on={!day.skipped.includes(p.id)} onToggle={() => toggle(p)} />)}
          </ul>
          <div className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-black bg-white px-4 pt-3 pb-[max(14px,env(safe-area-inset-bottom))] sm:static sm:mt-12 sm:border-0 sm:p-0">
            <div className="mx-auto flex max-w-[1080px] items-center gap-4">
              <span className="flex-1">
                <W key={total} className="block whitespace-nowrap text-[36px]" style={{ animation: "pop 280ms var(--ease-out-strong) both" }}>{money(e.currency, total)}</W>
                <span className="mono text-[12px]">{picked.length} of {look.pieces.length} pieces{look.off > 0 && picked.length === look.pieces.length ? ` · ${look.off}% off` : ""}</span>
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

/* ── Checkout: a receipt, one yes. Muse rechecks, pays, ships ── */
const LOCAL_DONE: StepState[] = ["done", "done", "waiting", "todo", "todo"];
const NOTE: Record<StepState, string> = { todo: "", running: "on it", done: "done", waiting: "with muse", stopped: "stopped", skipped: "skipped" };

function StepRow({ title, s, k }: { title: string; s: StepState; k: number }) {
  return (
    <li className="flex min-h-10 items-center gap-3">
      <span className="relative block size-7 shrink-0">
        <Scribble kind="box" seed={k + 1} width={2.5} className="absolute inset-0 size-full" />
        {s === "done" && <Scribble key="done" kind="check" seed={k + 9} width={4.5} draw className="absolute -inset-1.5 size-[calc(100%+12px)]" />}
        {s === "stopped" && <Scribble key="stop" kind="x" seed={k + 9} width={4} color="var(--mark)" draw className="absolute -inset-1 size-[calc(100%+8px)]" />}
        {(s === "running" || s === "waiting") && <W boil className="absolute inset-0 flex items-center justify-center pt-1 text-[20px]">{s === "running" ? "..." : "~"}</W>}
      </span>
      <span className={`helv flex-1 text-[15px] leading-tight ${s === "skipped" ? "strike" : ""}`}>{title}</span>
      {NOTE[s] && <span className={`mono text-[12px] ${s === "waiting" ? "hl" : ""}`}>{NOTE[s]}</span>}
    </li>
  );
}

function Checkout({ look, e, day }: { look: Look; e: RawEdition; day: Day }) {
  const pieces = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = pieces.reduce((a, p) => a + p.price, 0);
  const city = day.context?.city ?? marketForCurrency(e.currency)?.city ?? "";
  const shops = [...new Set(pieces.map((p) => host(p.url)).filter(Boolean))];
  const mine = day.order && day.order.look === look.slot && day.order.status === "sent" ? day.order : null;
  const cancelled = !mine && day.order?.look === look.slot && day.order.status === "cancelled";
  const [local, setLocal] = useState<StepState[] | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const states: StepState[] = mine ? (mine.steps ?? local ?? LOCAL_DONE) : ["todo", "todo", "todo", "todo", "todo"];
  const titles = [
    `Shop in ${city}`,
    "Send the order to Muse",
    `Recheck price, size, stock · ${shops.length} ${shops.length === 1 ? "shop" : "shops"}`,
    `Pay ${money(e.currency, total)}`,
    `Deliver to ${city}`,
  ];
  const approve = () => {
    update({
      order: {
        look: look.slot, currency: e.currency, total, city, tz: timeZone(), localTime: localTime(),
        pieces: pieces.map((p) => ({ brand: p.brand, name: p.name, size: p.size, price: p.price, url: p.url })),
        approvedAt: new Date().toISOString(), status: "sent",
      },
    });
    setLocal(["running", "todo", "todo", "todo", "todo"]);
    timers.current.push(window.setTimeout(() => setLocal(["done", "running", "todo", "todo", "todo"]), 700));
    timers.current.push(window.setTimeout(() => setLocal(LOCAL_DONE), 1600));
  };
  const [copied, setCopied] = useState(false);
  const note = `Muse, please buy for me in ${city}: ` + pieces.map((p) => `${p.brand} ${p.name}, ${p.size}, ${money(e.currency, p.price)} (${p.url})`).join("; ") + `. Total ${money(e.currency, total)}. Recheck each price first.`;
  const copy = () => navigator.clipboard?.writeText(note).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  return (
    <main className="mx-auto flex max-w-[560px] flex-col px-4 pt-6 pb-20 sm:pt-12">
      <W as="h1" boil className="text-[64px] sm:text-[88px]">{mine ? "Sent." : "Muse buys it."}</W>
      <W as="p" className="mt-3 text-[26px]">{mine ? "Muse is on it." : "You just say yes."}</W>
      <Clippings pieces={pieces} size={84} seed={look.i * 7 + 2} className="mt-10 pl-2" />
      <div className="relative mt-10">
        <Paper seed={99} cut="receipt" rot={-1} pad={22}>
          <div className="mono text-[13px]">
            <div className="flex justify-between"><span>muse · checkout</span><span>{city}</span></div>
            <div className="mt-1 flex justify-between text-black/60"><span>{look.name}</span><span>{localTime()}</span></div>
            <div className="my-3 border-t-2 border-dashed border-black/40" />
            <ul className="flex flex-col gap-1.5">
              {pieces.map((p) => (
                <li key={p.id} className="flex gap-3"><span className="min-w-0 flex-1 truncate">{p.brand} {p.name}</span><span className="tabular-nums">{p.price}</span></li>
              ))}
            </ul>
            <div className="my-3 border-t-2 border-dashed border-black/40" />
            <div className="flex items-baseline justify-between"><span>total</span><W className="text-[34px]"><span className="hl">{money(e.currency, total)}</span></W></div>
            <div className="my-3 border-t-2 border-dashed border-black/40" />
            <ol className="flex flex-col">{titles.map((t, k) => <StepRow key={k} k={k} title={t} s={states[k] ?? "todo"} />)}</ol>
          </div>
        </Paper>
        {mine && <span className="pointer-events-none absolute top-6 right-2" style={{ animation: "slap 420ms var(--ease-out-strong) both" }}>
          <Pill rot={-9} className="border-[3px] px-5 text-[44px]">Sent</Pill>
        </span>}
      </div>
      {mine
        ? <div className="mt-10 flex flex-wrap items-center gap-6">
            <Slab tone="white" rot={1} size="h-12 px-5 text-[20px]" onClick={copy}>{copied ? "Copied" : "Copy for Muse chat"}</Slab>
            <button type="button" className="mono h-10 text-[13px] underline decoration-2 underline-offset-4" onClick={() => update({ order: { ...mine, status: "cancelled" } })}>cancel the order</button>
          </div>
        : <>
            {cancelled && <p className="mono mt-8 text-[13px]"><span className="hl">cancelled. nothing was bought.</span></p>}
            <Slab className="mt-10 w-full" size="h-16 px-6 text-[34px]" disabled={!pieces.length} onClick={approve}>Yes, buy it</Slab>
          </>}
      <p className="foot mt-12">*Muse rechecks every price before paying. If one moved, Muse asks you first.</p>
    </main>
  );
}

function Cooking() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-6 px-4">
      <span className="text-[64px]" aria-hidden>🍳</span>
      <W as="h1" boil className="text-[72px]">Still cooking.</W>
      <W as="p" className="text-[24px]">Muse writes today's looks every morning. Not here yet.</W>
      <div><Slab onClick={() => location.reload()}>Try again</Slab></div>
    </main>
  );
}

/* honour "reduce motion": no autoplaying video for those who asked */
const still = () => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } };
const fmtDate = (d: string) => { const t = new Date(`${d}T12:00:00`); return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };

/* ── the machine ── */
export default function App({ e, lib }: { e: RawEdition | null; lib: RawLibrary }) {
  const looks = useMemo(() => (e ? toLooks(e) : []), [e]);
  if (!e || !looks.length) return <Cooking />;
  return <Store e={e} lib={lib} looks={looks} />;
}

function Store({ e, lib, looks }: { e: RawEdition; lib: RawLibrary; looks: Look[] }) {
  const day = useDay();
  const r = useRoute(looks.length);
  /* every time the store opens on Today, Muse's opening plays first */
  const [opening, setOpening] = useState(r.k === "today");
  useEffect(() => { if (r.k !== "today") setOpening(false); }, [r.k]);
  const shopped = marketForCurrency(e.currency);
  const shoppedIn = shopped?.city ?? e.market ?? e.currency;
  const name = lib.profile?.name ?? "Sai";
  const sizes = (lib.profile?.sizes ?? []).map((s) => s.value).join(" · ") || "M · 30 · UK 9";
  const portrait = [e.portrait, ...looks[0].cover].filter((s): s is string => !!s);

  /* Nothing is asked. Every open, the city comes from the device clock's timezone
     (no location prompt); an unknown zone keeps the last city, else the edition's.
     When it moves, context is saved again so Muse sees where Sai is now. */
  useEffect(() => {
    const tz = timeZone();
    const known = MARKETS.find((m) => m.id === day.context?.market);
    const m = marketForZone(tz) ?? known ?? shopped ?? MARKETS[0];
    if (!day.context || day.context.market !== m.id || day.context.tz !== tz)
      update({ context: { city: m.city, market: m.id, tz, localTime: localTime(), sizes, at: Date.now() } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const here = day.context ? MARKETS.find((m) => m.id === day.context?.market) ?? null : null;
  const city = here?.city ?? day.context?.city ?? shoppedIn;
  /* Shopped in one city, standing in another: browse, but checkout would buy
     from the wrong shops, so it becomes a request for tomorrow instead. */
  const away = here && shopped && here.id !== shopped.id ? here : null;
  /* away: Muse shops his city tomorrow without asking; back home, the request drops */
  useEffect(() => {
    if (away && day.reshop !== away.id) update({ reshop: away.id });
    else if (!away && here && day.reshop && day.reshop !== "stay") update({ reshop: null });
  }, [away?.id, here?.id, day.reshop]);
  const back = (to: Route, label: string) => (
    <button type="button" onClick={() => go(to)} className="wig h-10 whitespace-nowrap text-[22px] transition-transform active:scale-95">{"<-"} {label}</button>
  );
  const page = (node: React.ReactNode, left?: React.ReactNode) => (
    <>
      <Bar city={city} date={fmtDate(e.date)} left={left} />
      <div key={hashOf(r)} style={{ animation: "fade-in 220ms ease-out both" }}>{node}</div>
    </>
  );

  switch (r.k) {
    case "today":
      if (opening) return <Opening name={name} looks={looks} onDone={() => { setOpening(false); window.scrollTo(0, 0); }} />;
      return page(<Today looks={looks} e={e} name={name} portrait={portrait} away={away} shoppedIn={shoppedIn} sizes={sizes} onReplay={() => setOpening(true)} />);
    case "story":
      return <Story key={r.look} look={looks[r.look]} />;
    case "look":
      return page(<LookPage look={looks[r.look]} e={e} day={day} away={away} n={looks.length} />, back({ k: "today" }, "All looks"));
    case "checkout":
      if (away) return page(<LookPage look={looks[r.look]} e={e} day={day} away={away} n={looks.length} />, back({ k: "today" }, "All looks"));
      return page(<Checkout look={looks[r.look]} e={e} day={day} />, back({ k: "look", look: r.look }, "Back"));
  }
}
