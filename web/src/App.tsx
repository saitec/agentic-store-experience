/* Saitec v5. One path: Setup → Today → Story → Look → Checkout, plus Elsewhere
   (city ≠ edition) and Cooking (no edition). Diagram: docs/diagrams/state-machine.svg.
   Every control is a Beautiful UI component; photos are the only thing drawn here. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/atoms/Button";
import { ValuePill } from "@/components/atoms/ValuePill";
import { EntityChip } from "@/components/atoms/EntityChip";
import { Switch } from "@/components/atoms/Switch";
import ApprovalCard from "@/components/primitives/ApprovalCard";
import ThinkingState from "@/components/primitives/ThinkingState";
import ContextCards from "@/components/primitives/ContextCards";
import TaskRowsPlan, { type PlanStep, type StepState } from "@/components/primitives/TaskRowsPlan";
import {
  CAT_EMOJI, MARKETS, host, https, localTime, marketForCurrency, marketForZone, money, timeZone, toLooks,
  type Look, type Piece, type RawEdition, type RawLibrary,
} from "@/model";
import { update, useDay, type Day } from "@/store";

/* ── routes ─────────────────────────────────────────────── */
type Route =
  | { k: "setup" } | { k: "elsewhere" } | { k: "today" }
  | { k: "story"; look: number } | { k: "look"; look: number } | { k: "checkout"; look: number };

const parse = (h: string, n: number): Route | null => {
  const [k, a] = h.replace(/^#/, "").split("/");
  const look = Number(a);
  const ok = Number.isInteger(look) && look >= 0 && look < n;
  switch (k) {
    case "setup": case "elsewhere": case "today": return { k };
    case "story": case "look": case "checkout": return ok ? { k, look } : null;
    default: return null;
  }
};
const hashOf = (r: Route) => ("look" in r ? `#${r.k}/${r.look}` : `#${r.k}`);
const go = (r: Route) => { location.hash = hashOf(r); };

function useRoute(n: number, fallback: () => Route): Route {
  const get = () => parse(location.hash, n) ?? fallback();
  const [r, setR] = useState<Route>(get);
  useEffect(() => {
    const on = () => { setR(get()); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return r;
}

/* ── shared bits ────────────────────────────────────────── */
function Pic({ srcs, alt, className = "", fit = "cover" }: { srcs: string[]; alt: string; className?: string; fit?: "cover" | "contain" }) {
  const [i, setI] = useState(0);
  if (i >= srcs.length) return <div className={`${className} bg-hover-2`} aria-label={alt} />;
  return (
    <img src={srcs[i]} alt={alt} draggable={false} decoding="async" onError={() => setI(i + 1)}
      className={`${className} ${fit === "cover" ? "object-cover" : "object-contain"}`} />
  );
}

const Serif = ({ as: As = "h1", className = "", children }: { as?: "h1" | "h2" | "p"; className?: string; children: React.ReactNode }) => (
  <As className={`font-serif font-normal tracking-[-0.02em] text-ink ${className}`}>{children}</As>
);

function Bar({ city, date, onCity, left }: { city: string; date: string; onCity: () => void; left?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-4 px-4 sm:px-8">
        {left ?? <span className="text-[15px] font-semibold tracking-tight">Saitec</span>}
        <span className="text-[13px] text-ink-3">{date}</span>
        <span className="flex-1" />
        <button type="button" onClick={onCity} aria-label={`Shopping in ${city}. Change`} className="flex h-10 items-center rounded-full">
          <EntityChip name={city} monogram="📍" color="transparent" />
        </button>
      </div>
    </header>
  );
}

/* ── Setup: Muse reads your context, you confirm two things ── */
function Setup({ e, lib, portrait, onDone }: { e: RawEdition; lib: RawLibrary; portrait: string[]; onDone: (marketId: string) => void }) {
  const tz = timeZone();
  const here = marketForZone(tz);
  const shopped = marketForCurrency(e.currency);
  const sizes = (lib.profile?.sizes ?? []).map((s) => s.value).join(" · ") || "M · 30 · UK 9";
  const name = lib.profile?.name ?? "Sai";
  const order = here ? [here, ...MARKETS.filter((m) => m !== here)] : MARKETS;
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center gap-8 px-4 py-12">
      <div className="flex flex-col items-start gap-4" style={{ animation: "fade-up 400ms var(--ease-out-strong) both" }}>
        <span className="size-16 overflow-hidden rounded-full bg-surface ring-2 ring-marigold">
          <Pic srcs={portrait} alt={name} className="size-full object-[50%_18%]" />
        </span>
        <Serif className="text-[40px] leading-[1.1]">Hi {name}.</Serif>
        <p className="text-[16px] text-ink-2">Every morning Muse shops three looks for you. Two quick checks first.</p>
      </div>
      <ThinkingState
        active="Muse is reading your context"
        done="Muse has your context"
        rows={[
          { primary: here ? here.city : "Your city is unclear", secondary: tz || "no timezone" },
          { primary: localTime(), secondary: "your time" },
          { primary: `${e.outfits.length} looks in ${shopped?.city ?? e.market ?? e.currency}`, secondary: e.date },
          { primary: sizes, secondary: "your sizes" },
        ]}
      />
      <ApprovalCard
        resettable={false} dismissible={false}
        labels={{ continue: "Next", send: "Start", skip: "Skip", sentMessage: "Saved", customPlaceholder: "Tell Muse what changed…" }}
        questions={[
          { q: "Where should Muse shop?", type: "radio", options: order.map((m) => `${m.city} · ${m.currency}${m === here ? " · you're here" : ""}`) },
          { q: `Still ${sizes}?`, type: "radio", options: ["Yes", "Something changed"] },
        ]}
        onSubmitted={(a, custom) => {
          const m = order[a[0]?.[0] ?? 0] ?? MARKETS[0];
          const sizesNote = custom[1]?.trim() || (a[1]?.[0] === 1 ? "changed" : sizes);
          update({ context: { city: m.city, market: m.id, tz, localTime: localTime(), sizes: sizesNote, at: Date.now() } });
          setTimeout(() => onDone(m.id), 500);
        }}
      />
    </main>
  );
}

/* ── Elsewhere: the city and the edition disagree ── */
function Elsewhere({ city, shoppedIn, marketId }: { city: string; shoppedIn: string; marketId: string }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center gap-6 px-4 py-12">
      <Serif className="text-[40px] leading-[1.1]">You're in {city}.</Serif>
      <p className="text-[16px] text-ink-2">Today's looks were shopped in {shoppedIn}.</p>
      <ApprovalCard
        resettable={false} dismissible={false}
        labels={{ send: "Done", sentMessage: "Got it" }}
        questions={[{ q: "What should Muse do?", type: "radio", options: [`Shop ${city} tomorrow`, `Show me ${shoppedIn} anyway`] }]}
        onSubmitted={(a) => { update({ reshop: a[0]?.[0] === 0 ? marketId : "stay" }); setTimeout(() => go({ k: "today" }), 500); }}
      />
    </main>
  );
}

/* ── Today: three looks ── */
function Today({ looks, e, day }: { looks: Look[]; e: RawEdition; day: Day }) {
  const shopped = marketForCurrency(e.currency)?.city ?? e.market ?? "";
  const asked = day.reshop && day.reshop !== "stay" ? MARKETS.find((m) => m.id === day.reshop) : null;
  return (
    <main className="mx-auto max-w-[1080px] px-4 pt-8 pb-16 sm:px-8 sm:pt-14">
      <Serif className="text-[36px] leading-[1.1] sm:text-[54px] sm:tracking-[-0.035em]">{["One look", "Two looks", "Three looks"][looks.length - 1] ?? `${looks.length} looks`} for today</Serif>
      <p className="mt-2 text-[15px] text-ink-2">Shopped in {shopped}. Prices checked {fmtDate(e.date)}.</p>
      {asked && (
        <p className="mt-4 inline-flex rounded-control bg-surface px-4 py-2 text-[14px] shadow-card">📍 Muse shops {asked.city} tomorrow.</p>
      )}
      <ol className="-mx-4 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 [scrollbar-width:none]">
        {looks.map((l) => (
          <li key={l.slot} className="w-[78%] shrink-0 snap-center sm:w-auto" style={{ animation: `fade-up 420ms var(--ease-out-strong) ${l.i * 70}ms both` }}>
            <button type="button" onClick={() => go({ k: "story", look: l.i })}
              className={`group block w-full rounded-card p-2 text-left ${l.hue} transition-transform duration-200 active:scale-[0.98]`}>
              <span className="block aspect-[4/5] overflow-hidden rounded-control bg-surface">
                {l.video && !still()
                  ? <video src={l.video} poster={l.cover[0]} autoPlay muted loop playsInline aria-label={l.name}
                      className="size-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]" />
                  : <Pic srcs={l.cover} alt={l.name} className="size-full object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]" />}
              </span>
              <span className="block px-2 pt-4 pb-2 text-black">
                <span className="block text-[13px] font-medium">{l.emoji} {l.label}</span>
                <span className="mt-1 block text-[22px] font-bold leading-[1.2] tracking-[-0.011em]">{l.name}</span>
                <span className="mt-2 flex items-center gap-1">
                  <span className="rounded-full bg-surface px-2 py-1 text-[13px] font-semibold">{money(e.currency, l.total)}</span>
                  {l.off > 0 && <span className="rounded-full bg-black px-2 py-1 text-[13px] font-semibold text-white">−{l.off}%</span>}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </main>
  );
}

/* ── Story: full bleed, tap through, swipe up for the pieces ── */
const STORY_MS = 5000;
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
    <div className="fixed inset-0 z-50 flex justify-center bg-midnight" role="dialog" aria-label={`${look.name}, photo ${i + 1} of ${shots.length}`}>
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
        <div className="absolute inset-x-0 top-0 flex gap-1 px-4 pt-[max(16px,env(safe-area-inset-top))]">
          {shots.map((_, k) => (
            <span key={k} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
              <span className="block h-full origin-left rounded-full bg-white"
                style={k < i ? undefined : k === i
                  ? { animation: `story-fill ${ms}ms linear both`, animationPlayState: paused ? "paused" : "running" }
                  : { transform: "scaleX(0)" }} />
            </span>
          ))}
        </div>
        <div className="absolute inset-x-4 top-[max(32px,calc(env(safe-area-inset-top)+24px))] flex items-center justify-between">
          <span className="rounded-full bg-white px-4 py-1 text-[13px] font-medium text-black">{look.emoji} {look.name}</span>
          <Button variant="secondary" className="w-10 px-0" aria-label="Close" onPointerDown={(ev) => ev.stopPropagation()} onPointerUp={(ev) => ev.stopPropagation()} onClick={() => go({ k: "today" })}>✕</Button>
        </div>
        <div className="absolute inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] flex items-end justify-between gap-4">
          {shot.caption ? <span className="rounded-full bg-black/60 px-2 py-1 text-[12px] text-white">{shot.caption}</span> : <span />}
          <Button variant="accent" size="lg" onPointerDown={(ev) => ev.stopPropagation()} onPointerUp={(ev) => ev.stopPropagation()} onClick={toLook}>See the pieces ↑</Button>
        </div>
      </div>
    </div>
  );
}

/* ── Look: the PDP. Pieces with a switch each, one fold for why ── */
function PieceRow({ p, currency, on, onToggle }: { p: Piece; currency: string; on: boolean; onToggle: (v: boolean) => void }) {
  const url = https(p.url);
  return (
    <li className={`flex items-center gap-4 px-4 py-4 transition-opacity duration-200 ${on ? "" : "opacity-45"}`}>
      <span className="size-16 shrink-0 overflow-hidden rounded-control bg-surface shadow-hairline">
        <Pic srcs={[p.img]} alt={p.name} fit="contain" className="size-full" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[12px] text-ink-3">{CAT_EMOJI[p.cat]} {p.brand}</span>
        {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="block truncate text-[14px] font-medium underline-offset-4 transition-colors duration-150 hover:text-accent hover:underline">{p.name} ↗</a>
             : <span className="block truncate text-[14px] font-medium">{p.name}</span>}
        <span className="block text-[12px] text-ink-2">{p.size}{url ? ` · ${host(url)}` : ""}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-2">
        <span className="text-[14px] font-semibold tabular-nums">{money(currency, p.price)}</span>
        {p.was && p.was > p.price ? <span className="text-[12px] text-ink-3 line-through tabular-nums">{p.was}</span> : null}
      </span>
      <Switch checked={on} onChange={onToggle} label={`Include ${p.name}`} />
    </li>
  );
}

function LookPage({ look, e, day, away }: { look: Look; e: RawEdition; day: Day; away: { city: string; id: string } | null }) {
  const [why, setWhy] = useState(false);
  const picked = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = picked.reduce((a, p) => a + p.price, 0);
  const toggle = (p: Piece, on: boolean) => update({ skipped: on ? day.skipped.filter((x) => x !== p.id) : [...day.skipped, p.id] });
  const hero = [look.shots[1]?.src, look.shots[0]?.src, ...look.cover].filter((s): s is string => !!s);
  return (
    <main className="mx-auto max-w-[1080px] px-4 pt-4 pb-32 sm:px-8 sm:pt-8 sm:pb-16">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] sm:gap-12">
        <button type="button" onClick={() => go({ k: "story", look: look.i })} aria-label="Open the photos"
          className="block aspect-[3/4] overflow-hidden rounded-card bg-surface shadow-card sm:sticky sm:top-20">
          <Pic srcs={hero} alt={look.name} className="size-full object-[50%_25%]" />
        </button>
        <section className="flex min-w-0 flex-col gap-6">
          <div>
            <span className="text-[13px] font-medium text-ink-2">{look.emoji} {look.label}</span>
            <Serif className="mt-1 text-[36px] leading-[1.1] sm:text-[48px] sm:tracking-[-0.03em]">{look.name}</Serif>
            {look.why && <Serif as="p" className="mt-4 text-[18px] leading-[1.5] text-ink-2">{look.why}</Serif>}
            <div className="mt-4 flex items-center gap-2">
              <span className="text-[24px] font-semibold tabular-nums tracking-tight">{money(e.currency, look.total)}</span>
              {look.off > 0 && <><span className="text-[15px] text-ink-3 line-through tabular-nums">{look.was}</span><ValuePill tone="green">−{look.off}%</ValuePill></>}
            </div>
          </div>
          <ul className="divide-y divide-line rounded-card bg-surface shadow-card">
            {look.pieces.map((p) => <PieceRow key={p.id} p={p} currency={e.currency} on={!day.skipped.includes(p.id)} onToggle={(v) => toggle(p, v)} />)}
          </ul>
          {look.pieces.some((p) => p.reasons?.length) && (
            <div>
              <Button variant="quiet" size="sm" aria-expanded={why} onClick={() => setWhy(!why)}>💡 Why it's a good buy {why ? "↑" : "↓"}</Button>
              {why && (
                <ContextCards className="mt-4 max-w-none"
                  labels={{ header: "Checked on the product pages", count: String(look.pieces.length) }}
                  chunks={look.pieces.map((p) => ({
                    title: `${CAT_EMOJI[p.cat]} ${p.brand}`, chars: money(e.currency, p.price),
                    body: (p.reasons ?? [p.why ?? ""]).filter(Boolean).join(" · "),
                    source: host(p.url), badge: p.was && p.was > p.price ? "%" : "✓", tone: p.was && p.was > p.price ? "bg-green" : "bg-accent",
                  }))} />
              )}
            </div>
          )}
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-canvas/95 px-4 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] backdrop-blur-sm sm:static sm:border-0 sm:bg-transparent sm:p-0">
            <div className="mx-auto flex max-w-[1080px] items-center gap-4">
              <span className="flex-1 text-[14px] text-ink-2"><b key={total} className="inline-block font-semibold text-ink tabular-nums" style={{ animation: "pop-in 200ms var(--ease-out-strong) both" }}>{money(e.currency, total)}</b> · {picked.length} of {look.pieces.length}</span>
              {away
                ? <Button variant="secondary" size="lg" disabled={day.reshop === away.id} onClick={() => update({ reshop: away.id })}>
                    {day.reshop === away.id ? `Muse shops ${away.city} tomorrow ✓` : `Ask Muse to shop ${away.city}`}
                  </Button>
                : <Button variant="accent" size="lg" disabled={!picked.length} onClick={() => go({ k: "checkout", look: look.i })}>Checkout with Muse</Button>}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

/* ── Checkout: approve Muse's plan; Muse rechecks, pays, ships ── */
function Checkout({ look, e, day }: { look: Look; e: RawEdition; day: Day }) {
  const pieces = look.pieces.filter((p) => !day.skipped.includes(p.id));
  const total = pieces.reduce((a, p) => a + p.price, 0);
  const city = day.context?.city ?? marketForCurrency(e.currency)?.city ?? "";
  const shops = [...new Set(pieces.map((p) => host(p.url)).filter(Boolean))];
  const mine = day.order && day.order.look === look.slot && day.order.status === "sent" ? day.order : null;
  const steps: PlanStep[] = useMemo(() => [
    { id: "where", title: `Shop in ${city}`, doing: "Checking your city and time", result: localTime(), ms: 700 },
    { id: "send", title: "Send the order to Muse", doing: "Sending to Muse", result: "Sent", ms: 900 },
    { id: "check", title: `Recheck price, size and stock · ${shops.length} ${shops.length === 1 ? "shop" : "shops"}`, doing: "Rechecking", result: "Same price", ms: 0, muse: true },
    { id: "pay", title: `Pay ${money(e.currency, total)}`, doing: "Paying", result: "Paid", ms: 0, muse: true },
    { id: "ship", title: `Deliver to ${city}`, doing: "Placing delivery", result: "Ordered", ms: 0, muse: true },
  ], [city, shops.length, total, e.currency]);
  const progress: StepState[] | undefined = mine ? (mine.steps ?? ["done", "done", "waiting", "todo", "todo"]) : undefined;
  const send = () => update({
    order: {
      look: look.slot, currency: e.currency, total, city, tz: timeZone(), localTime: localTime(),
      pieces: pieces.map((p) => ({ brand: p.brand, name: p.name, size: p.size, price: p.price, url: p.url })),
      approvedAt: new Date().toISOString(), status: "sent",
    },
  });
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(note).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); }, () => {});
  const note = `Muse, please buy for me in ${city}: ` + pieces.map((p) => `${p.brand} ${p.name}, ${p.size}, ${money(e.currency, p.price)} (${p.url})`).join("; ") + `. Total ${money(e.currency, total)}. Recheck each price first.`;
  return (
    <main className="mx-auto flex max-w-[560px] flex-col gap-6 px-4 pt-8 pb-16 sm:pt-14">
      <Serif className="text-[36px] leading-[1.1] sm:text-[48px] sm:tracking-[-0.03em]">Muse checks out for you</Serif>
      <ul className="flex gap-2">
        {pieces.map((p) => (
          <li key={p.id} className="size-14 overflow-hidden rounded-control bg-surface shadow-hairline"><Pic srcs={[p.img]} alt={p.name} fit="contain" className="size-full" /></li>
        ))}
      </ul>
      <TaskRowsPlan
        key={mine ? "sent" : "new"}
        title={`${look.emoji} ${look.name}`}
        steps={steps} progress={progress}
        runLabel="Approve and send" waitLabel="With Muse" stopLabel="Cancel"
        onRun={send}
        onStop={() => day.order && update({ order: { ...day.order, status: "cancelled" } })}
      />
      <p className="text-[13px] text-ink-3">Muse rechecks every price before paying. If one moved, Muse asks you first.</p>
      {mine && <div><Button variant="secondary" size="sm" onClick={copy}>{copied ? "Copied ✓" : "Copy order for Muse chat"}</Button></div>}
    </main>
  );
}

function Cooking() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center gap-4 px-4">
      <span className="text-[48px]" aria-hidden>🍳</span>
      <Serif className="text-[40px] leading-[1.1]">Still cooking</Serif>
      <p className="text-[16px] text-ink-2">Muse writes today's looks every morning. They aren't here yet.</p>
      <div><Button variant="accent" onClick={() => location.reload()}>Try again</Button></div>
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
  const shopped = marketForCurrency(e.currency);
  const start = (): Route => !day.context ? { k: "setup" }
    : shopped && day.context.market !== shopped.id && !day.reshop ? { k: "elsewhere" } : { k: "today" };
  const r = useRoute(looks.length, start);
  const portrait = [e.portrait, ...looks[0].cover].filter((s): s is string => !!s);
  const city = day.context?.city ?? shopped?.city ?? "";
  /* Shopped in one city, standing in another: browse, but checkout would buy
     from the wrong shops, so it becomes a request for tomorrow instead. */
  const away = day.context && shopped && day.context.market !== shopped.id ? { city: day.context.city, id: day.context.market } : null;
  const bar = (left?: React.ReactNode) => <Bar city={city} date={fmtDate(e.date)} onCity={() => go({ k: "setup" })} left={left} />;
  const back = (to: Route, label: string) => <Button variant="quiet" size="sm" onClick={() => go(to)}>← {label}</Button>;
  /* each screen fades up 8px as it arrives; the header stays put */
  const page = (node: React.ReactNode, left?: React.ReactNode) => (
    <>{bar(left)}<div key={hashOf(r)} style={{ animation: "fade-up 280ms var(--ease-out-strong) both" }}>{node}</div></>
  );

  switch (r.k) {
    case "setup":
      return <Setup e={e} lib={lib} portrait={portrait} onDone={(m) => go(shopped && m !== shopped.id ? { k: "elsewhere" } : { k: "today" })} />;
    case "elsewhere":
      return <Elsewhere city={city} shoppedIn={shopped?.city ?? e.currency} marketId={day.context?.market ?? ""} />;
    case "today":
      return page(<Today looks={looks} e={e} day={day} />);
    case "story":
      return <Story key={r.look} look={looks[r.look]} />;
    case "look":
      return page(<LookPage look={looks[r.look]} e={e} day={day} away={away} />, back({ k: "today" }, "Today"));
    case "checkout":
      if (away) return page(<LookPage look={looks[r.look]} e={e} day={day} away={away} />, back({ k: "today" }, "Today"));
      return page(<Checkout look={looks[r.look]} e={e} day={day} />, back({ k: "look", look: r.look }, looks[r.look].name));
  }
}
