// Saitec shell: onboarding (Drip-style, built around Sai) + engine host.
// Engine boilerplate lives in ./saitec/ (pulled from GitHub daily,
// assembled locally). This shell owns the onboarding scenes, asset path
// rewriting, and the feedback/<date> round-trip (onboarding answers are
// merged into that document and its round so tomorrow learns from them).
// Solid colours only. White text only on dark onboarding scenes; the
// store keeps dark ink on light.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "./api";
import { SAITEC_ASSETS } from "./saitec/images";
import "./saitec/data/edition.js";
import "./saitec/data/library.js";
import "./saitec/app.css";

type AnyRecord = Record<string, unknown>;

const asset = (p: unknown): string => {
  const s = String(p ?? "");
  return SAITEC_ASSETS[s] ?? (/\.(webp|jpg|jpeg|png|mp4|webm)(\?|$)/i.test(s) ? s : "");
};

function rewritePaths(value: unknown): unknown {
  if (typeof value === "string") return SAITEC_ASSETS[value] ?? value;
  if (Array.isArray(value)) return value.map(rewritePaths);
  if (value && typeof value === "object") {
    const out: AnyRecord = {};
    for (const [k, v] of Object.entries(value as AnyRecord)) out[k] = rewritePaths(v);
    return out;
  }
  return value;
}

export type OnboardingAnswers = {
  market?: string;
  budget?: string;
  fit?: string;
  calib?: number;
  direction?: string;
  completedAt?: number;
  updatedAt?: number;
};

function editionDate(): string {
  const e = (window as unknown as AnyRecord).EDITION as AnyRecord | undefined;
  return String(e?.date ?? new Date().toISOString().slice(0, 10));
}

let onboardingAnswers: OnboardingAnswers = (() => {
  try {
    const raw = localStorage.getItem(`saitec:onboarding:${editionDate()}`);
    return raw ? (JSON.parse(raw) as OnboardingAnswers) : {};
  } catch {
    return {};
  }
})();

async function persistOnboarding(next: OnboardingAnswers) {
  onboardingAnswers = { ...next, updatedAt: Date.now() };
  const date = editionDate();
  try {
    localStorage.setItem(`saitec:onboarding:${date}`, JSON.stringify(onboardingAnswers));
  } catch {
    /* feedback document still carries it */
  }
  if (next.calib) void api.answerCalibration({ value: next.calib }).catch(() => undefined);
  try {
    const { payload } = await api.getFeedback({ date });
    const doc: AnyRecord = payload ? (JSON.parse(payload) as AnyRecord) : {};
    doc.onboarding = onboardingAnswers;
    const round = (doc.round as AnyRecord | undefined) ?? {};
    round.onboarding = onboardingAnswers;
    doc.round = round;
    await api.saveFeedback({ date, payload: JSON.stringify(doc) });
  } catch {
    /* local copy + calibration already saved; never block the store */
  }
}

let booted = false;

function boot() {
  if (booted) return;
  booted = true;
  const w = window as unknown as AnyRecord;
  const edition = rewritePaths(w.EDITION) as AnyRecord | undefined;
  if (edition) {
    const video = SAITEC_ASSETS["images/today.mp4"] ?? SAITEC_ASSETS["images/today.webm"];
    const outfits = edition.outfits as AnyRecord[] | undefined;
    if (video && outfits && outfits[0] && !outfits[0].video) outfits[0].video = video;
    w.EDITION = edition;
  }
  if (w.LIBRARY) w.LIBRARY = rewritePaths(w.LIBRARY);

  w.claude = {
    use: async (name: string) => {
      if (name !== "db") return null;
      return {
        doc: (path: string) => {
          const date = path.replace(/^feedback\//, "");
          return {
            get: async () => {
              const { payload } = await api.getFeedback({ date });
              if (!payload) return { exists: false, data: () => ({}), metadata: { fromCache: false } };
              const data = JSON.parse(payload) as AnyRecord;
              const saved = data.onboarding as OnboardingAnswers | undefined;
              if (saved && (saved.updatedAt ?? 0) > (onboardingAnswers.updatedAt ?? 0)) {
                onboardingAnswers = saved;
                window.dispatchEvent(new CustomEvent("saitec:onboarding", { detail: saved }));
              }
              return { exists: true, data: () => data, metadata: { fromCache: false } };
            },
            set: async (snapshot: AnyRecord) => {
              if (Object.keys(onboardingAnswers).length) {
                snapshot.onboarding = onboardingAnswers;
                const round = (snapshot.round as AnyRecord | undefined) ?? {};
                round.onboarding = onboardingAnswers;
                snapshot.round = round;
              }
              await api.saveFeedback({ date, payload: JSON.stringify(snapshot) });
            },
          };
        },
      };
    },
  };

  void import("./saitec/app.js");
  void surfaceLegacySignals();
}

async function surfaceLegacySignals() {
  try {
    const w = await api.getWardrobe({});
    const verdicts = Object.entries(w.taste);
    if (!w.legacy.picks && !w.legacy.selections && !verdicts.length) return;
    const label = (v: string) => (v === "A" ? "😍" : v === "M" ? "🤔" : "👎");
    const bits: string[] = [];
    if (w.legacy.picks) bits.push(`${w.legacy.picks} earlier pick${w.legacy.picks > 1 ? "s" : ""}`);
    if (w.legacy.selections) bits.push(`${w.legacy.selections} earlier selection${w.legacy.selections > 1 ? "s" : ""}`);
    for (const [k, v] of verdicts) bits.push(`${k.replace(/^section:/, "").replace(/^look:\d+$/, "a look")} ${label(v)}`);
    const text = `🧠 Kept from before: ${bits.join(" · ")}. Tomorrow still learns from these.`;
    const ensure = () => {
      const bag = document.getElementById("view-bag");
      if (!bag || bag.querySelector(".legacy-note")) return;
      const note = document.createElement("p");
      note.className = "legacy-note";
      note.textContent = text;
      note.style.cssText =
        "margin:16px;padding:14px 16px;background:#fff;border-radius:16px;font-size:14px;line-height:1.45;color:#0b0b0c";
      bag.appendChild(note);
    };
    ensure();
    const bag = document.getElementById("view-bag");
    if (bag) new MutationObserver(ensure).observe(bag, { childList: true });
  } catch {
    /* never block the store */
  }
}

type Item = {
  brand: string; name: string; price: number; was: number | null;
  size: string; cat: string; colour: string; img: string; onYou: string;
};
type Outfit = {
  slot: string; name: string; tagline: string; total: number; was: number;
  editorial: string; studio: string; items: Item[];
};

function useEdition() {
  return useMemo(() => {
    const w = window as unknown as AnyRecord;
    const e = (w.EDITION as AnyRecord | undefined) ?? {};
    const lib = (w.LIBRARY as AnyRecord | undefined) ?? {};
    const profile = (lib.profile as AnyRecord | undefined) ?? {};
    const outfits: Outfit[] = ((e.outfits as AnyRecord[] | undefined) ?? []).map((o) => {
      const items: Item[] = ((o.items as AnyRecord[] | undefined) ?? []).map((it) => ({
        brand: String(it.brand ?? ""),
        name: String(it.name ?? ""),
        price: Number(it.price ?? 0),
        was: it.was ? Number(it.was) : null,
        size: String(it.size ?? ""),
        cat: String(it.cat ?? ""),
        colour: String(it.colour ?? ""),
        img: asset(it.img),
        onYou: asset(it.onYou),
      }));
      return {
        slot: String(o.slot ?? ""),
        name: String(o.name ?? ""),
        tagline: String(o.tagline ?? ""),
        total: Number(o.total ?? items.reduce((s, i) => s + i.price, 0)),
        was: items.reduce((s, i) => s + (i.was && i.was > i.price ? i.was : i.price), 0),
        editorial: asset(o.editorial),
        studio: asset(o.studio),
        items,
      };
    });
    const allItems = outfits.flatMap((o) => o.items);
    const brands = [...new Set(allItems.map((i) => i.brand).filter(Boolean))];
    const bestPiece = [...allItems].sort(
      (a, b) => (b.was ? 1 - b.price / b.was : 0) - (a.was ? 1 - a.price / a.was : 0),
    )[0];
    const bestOutfit = [...outfits].sort((a, b) => b.was - b.total - (a.was - a.total))[0];
    const calib = (e.calibration as AnyRecord | undefined) ?? {};
    return {
      date: String(e.date ?? ""),
      market: String(e.market ?? ""),
      currency: String(e.currency ?? ""),
      portrait: asset(e.portrait) || asset("images/portrait-desert.webp"),
      film: asset(e.hero) || asset("images/hero.mp4") || asset("images/today.mp4"),
      poster: asset(e.heroPoster) || asset("images/hero-poster.jpg"),
      outfits,
      brands,
      bestPiece,
      bestOutfit,
      savedAll: outfits.reduce((s, o) => s + Math.max(0, o.was - o.total), 0),
      calibPrompt: String(calib.prompt ?? "How far should tomorrow push?"),
      calibLow: String(calib.low ?? "Safe"),
      calibHigh: String(calib.high ?? "Experimental"),
      palette: (((profile.palette as AnyRecord | undefined)?.wear as AnyRecord[] | undefined) ?? []).map(
        (c) => ({ name: String(c.name ?? ""), hex: String(c.hex ?? "#888") }),
      ),
      wardrobe: ((lib.wardrobe as AnyRecord[] | undefined) ?? []).map((x) => String(x.name ?? "")),
    };
  }, []);
}

const SCENES = ["Doorway", "Brands", "Quality", "Pedestals", "Curtains", "Built around you", "Your drop price"];

function Onboarding() {
  const d = useEdition();
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [active, setActive] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const unlockedRef = useRef(false);
  const [sound, setSound] = useState(false);
  const [curtainsParted, setCurtainsParted] = useState(false);
  const [answers, setAnswers] = useState<OnboardingAnswers>(onboardingAnswers);
  const [savedNote, setSavedNote] = useState("");
  const [priceShown, setPriceShown] = useState(() => d.bestOutfit?.total ?? 0);
  const [reduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const money = useCallback(
    (n: number) => `${d.currency} ${Math.round(n).toLocaleString("en")}`,
    [d.currency],
  );

  useEffect(() => {
    const onSaved = (ev: Event) => {
      const detail = (ev as CustomEvent<OnboardingAnswers>).detail;
      if (detail) setAnswers((prev) => ({ ...detail, ...prev }));
    };
    window.addEventListener("saitec:onboarding", onSaved);
    return () => window.removeEventListener("saitec:onboarding", onSaved);
  }, []);

  const answer = useCallback((patch: Partial<OnboardingAnswers>) => {
    setAnswers((prev) => {
      const next = { ...prev, ...patch };
      void persistOnboarding(next);
      return next;
    });
    setSavedNote("Saved. Tomorrow's store learns from this.");
    navigator.vibrate?.(8);
  }, []);

  useEffect(() => {
    const scroller = document.getElementById("saitec-scroll");
    const wrap = wrapRef.current;
    if (!scroller || !wrap) return;
    const onScroll = () => {
      const h = scroller.clientHeight || 1;
      const lastTop = wrap.offsetHeight - h;
      if (!unlockedRef.current && scroller.scrollTop > lastTop) scroller.scrollTop = lastTop;
      setActive(Math.max(0, Math.min(SCENES.length - 1, Math.round(scroller.scrollTop / h))));
    };
    onScroll();
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const scroller = document.getElementById("saitec-scroll");
      if (!scroller) return;
      const target = Math.max(0, Math.min(SCENES.length - 1, i));
      scroller.scrollTo({ top: target * scroller.clientHeight, behavior: reduced ? "auto" : "smooth" });
    },
    [reduced],
  );

  useEffect(() => {
    const v = videoRef.current;
    if (v) {
      if (active === 0 && !reduced) void v.play().catch(() => undefined);
      else if (!sound) v.pause();
    }
    if (active === 4) {
      const t = window.setTimeout(() => setCurtainsParted(true), reduced ? 0 : 450);
      return () => window.clearTimeout(t);
    }
    if (active < 4) setCurtainsParted(false);
  }, [active, reduced, sound]);

  useEffect(() => {
    if (active !== SCENES.length - 1 || !d.bestOutfit) return;
    const total = d.bestOutfit.total;
    if (reduced) {
      setPriceShown(total);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = () => {
      const k = Math.max(0, Math.min(1, (performance.now() - t0) / 1100));
      setPriceShown(Math.round(total * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [active, d.bestOutfit, reduced]);

  const [hold, setHold] = useState(0);
  const [holding, setHolding] = useState(false);
  const holdRaf = useRef(0);
  const holdValue = useRef(0);
  const paintHold = (p: number) => {
    holdValue.current = p;
    setHold(p);
  };
  const unlock = useCallback(() => {
    unlockedRef.current = true;
    setUnlocked(true);
    setHolding(false);
    paintHold(1);
    navigator.vibrate?.([30, 40, 60]);
    setAnswers((prev) => {
      const next = { ...prev, completedAt: Date.now() };
      void persistOnboarding(next);
      return next;
    });
    window.setTimeout(() => {
      const scroller = document.getElementById("saitec-scroll");
      const wrap = wrapRef.current;
      if (scroller && wrap) {
        scroller.scrollTo({ top: wrap.offsetHeight, behavior: reduced ? "auto" : "smooth" });
      }
    }, 450);
  }, [reduced]);
  const beginHold = () => {
    if (unlocked) return;
    setHolding(true);
    navigator.vibrate?.(15);
    cancelAnimationFrame(holdRaf.current);
    const start = performance.now() - holdValue.current * 1200;
    const step = () => {
      const p = Math.max(0, Math.min(1, (performance.now() - start) / 1200));
      paintHold(p);
      if (p >= 1) unlock();
      else holdRaf.current = requestAnimationFrame(step);
    };
    holdRaf.current = requestAnimationFrame(step);
  };
  const releaseHold = () => {
    if (unlocked) return;
    setHolding(false);
    cancelAnimationFrame(holdRaf.current);
    const from = holdValue.current;
    const t0 = performance.now();
    const back = () => {
      const p = Math.max(0, from * (1 - (performance.now() - t0) / 300));
      paintHold(p);
      if (p > 0) holdRaf.current = requestAnimationFrame(back);
    };
    holdRaf.current = requestAnimationFrame(back);
  };
  useEffect(() => () => cancelAnimationFrame(holdRaf.current), []);

  const replay = () => {
    unlockedRef.current = false;
    setUnlocked(false);
    paintHold(0);
    setCurtainsParted(false);
    document.getElementById("saitec-scroll")?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    if (sound) {
      v.muted = true;
      setSound(false);
    } else {
      v.muted = false;
      void v.play().catch(() => undefined);
      setSound(true);
    }
  };

  const best = d.bestPiece;
  const bestOff = best?.was ? Math.round((1 - best.price / best.was) * 100) : 0;
  const drop = d.bestOutfit;
  const dropOff = drop && drop.was > drop.total ? Math.round((1 - drop.total / drop.was) * 100) : 0;
  const marketNow = (answers.market ?? d.market).toLowerCase();
  const isDubai = marketNow.includes("dubai") || marketNow.includes("uae");
  const budgetOptions = isDubai
    ? ["Under AED 150 a look", "AED 150–225 a look", "Up to AED 300 a look"]
    : ["₹1,000–2,500 a look", "₹2,500–5,000 a look", "Up to ₹7,500 a look"];

  const chip = (label: string, selected: boolean, onPick: () => void) => (
    <button key={label} type="button" className="ob-chip" aria-pressed={selected} onClick={onPick}>
      {label}
    </button>
  );

  return (
    <>
      <div ref={wrapRef} className="ob" aria-label="Saitec onboarding">
        <section className="ob-scene ob-doorway" aria-label="Your wardrobe doorway">
          <p className="ob-serif ob-doorway-head">
            Shopping, built
            <br />
            only for you, Sai.
          </p>
          <div className="ob-arch">
            {d.film && !reduced ? (
              <video
                ref={videoRef}
                src={d.film}
                poster={d.poster || undefined}
                muted
                loop
                playsInline
                preload="auto"
                aria-label="Zoom through Sai's glasses into his wardrobe as today's outfits assemble"
              />
            ) : d.poster ? (
              <img src={d.poster} alt="Sai stepping into his wardrobe" />
            ) : null}
          </div>
          <p className="ob-sub">
            {d.market} · {d.date} · three drops hanging inside, in your sizes.
          </p>
          {d.film ? (
            <button type="button" className="ob-sound" onClick={toggleSound} aria-pressed={sound}
              aria-label={sound ? "Mute the film" : "Play the film with sound"}>
              {sound ? "🔊 Sound on" : "🔇 Sound"}
            </button>
          ) : null}
        </section>

        <section className="ob-scene" aria-label="Today's brands">
          <p className="ob-serif ob-head">
            {d.brands.length} brands today,
            <br />
            curated for one.
          </p>
          <div className="ob-brandwall">
            {d.brands.map((b, i) => (
              <span key={b} className={`ob-brand ob-brand-${i % 4}`}>{b}</span>
            ))}
          </div>
          <p className="ob-sub">Every piece checked in your size on its product page today. Nothing bought without your OK.</p>
        </section>

        <section className="ob-scene" aria-label="Only quality makes the cut">
          <p className="ob-serif ob-head">
            Only quality
            <br />
            makes the cut.
          </p>
          {best ? (
            <>
              <div className="ob-scan">
                <span className="ob-corner tl" aria-hidden="true" />
                <span className="ob-corner tr" aria-hidden="true" />
                <span className="ob-corner bl" aria-hidden="true" />
                <span className="ob-corner br" aria-hidden="true" />
                <div className="ob-callouts left" aria-hidden="true">
                  <span>✦</span><span>✦</span><span>✦</span><span>✦</span>
                </div>
                <img src={best.onYou || best.img} alt={`${best.brand} ${best.name} on Sai`} />
                <div className="ob-callouts right">
                  <span><b>Fabric</b>see product page</span>
                  <span><b>Stitching</b>see product page</span>
                  <span><b>Fit</b>{best.size} verified today</span>
                  <span><b>Durability</b>unverified — {bestOff}% off today</span>
                </div>
              </div>
              <div className="ob-pedestal" aria-hidden="true" />
              <p className="ob-sub">
                Today's sharpest cut: {best.brand} {best.name} — {money(best.price)}
                {best.was ? <> against <s>{money(best.was)}</s></> : null}.
              </p>
            </>
          ) : null}
        </section>

        <section className="ob-scene" aria-label="Today's drops on pedestals">
          <p className="ob-serif ob-head ob-head-caps">
            Great taste,
            <br />
            pays back.
          </p>
          <div className="ob-stack">
            {d.outfits.map((o, i) => (
              <figure key={o.slot} className={`ob-plinth ob-plinth-${i}`}>
                {o.editorial || o.studio ? <img src={o.editorial || o.studio} alt={`Sai in ${o.name}`} /> : null}
                <figcaption>
                  <span>{o.name}</span>
                  <b>{money(o.total)}</b>
                </figcaption>
                <span className="ob-plinth-base" aria-hidden="true" />
              </figure>
            ))}
          </div>
          <p className="ob-sub">Three full outfits. {money(d.savedAll)} under list across today's drops.</p>
        </section>

        <section className="ob-scene ob-curtain-scene" aria-label="Saitec">
          <div className={`ob-curtains${curtainsParted ? " parted" : ""}`} aria-hidden="true">
            <div className="ob-curtain left">
              {Array.from({ length: 12 }, (_, i) => <i key={i} className={i % 2 ? "dark" : ""} />)}
            </div>
            <div className="ob-curtain right">
              {Array.from({ length: 12 }, (_, i) => <i key={i} className={i % 2 ? "dark" : ""} />)}
            </div>
          </div>
          <div className="ob-curtain-copy">
            <p className="ob-wordmark">SAITEC</p>
            <p className="ob-fashion">FASHION</p>
            <p className="ob-serif ob-tagline">through culture, art and taste — built around Sai.</p>
            <button type="button" className="ob-cta" onClick={() => goTo(5)}>
              Get started
            </button>
          </div>
        </section>

        <section className="ob-scene ob-you" aria-label="Built around you">
          <div className="ob-you-scroll">
            <div className="ob-you-top">
              {d.portrait ? <img src={d.portrait} alt="Sai" /> : null}
              <div>
                <p className="ob-serif ob-head ob-head-left">Built around you.</p>
                <p className="ob-sub ob-sub-left">
                  Tops M (S fits) · Waist 30 · Shoes UK 9 / US 9–9.5. Baseline: black, minimal.
                  {d.wardrobe.length ? <> Already yours: {d.wardrobe.join(", ").toLowerCase()}.</> : null}
                </p>
                {d.palette.length ? (
                  <p className="ob-swatches" aria-label="Your colours">
                    {d.palette.map((c) => (
                      <span key={c.name} title={c.name} style={{ background: c.hex }} />
                    ))}
                    <em>Deep Winter colours</em>
                  </p>
                ) : null}
              </div>
            </div>

            <p className="ob-q">Where are you shopping from?</p>
            <div className="ob-chips" role="group" aria-label="Market">
              {chip("Dubai · AED", isDubai, () => answer({ market: "UAE (Dubai)" }))}
              {chip("Bangalore · INR", !isDubai, () => answer({ market: "India (Bangalore)" }))}
            </div>

            <p className="ob-q">Budget per look?</p>
            <div className="ob-chips" role="group" aria-label="Budget per look">
              {budgetOptions.map((b) => chip(b, answers.budget === b, () => answer({ budget: b })))}
            </div>

            <p className="ob-q">How should the fit feel?</p>
            <div className="ob-chips" role="group" aria-label="Fit preference">
              {["Slim", "Regular", "Relaxed", "Oversized"].map((f) =>
                chip(f, answers.fit === f, () => answer({ fit: f })),
              )}
            </div>

            <p className="ob-q">{d.calibPrompt}</p>
            <div className="ob-calib" role="group" aria-label={d.calibPrompt}>
              <span>{d.calibLow}</span>
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="ob-calib-dot"
                  aria-label={`${d.calibPrompt} ${n} of 5`}
                  aria-pressed={answers.calib === n}
                  onClick={() => answer({ calib: n })}
                >
                  {n}
                </button>
              ))}
              <span>{d.calibHigh}</span>
            </div>

            <p className="ob-q">Tomorrow's direction?</p>
            <div className="ob-chips" role="group" aria-label="Tomorrow's direction">
              {["More like today", "Refine it", "Rethink it"].map((v) =>
                chip(v, answers.direction === v, () => answer({ direction: v })),
              )}
            </div>
            <p className="ob-saved" role="status">{savedNote}</p>
          </div>
        </section>

        <section className="ob-scene ob-price" aria-label="Your drop price">
          {drop ? (
            <>
              <p className="ob-price-kicker">✦ Your drop price ✦</p>
              <p className="ob-serif ob-head">{drop.name}</p>
              {drop.was > drop.total ? <p className="ob-was"><s>{money(drop.was)}</s></p> : null}
              <p className="ob-amount">{money(priceShown)}</p>
              {dropOff ? <p className="ob-off">{dropOff}% off · full outfit, your sizes</p> : null}
              <ul className="ob-pieces">
                {drop.items.map((it) => (
                  <li key={it.name}>
                    <span>{it.brand} · {it.size}</span>
                    <b>{money(it.price)}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <button
            type="button"
            className={`hold-unlock ob-hold${holding ? " holding" : ""}${unlocked ? " done" : ""}`}
            aria-label="Press and hold in order to unlock your store"
            aria-describedby="holdUnlockHint"
            onPointerDown={(e) => {
              e.preventDefault();
              beginHold();
            }}
            onPointerUp={releaseHold}
            onPointerLeave={releaseHold}
            onPointerCancel={releaseHold}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                beginHold();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === " " || e.key === "Enter") releaseHold();
            }}
          >
            <span className="hold-ring">
              <svg viewBox="0 0 84 84" aria-hidden="true">
                <circle className="track" cx="42" cy="42" r="38" />
                <circle
                  className="fill"
                  cx="42"
                  cy="42"
                  r="38"
                  strokeDasharray={2 * Math.PI * 38}
                  strokeDashoffset={2 * Math.PI * 38 * (1 - hold)}
                />
              </svg>
              <span className="lock" aria-hidden="true">{unlocked ? "🔓" : "🔒"}</span>
            </span>
            <span className="hold-label" id="holdUnlockHint">
              {unlocked ? "Unlocked. Your store." : "Press and hold in order to unlock your store"}
            </span>
            <span className="hold-bar" aria-hidden="true">
              <i style={{ width: `${hold * 100}%` }} />
            </span>
          </button>
        </section>
      </div>

      {!unlocked ? (
        <div className="ob-chrome">
          <div className="ob-chrome-top">
            <span className="ob-count">{active + 1} / {SCENES.length} · {SCENES[active]}</span>
            {active < SCENES.length - 1 ? (
              <button type="button" className="ob-skip" onClick={() => goTo(SCENES.length - 1)}>
                Skip intro
              </button>
            ) : null}
          </div>
          <div className="ob-chrome-bottom">
            <button
              type="button"
              className="ob-nav"
              aria-label="Previous scene"
              disabled={active === 0}
              onClick={() => goTo(active - 1)}
            >
              ←
            </button>
            <div className="ob-dots" role="tablist" aria-label="Onboarding scenes">
              {SCENES.map((s, i) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  aria-label={`Scene ${i + 1}: ${s}`}
                  className={i === active ? "on" : ""}
                  onClick={() => goTo(i)}
                />
              ))}
            </div>
            {active < SCENES.length - 1 ? (
              <button type="button" className="ob-next" onClick={() => goTo(active + 1)}>
                {active === 0 ? "Step inside →" : "Next →"}
              </button>
            ) : (
              <span className="ob-next-spacer" aria-hidden="true" />
            )}
          </div>
        </div>
      ) : (
        <button type="button" className="ob-replay" onClick={replay}>
          ↺ Replay intro
        </button>
      )}
    </>
  );
}

export function App() {
  useEffect(() => {
    boot();
  }, []);

  return (
    <div id="saitec-scroll">
      <Onboarding />
      <div className="store-sheet">
        <div id="app">
          <header id="top">
            <button className="wordmark" id="homeBtn" type="button" aria-label="Saitec, back to today">
              saitec<i></i>
            </button>
            <div className="top-meta" id="topMeta"></div>
            <button className="avatar" id="avatarBtn" type="button" aria-label="Open your profile"></button>
          </header>

          <main id="views">
            <section className="view" id="view-today" aria-label="Today"></section>
            <section className="view" id="view-store" aria-label="Store" hidden></section>
            <section className="view" id="view-you" aria-label="You" hidden></section>
            <section className="view" id="view-bag" aria-label="Bag" hidden></section>
          </main>

          <nav id="tabs" aria-label="Sections"></nav>

          <div id="scrim" hidden></div>
          <div id="sheet" role="dialog" aria-modal="true" aria-labelledby="sheetTitle" hidden>
            <div className="sheet-grab" id="sheetGrab">
              <span></span>
            </div>
            <div className="sheet-body" id="sheetBody"></div>
          </div>

          <div id="viewer" role="dialog" aria-modal="true" aria-label="Photo viewer" hidden></div>
          <div id="toast" role="status" aria-live="polite"></div>
        </div>
      </div>
    </div>
  );
}
