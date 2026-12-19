/* Saitec engine v4. One state machine, six screens:
     hi (onboarding, first run) -> hold (once a day) -> cards -> look -> bag -> done
   plus "cooking" when today's file is missing. Diagram: docs/diagrams/state-machine.svg.
   Reads window.EDITION (today) and window.LIBRARY (long-lived). No build step.
   Muse does not edit this file day to day. */
(() => {
"use strict";

const E = window.EDITION;
const L = window.LIBRARY || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* Mount. The engine owns its markup, so any host works: index.html, the Muse
   space shell, or an older page that still has the v3 tabs. Whatever is inside
   #app is replaced by a stage and a toast; with no #app, one is made. */
const stage = (() => {
  let app = document.getElementById("app");
  if (!app) { app = document.createElement("div"); app.id = "app"; document.body.appendChild(app); }
  if (!app.querySelector("#stage") || !app.querySelector("#toast")) {
    app.innerHTML = '<main id="stage" aria-live="off"></main><div id="toast" role="status" aria-live="polite"></div>';
  }
  return app.querySelector("#stage");
})();

/* ---------------- helpers ---------------- */
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => (typeof u === "string" && /^https:\/\//i.test(u) ? u : "");
/* Image and video sources: repo paths (images/...), or the URLs a host bundler
   swaps them for (/assets/x.webp, https://, blob:, data:image). Nothing else. */
const localPath = u => (typeof u === "string" && !u.includes("..") &&
  (/^[\w./-]+$/.test(u) || /^https:\/\/[^\s"'<>]+$/i.test(u) || /^blob:[^\s"'<>]+$/i.test(u) || /^data:(image|video)\/[\w.+-]+;base64,[\w+/=]+$/i.test(u)) ? u : "");
const num = n => Number(n || 0).toLocaleString("en");
const money = n => `${esc((E && E.currency) || "")} ${num(n)}`;
const pctOff = it => (it.was && it.was > it.price ? Math.round((1 - it.price / it.was) * 100) : 0);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const host = u => { try { return new URL(u).hostname.replace(/^(www|en-ae)\./, ""); } catch { return ""; } };
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch { /* no haptics */ } };
const uniq = a => [...new Set(a.filter(Boolean))];

/* Every picture gets a chain of sources. If one fails the next loads; if all fail
   the frame shows its emoji on ink. Never a blank box. */
const pic = (srcs, alt, cls = "") => {
  const s = uniq(srcs.map(localPath));
  return s.length ? `<img class="${cls}" src="${esc(s[0])}" data-alt="${esc(s.slice(1).join("|"))}" alt="${esc(alt)}" decoding="async" draggable="false">` : "";
};
document.addEventListener("error", e => {
  const t = e.target;
  if (!t || t.tagName !== "IMG") return;
  const rest = (t.dataset.alt || "").split("|").filter(Boolean);
  if (rest.length) { t.dataset.alt = rest.slice(1).join("|"); t.src = rest[0]; return; }
  t.classList.add("dead");
  const f = t.closest(".frame");
  if (f) { f.classList.add("dead"); if (story.el && story.el.contains(f)) storyRebuild(); }
}, true);

/* ---------------- cooking: no edition ---------------- */
const cookingHTML = () => `<section class="scr cooking" aria-labelledby="h-cook">
  <div class="cook-emoji" aria-hidden="true">🍳</div>
  <h1 class="mega" id="h-cook" tabindex="-1">Still<br>cooking.</h1>
  <p class="lede">Muse writes today's drop every morning. It isn't here yet.</p>
  <div class="cta-bar"><button type="button" class="btn primary" data-act="reload">Try again</button></div></section>`;
if (!E || !Array.isArray(E.outfits) || !E.outfits.length) {
  stage.innerHTML = cookingHTML();
  stage.addEventListener("click", e => { if (e.target.closest('[data-act="reload"]')) location.reload(); });
  return;
}

/* ---------------- model ---------------- */
const SLOT = {
  discounts: { label: "Deep discounts", e: "💸" },
  drops: { label: "Hot right now", e: "🔥" },
  hot: { label: "Hot right now", e: "🔥" },
  gaps: { label: "New for you", e: "✨" },
  personal: { label: "Made for you", e: "✨" }
};
const slotMeta = s => SLOT[s] || { label: s, e: "👕" };
const CAT_E = { Tops: "👕", Bottoms: "👖", Shoes: "👟", Extras: "🕶️" };
/* TasteLab feedback model. Kept field-for-field so Muse reads the same round. */
const VERDICTS = [{ v: "accept", e: "😍", label: "Love it" }, { v: "maybe", e: "🤔", label: "Maybe" }, { v: "reject", e: "👎", label: "Not me" }];
const TAGS = [{ id: "ai-slop", label: "🤖 Looks fake" }, { id: "too-generic", label: "🥱 Too generic" }, { id: "too-busy", label: "🌀 Too busy" },
  { id: "off-brand", label: "🙅 Not my style" }, { id: "wrong-tone", label: "🎭 Wrong vibe" }, { id: "too-pricey", label: "💰 Too pricey" }];
const DIRS = [{ v: "on_track", e: "🎯", label: "More like this" }, { v: "refine", e: "🔧", label: "Close" }, { v: "rethink", e: "🔄", label: "Rethink" }];
const catOf = it => {
  if (it.cat) return it.cat;
  const n = `${it.name} ${it.size || ""}`.toLowerCase();
  if (/sneaker|shoe|loafer|boot|sandal|slide|trainer/.test(n)) return "Shoes";
  if (/jean|pant|trouser|cargo|short|chino|jogger/.test(n)) return "Bottoms";
  if (/tee|t-shirt|shirt|polo|hoodie|sweat|knit|jacket|overshirt|blazer|top|vest/.test(n)) return "Tops";
  return "Extras";
};
const shotsOf = o => {
  if (Array.isArray(o.shots) && o.shots.length) return o.shots.filter(s => s && s.src).map(s => ({ src: s.src, cap: s.scene || s.kind || "" }));
  const sc = o.scenes || {};
  return [["editorial", sc.editorial], ["studio", sc.studio], ["realLife", sc.realLife]].filter(([k]) => o[k]).map(([k, cap]) => ({ src: o[k], cap: cap || "" }));
};
const looks = E.outfits.map((o, i) => {
  const meta = slotMeta(o.slot);
  const items = (o.items || []).map((it, j) => ({ ...it, id: `${o.slot}-${j}`, look: i, cat: catOf(it) }));
  const sum = items.reduce((a, it) => a + it.price, 0);
  const was = items.reduce((a, it) => a + (it.was && it.was > it.price ? it.was : it.price), 0);
  const shots = shotsOf(o);
  for (const it of items) if (it.onYou) shots.push({ src: it.onYou, cap: `${CAT_E[it.cat] || "👕"} On you: ${it.brand}` });
  const cover = uniq([...shots.map(s => s.src), ...items.map(it => it.img)]);
  return { i, slot: o.slot, meta, name: o.name || meta.label, tagline: o.tagline || "", why: o.why || "",
    total: Number.isFinite(o.total) ? o.total : sum, was, saved: Math.max(0, was - sum), items, shots, cover,
    isNew: items.filter(it => it.isNew).length };
});
const ALL = looks.flatMap(l => l.items);
const byId = Object.fromEntries(ALL.map(it => [it.id, it]));
const lookBySlot = s => looks.find(l => l.slot === s);
const offPct = l => (l.was && l.saved ? Math.round(l.saved / l.was * 100) : 0);
const portrait = uniq([E.portrait, "images/portrait-zara-editorial.webp", ...looks[0].cover]);
const profile = L.profile || {};

/* ---------------- state + cloud (same shape as v3) ---------------- */
const KEY = `saitec:${E.date}`;
const HI_KEY = "saitec:onboarded";
const OPEN_KEY = `saitec:opened:${E.date}`;
const S = { bag: [], verdict: {}, tags: {}, notes: {}, calib: null, direction: null, submittedAt: 0, updatedAt: 0 };
const flag = k => { try { return localStorage.getItem(k) === "1"; } catch { return false; } };
const setFlag = k => { try { localStorage.setItem(k, "1"); } catch { /* memory only */ } };

const adopt = d => {
  if (!d || typeof d !== "object") return;
  const isSlot = k => looks.some(l => l.slot === k), obj = o => (o && typeof o === "object" ? Object.entries(o) : []);
  S.bag = Array.isArray(d.bag) ? d.bag.filter(id => byId[id]) : [];
  S.verdict = Object.fromEntries(obj(d.verdict).filter(([k, v]) => isSlot(k) && VERDICTS.some(x => x.v === v)));
  S.tags = Object.fromEntries(obj(d.tags).filter(([k, v]) => isSlot(k) && Array.isArray(v)).map(([k, v]) => [k, v.filter(t => TAGS.some(x => x.id === t))]));
  S.notes = Object.fromEntries(obj(d.notes).filter(([k, v]) => isSlot(k) && typeof v === "string").map(([k, v]) => [k, v.slice(0, 600)]));
  S.calib = [1, 2, 3, 4, 5].includes(d.calib) ? d.calib : null;
  S.direction = DIRS.some(x => x.v === d.direction) ? d.direction : null;
  S.submittedAt = Number(d.submittedAt) || 0;
  S.updatedAt = Number(d.updatedAt) || 0;
};
try { adopt(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { /* storage unavailable: run in memory */ }

const bagItems = () => S.bag.map(id => byId[id]).filter(Boolean);
const musePayload = () => {
  const items = bagItems();
  return {
    round_id: `saitec-${E.date}`, edition: E.date, market: E.market, currency: E.currency,
    direction: S.direction, submitted_at: S.submittedAt ? new Date(S.submittedAt).toISOString() : null,
    items: looks.map(l => ({ id: l.slot, kind: "ui", title: l.name, verdict: S.verdict[l.slot] || null, tags: S.tags[l.slot] || [], notes: S.notes[l.slot] || "" })),
    questions: [{ id: "push", prompt: (E.calibration || {}).prompt || "", spectrum_value: S.calib }],
    bag: items.map(it => ({ brand: it.brand, name: it.name, price: it.price, size: it.size, url: it.url })),
    bag_total: items.reduce((a, it) => a + it.price, 0)
  };
};
let cloud = null, pushTimer = 0, pushing = false, pushDirty = false;
const snapshotS = () => ({ bag: [...S.bag], verdict: { ...S.verdict }, tags: { ...S.tags }, notes: { ...S.notes }, calib: S.calib, direction: S.direction,
  submittedAt: S.submittedAt, updatedAt: S.updatedAt, edition: E.date, round: musePayload() });
const save = () => {
  S.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(snapshotS())); } catch { /* ignore */ }
  if (cloud) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 600); }
};
async function push() {
  if (!cloud) return;
  if (pushing) { pushDirty = true; return; }
  pushing = true;
  try { await cloud.set(snapshotS()); } catch { /* stays on device */ }
  pushing = false;
  if (pushDirty) { pushDirty = false; push(); }
}
async function initCloud() {
  try {
    if (!window.claude || typeof window.claude.use !== "function") return;
    const db = await window.claude.use("db");
    if (!db) return;
    const doc = db.doc(`feedback/${E.date}`);
    const snap = await doc.get();
    const fromCache = !!(snap.metadata && snap.metadata.fromCache);
    cloud = doc;
    if (snap.exists) {
      const d = snap.data();
      if ((Number(d.updatedAt) || 0) > S.updatedAt) {
        adopt(d);
        try { localStorage.setItem(KEY, JSON.stringify(snapshotS())); } catch { /* ignore */ }
        paintBagCount();
      } else if (S.updatedAt > (Number(d.updatedAt) || 0)) push();
    } else if (!fromCache && S.updatedAt) push();
  } catch { /* stay local */ }
}

/* ---------------- shared bits ---------------- */
const dateLabel = (() => {
  const d = new Date(`${E.date}T12:00:00`);
  return isNaN(d) ? esc(E.date) : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
})();
const wordmark = `<span class="wordmark" aria-label="Saitec">saitec<i></i></span>`;
const bagCount = () => S.bag.length;
const bagBtn = (cls = "") => `<button type="button" class="bagbtn glass ${cls}" data-go="bag" aria-label="Bag, ${bagCount()} pieces">🛍️<b class="bagn" data-n="${bagCount()}">${bagCount() || ""}</b></button>`;
function paintBagCount() {
  $$(".bagbtn").forEach(b => { const n = bagCount(); b.setAttribute("aria-label", `Bag, ${n} pieces`); const x = $(".bagn", b); x.textContent = n || ""; x.dataset.n = n; x.classList.remove("bump"); void x.offsetWidth; x.classList.add("bump"); });
}
let toastT = 0;
function toast(msg, undo) {
  const t = $("#toast");
  t.innerHTML = `<span>${msg}</span>${undo ? `<button type="button" data-act="undo">Undo</button>` : ""}`;
  t.classList.add("on");
  toast.undo = undo || null;
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove("on"); toast.undo = null; }, undo ? 4200 : 2200);
}

/* ================= THE MACHINE =================
   route: hi | hold | cards | look/<slot> | bag | done
   guards: no onboarding yet -> hi. Hold shows once per edition. */
const DEPTH = { hi: 0, hold: 1, cards: 2, look: 3, bag: 4, done: 5 };
const M = { route: "", look: 0, dealt: false, fromCards: false };
const parse = h => {
  const [r, arg] = String(h || "").replace(/^#/, "").split("/");
  if (r === "look" && lookBySlot(arg)) return { r, look: lookBySlot(arg).i };
  return DEPTH[r] !== undefined && r !== "look" ? { r } : null;
};
const homeRoute = () => (!flag(HI_KEY) ? "hi" : !flag(OPEN_KEY) ? "hold" : "cards");
function guard(p) {
  if (!p) return { r: homeRoute() };
  if (!flag(HI_KEY) && p.r !== "hi") return { r: "hi" };
  if (p.r === "hold" && flag(OPEN_KEY)) return { r: "cards" };
  if (p.r === "hi" && flag(HI_KEY)) return { r: homeRoute() };
  return p;
}
const hashOf = p => `#${p.r}${p.r === "look" ? `/${looks[p.look].slot}` : ""}`;
function go(r, opts = {}) {
  const p = guard({ r, look: opts.look });
  const h = hashOf(p);
  if (opts.replace || location.hash === h) { history.replaceState(null, "", h); render(p); }
  else location.hash = h;
}
addEventListener("hashchange", () => render(guard(parse(location.hash))));

const SCREENS = { hi: hiHTML, hold: holdHTML, cards: cardsHTML, look: lookHTML, bag: bagHTML, done: doneHTML };
const MOUNT = { hi: mountHi, hold: mountHold, cards: mountCards, look: mountLook, bag: () => {}, done: mountDone };
let leaving = null;
function render(p) {
  const key = p.r === "look" ? `look/${p.look}` : p.r;
  if (key === M.route && $(".scr", stage)) return;
  const from = M.route.split("/")[0];
  const back = from && DEPTH[p.r] < DEPTH[from];
  /* came to a look from the cards? then "back" pops history instead of pushing */
  M.fromCards = p.r === "look" && (from === "cards" || (from === "look" && M.fromCards));
  M.route = key; if (p.r === "look") M.look = p.look;
  storyStop(); holdStop();
  $("#toast").classList.remove("on"); toast.undo = null;
  const old = $(".scr:not(.out)", stage);
  const wrap = document.createElement("div");
  wrap.innerHTML = SCREENS[p.r]();
  const el = wrap.firstElementChild;
  el.classList.add(back ? "in-back" : "in");
  if (old) {
    if (leaving) leaving.remove();
    old.classList.add("out", back ? "out-back" : "out-fwd");
    old.setAttribute("inert", ""); old.setAttribute("aria-hidden", "true");
    leaving = old;
    setTimeout(() => { if (old === leaving) leaving = null; old.remove(); }, reduced() ? 0 : 380);
  }
  stage.appendChild(el);
  document.title = { hi: "Saitec", hold: "Saitec · Today", cards: "Saitec · Pick a drop", look: `Saitec · ${looks[M.look].meta.label}`, bag: "Saitec · Bag", done: "Saitec · Done" }[p.r];
  MOUNT[p.r](el, { back, from });
  const h = $("[data-focus]", el) || $("h1", el);
  if (h && from) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
}

/* ---------------- 1. onboarding (first run only) ----------------
   Orient, don't educate. Three screens, the aha is screen 2: the deck itself. */
const HI = [
  { v: () => `<div class="hi-pic ph" data-e="👋">${pic(portrait, "You, in today's light", "fill")}</div>`,
    h: `Hi ${esc(profile.name || "Sai")} 👋`, p: "Your own store. Fresh every morning." },
  { v: () => `<div class="hi-fan">${looks.slice(0, 3).map((l, k) => `<div class="fan-card ph" data-e="${l.meta.e}" style="--k:${k}">${pic(l.cover, "", "fill")}<span class="chip glass">${l.meta.e} ${esc(l.meta.label)}</span></div>`).join("")}</div>`,
    h: "Three drops.<br>Every day.", p: "💸 Deals. 🔥 What's hot. ✨ What you don't own yet." },
  { v: () => `<div class="hi-sizes">${(profile.sizes || []).slice(0, 3).map((s, k) => `<div class="size-chip" style="--k:${k}"><i>${["👕", "👖", "👟"][k] || "📏"}</i><b>${esc(s.value)}</b></div>`).join("")}<div class="size-chip lock" style="--k:3"><i>🔒</i><b>You decide</b></div></div>`,
    h: "All on you.", p: "Your sizes, your face. Nothing is ever bought without your OK." }
];
function hiHTML() {
  return `<section class="scr hi" aria-labelledby="h-hi" aria-roledescription="onboarding">
    <header class="bar">${wordmark}<button type="button" class="ghost" data-act="hi-skip">Skip</button></header>
    <div class="hi-track" id="hiTrack" style="--k:0">
      ${HI.map((s, k) => `<div class="hi-slide" aria-hidden="${k ? "true" : "false"}">${s.v()}<div class="hi-copy"><h1 class="mega" ${k === 0 ? 'id="h-hi"' : ""}>${s.h}</h1><p class="lede">${s.p}</p></div></div>`).join("")}
    </div>
    <div class="cta-bar"><div class="dots" aria-hidden="true">${HI.map((_, k) => `<i class="${k ? "" : "on"}"></i>`).join("")}</div>
      <button type="button" class="btn primary" data-act="hi-next" id="hiNext">Next <span class="arr">→</span></button></div></section>`;
}
function mountHi(el) {
  let k = 0, x0 = null;
  const track = $("#hiTrack", el), next = $("#hiNext", el);
  const set = n => {
    k = Math.max(0, Math.min(HI.length - 1, n));
    track.style.setProperty("--k", k);
    $$(".hi-slide", el).forEach((s, i) => { s.setAttribute("aria-hidden", i === k ? "false" : "true"); s.classList.toggle("on", i === k); });
    $$(".dots i", el).forEach((d, i) => d.classList.toggle("on", i === k));
    next.innerHTML = k === HI.length - 1 ? `Let's go <span class="arr">✨</span>` : `Next <span class="arr">→</span>`;
    buzz(6);
  };
  $$(".hi-slide", el)[0].classList.add("on");
  el.hiNext = () => (k < HI.length - 1 ? set(k + 1) : finishHi());
  track.addEventListener("pointerdown", e => { x0 = e.clientX; });
  track.addEventListener("pointerup", e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 44) set(k + (dx < 0 ? 1 : -1)); });
  el.addEventListener("keydown", e => { if (e.key === "ArrowRight") set(k + 1); if (e.key === "ArrowLeft") set(k - 1); });
}
function finishHi() { setFlag(HI_KEY); go("hold", { replace: true }); }

/* ---------------- 2. hold to open (once per edition) ----------------
   Felt state: anticipation, like pressing a wax seal. Whole screen is the target
   (no precision), ring shows progress, letting go early springs back. Keyboard
   and screen readers: Enter or Space opens at once. */
const HOLD_MS = 700;
const hold = { t0: 0, p: 0, raf: 0, el: null, done: false };
function holdHTML() {
  const l0 = looks[0];
  const film = E.splash && localPath(E.splash.video) ? `<video class="fill" src="${esc(E.splash.video)}" ${E.splash.poster ? `poster="${esc(localPath(E.splash.poster))}"` : ""} muted playsinline loop autoplay preload="auto"></video>` : "";
  return `<section class="scr hold" aria-labelledby="h-hold">
    <div class="hold-bg ph" data-e="✨">${film || pic(uniq([...l0.cover, ...portrait]), "", "fill")}</div>
    <div class="shade"></div>
    <header class="bar on-dark">${wordmark}<span class="pill glass-dark">${dateLabel}</span></header>
    <div class="hold-copy"><h1 class="mega" id="h-hold">Today's<br>drop is in.</h1>
      <p class="lede">${looks.map(l => l.meta.e).join(" ")} ${looks.length} looks, all on you.</p></div>
    <div class="hold-zone">
      <button type="button" class="ring" id="ring" aria-label="Open today's drop. Press and hold, or press Enter.">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle class="trk" cx="60" cy="60" r="54"/><circle class="prg" cx="60" cy="60" r="54" pathLength="100"/></svg>
        <span class="ring-core" aria-hidden="true">👆</span>
      </button>
      <p class="hint" id="holdHint" aria-live="polite">Press and hold</p>
    </div></section>`;
}
function holdPaint() {
  const el = hold.el; if (!el) return;
  el.style.setProperty("--p", hold.p.toFixed(3));
}
function holdStop() { cancelAnimationFrame(hold.raf); hold.raf = 0; }
function mountHold(el) {
  hold.el = el; hold.p = 0; hold.done = false; holdPaint();
  const hint = $("#holdHint", el), ring = $("#ring", el);
  const tick = now => {
    hold.p = Math.min(1, (now - hold.t0) / HOLD_MS);
    holdPaint();
    if (hold.p >= 1) return openDay();
    hold.raf = requestAnimationFrame(tick);
  };
  const down = e => {
    if (hold.done || (e.button !== undefined && e.button > 0)) return;
    if (e.target.closest(".bar")) return;
    holdStop();
    hold.t0 = performance.now() - hold.p * HOLD_MS;
    el.classList.add("pressing"); hint.textContent = "Keep holding…"; buzz(8);
    hold.raf = requestAnimationFrame(tick);
  };
  const up = () => {
    if (hold.done || !el.classList.contains("pressing")) return;
    holdStop(); el.classList.remove("pressing");
    if (hold.p > 0.08) { hint.textContent = "Almost. Hold a little longer."; el.classList.remove("nudge"); void el.offsetWidth; el.classList.add("nudge"); }
    const p0 = hold.p, t0 = performance.now();
    const back = now => { const k = Math.min(1, (now - t0) / 260); hold.p = p0 * (1 - (1 - Math.pow(1 - k, 3))); holdPaint(); if (k < 1 && !el.classList.contains("pressing")) hold.raf = requestAnimationFrame(back); };
    hold.raf = requestAnimationFrame(back);
  };
  el.addEventListener("pointerdown", down);
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => el.addEventListener(t, up));
  el.addEventListener("contextmenu", e => e.preventDefault());
  ring.addEventListener("click", e => { if (e.detail === 0) openDay(); });
  ring.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDay(); } });
}
function openDay() {
  if (hold.done) return;
  hold.done = true; holdStop(); hold.p = 1; holdPaint();
  const el = hold.el;
  el.classList.remove("pressing"); el.classList.add("burst");
  buzz([12, 40, 18]);
  setFlag(OPEN_KEY);
  M.dealt = false;
  setTimeout(() => go("cards", { replace: true }), reduced() ? 0 : 420);
}

/* ---------------- 3. three cards ----------------
   The home. Three choices only (Hick). One accent badge, on the deal (Von Restorff). */
function cardHTML(l) {
  /* the orange % badge belongs to the deals card only (Von Restorff) */
  const off = l.slot === "discounts" ? offPct(l) : 0;
  const flagTxt = off ? `−${off}%` : l.isNew ? `${l.isNew} new` : l.slot === "gaps" ? "Not in your closet" : "";
  return `<button type="button" class="card" data-look="${l.i}" style="--i:${l.i}" aria-label="${esc(l.meta.label)}. ${esc(l.tagline)} ${esc(E.currency)} ${l.total}${off ? `, ${off}% off` : ""}. Open.">
    <div class="ph card-pic" data-e="${l.meta.e}">${pic(l.cover, "", "fill")}</div>
    ${flagTxt ? `<span class="flag ${off ? "hot" : "glass"}">${esc(flagTxt)}</span>` : ""}
    <div class="card-foot glass-dark">
      <span class="card-e" aria-hidden="true">${l.meta.e}</span>
      <span class="card-t"><b>${esc(l.meta.label)}</b><span>${money(l.total)} · ${l.items.length} pieces</span></span>
      <span class="card-go" aria-hidden="true">→</span>
    </div></button>`;
}
function cardsHTML() {
  return `<section class="scr cards ${M.dealt ? "" : "dealing"}" aria-labelledby="h-cards">
    <header class="bar">${wordmark}${bagBtn()}</header>
    <div class="cards-head"><h1 class="title" id="h-cards">Pick a drop.</h1><span class="pill">${dateLabel}</span></div>
    <div class="deck" id="deck">${looks.map(cardHTML).join("")}</div>
    <div class="dots deck-dots" aria-hidden="true">${looks.map((_, k) => `<i class="${k === M.look ? "on" : ""}"></i>`).join("")}</div>
    <p class="deck-why" id="deckWhy">${esc(looks[M.look].why || looks[M.look].tagline)}</p></section>`;
}
function mountCards(el, { back }) {
  const deck = $("#deck", el), cards = $$(".card", el);
  let cur = M.look;
  const paint = () => {
    const mid = deck.scrollLeft + deck.clientWidth / 2;
    let best = 0, bd = 1e9;
    cards.forEach((c, k) => {
      const cx = c.offsetLeft + c.offsetWidth / 2, d = (cx - mid) / c.offsetWidth;
      const cl = Math.max(-1, Math.min(1, d));
      c.style.setProperty("--d", cl.toFixed(3)); c.style.setProperty("--a", Math.abs(cl).toFixed(3));
      if (Math.abs(d) < bd) { bd = Math.abs(d); best = k; }
    });
    if (best !== cur) {
      cur = best; M.look = best; buzz(4);
      $$(".deck-dots i", el).forEach((d, k) => d.classList.toggle("on", k === best));
      const w = $("#deckWhy", el); w.textContent = looks[best].why || looks[best].tagline; w.classList.remove("swap"); void w.offsetWidth; w.classList.add("swap");
    }
  };
  deck.addEventListener("scroll", () => requestAnimationFrame(paint), { passive: true });
  const centre = (k, smooth) => { const c = cards[k]; if (c) deck.scrollTo({ left: c.offsetLeft - (deck.clientWidth - c.offsetWidth) / 2, behavior: smooth ? "smooth" : "auto" }); };
  M.centre = k => centre(k, true);
  requestAnimationFrame(() => { centre(M.look, false); paint(); });
  if (M.resize) removeEventListener("resize", M.resize);
  M.resize = () => centre(cur, false);
  addEventListener("resize", M.resize, { passive: true });
  if (!M.dealt) { M.dealt = true; setTimeout(() => el.classList.remove("dealing"), reduced() ? 0 : 1100); }
  el.addEventListener("keydown", e => { if (e.key === "ArrowRight") centre(Math.min(cards.length - 1, cur + 1), true); if (e.key === "ArrowLeft") centre(Math.max(0, cur - 1), true); });
  if (back) { const c = cards[M.look]; if (c) { c.classList.add("landed"); } }
}
function openCard(card) {
  const i = Number(card.dataset.look);
  /* a peeking side card slides to the centre first; the centred card opens */
  if (i !== M.look && M.centre) { M.centre(i); buzz(4); return; }
  buzz(10);
  card.classList.add("pressed");
  /* the card grows into the page: a quick FLIP clone so the photo never jumps */
  if (!reduced()) {
    const r = card.getBoundingClientRect(), s = stage.getBoundingClientRect();
    const g = document.createElement("div");
    g.className = "ghost-card";
    g.innerHTML = $(".card-pic", card).outerHTML;
    Object.assign(g.style, { left: `${r.left - s.left}px`, top: `${r.top - s.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    stage.appendChild(g);
    requestAnimationFrame(() => { g.classList.add("grow"); });
    setTimeout(() => g.remove(), 620);
  }
  go("look", { look: i });
}

/* ---------------- 4. look page (PDP) ----------------
   Story up top (tap sides, hold to pause), then: name, price, pieces, ONE fold for why,
   your call, next look. One primary action, in the thumb zone. */
const lookInBag = l => l.items.every(it => S.bag.includes(it.id));
function piecesHTML(l) {
  return l.items.map(it => {
    const on = S.bag.includes(it.id), off = pctOff(it), url = safeUrl(it.url);
    return `<li class="piece">
      <div class="ph piece-pic" data-e="${CAT_E[it.cat] || "👕"}">${pic([it.img, it.onYou], `${it.brand} ${it.name}`, "fit")}</div>
      <div class="piece-t"><span class="brand">${esc(it.brand)}${it.isNew ? ` <em class="new">New</em>` : ""}</span><b>${esc(it.name)}</b>
        <span class="price"><b class="num">${money(it.price)}</b>${off ? `<s class="num">${money(it.was)}</s><em class="off">−${off}%</em>` : ""}</span>
        <span class="size">${esc(it.size || "")}${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(host(url))} ↗</a>` : ""}</span></div>
      <button type="button" class="add ${on ? "on" : ""}" data-act="add" data-id="${it.id}" aria-pressed="${on}" aria-label="${on ? "Remove" : "Add"} ${esc(it.name)} ${on ? "from" : "to"} bag">${on ? "✓" : "+"}</button>
    </li>`;
  }).join("");
}
function rateHTML(l) {
  const v = S.verdict[l.slot], tg = S.tags[l.slot] || [];
  return `<div class="rate-row" role="group" aria-label="Your call on this look">${VERDICTS.map(x => `<button type="button" class="vote ${v === x.v ? "on" : ""}" data-act="vote" data-v="${x.v}" aria-pressed="${v === x.v}"><i>${x.e}</i><span>${x.label}</span></button>`).join("")}</div>
    <div class="tags ${v && v !== "accept" ? "open" : ""}" role="group" aria-label="What's off?">${TAGS.map(t => `<button type="button" class="tag ${tg.includes(t.id) ? "on" : ""}" data-act="tag" data-t="${t.id}" aria-pressed="${tg.includes(t.id)}">${t.label}</button>`).join("")}</div>`;
}
function ctaHTML(l) {
  return lookInBag(l)
    ? `<button type="button" class="btn primary done" data-go="bag">✓ In your bag · Open bag <span class="arr">→</span></button>`
    : `<button type="button" class="btn primary" data-act="add-look">Add the look · <span class="num">${money(l.items.filter(it => !S.bag.includes(it.id)).reduce((a, it) => a + it.price, 0))}</span></button>`;
}
function lookHTML() {
  const l = looks[M.look], off = offPct(l), nx = looks[(l.i + 1) % looks.length];
  const frames = l.shots.length ? l.shots : [{ src: l.cover[0] || "", cap: "" }];
  const reasons = l.items.flatMap(it => (it.reasons || []).slice(0, 2));
  return `<section class="scr look" aria-labelledby="h-look">
    <header class="bar float"><button type="button" class="round glass" data-go="cards" aria-label="Back to the three drops">←</button>${bagBtn()}</header>
    <div class="story" id="story" aria-roledescription="photo story" aria-label="${esc(l.meta.label)} photos">
      ${frames.map((f, k) => `<figure class="frame ph ${k ? "" : "on"}" data-e="${l.meta.e}">${pic([f.src, ...l.cover], `${l.meta.label}, photo ${k + 1}`, "fill")}${f.cap ? `<figcaption class="glass-dark">${esc(f.cap)}</figcaption>` : ""}</figure>`).join("")}
      <div class="bars" aria-hidden="true">${frames.map(() => `<i><b></b></i>`).join("")}</div>
      <button type="button" class="tapzone prev" data-act="prev" aria-label="Previous photo"></button>
      <button type="button" class="tapzone next" data-act="next" aria-label="Next photo"></button>
    </div>
    <div class="sheet">
      <div class="look-head">
        <span class="chip">${l.meta.e} ${esc(l.meta.label)}</span>
        <h1 class="title" id="h-look">${esc(l.tagline || l.name)}</h1>
        <div class="price-row"><b class="big num">${money(l.total)}</b>${l.saved ? `<s class="num">${money(l.was)}</s><em class="off">−${off}%</em>` : ""}</div>
      </div>
      <ul class="pieces" id="pieces">${piecesHTML(l)}</ul>
      ${reasons.length || l.why ? `<details class="why"><summary><span>Why it's a good buy</span><i aria-hidden="true">👇</i></summary>
        <div class="why-body">${l.why ? `<p class="why-lead">${esc(l.why)}</p>` : ""}<ul>${reasons.map(r => `<li>${esc(r)}</li>`).join("")}</ul>
        <p class="fine">Prices checked ${esc(E.date)} on the shop pages. Photos of you are previews; product photos are the truth.</p></div></details>` : ""}
      <div class="rate"><h2 class="h2">Your call?</h2><div id="rate">${rateHTML(l)}</div></div>
      <button type="button" class="next-look" data-act="next-look"><span class="ph nl-pic" data-e="${nx.meta.e}">${pic(nx.cover, "", "fill")}</span><span><small>Next drop</small><b>${nx.meta.e} ${esc(nx.meta.label)}</b></span><span class="arr">→</span></button>
    </div>
    <div class="cta-bar glass" id="lookCta">${ctaHTML(l)}</div></section>`;
}
/* story player */
const story = { el: null, k: 0, t: 0, raf: 0, paused: false, dur: 4200 };
function storyFrames() { return story.el ? $$(".frame:not(.dead)", story.el) : []; }
function storyShow(k) {
  const fs = storyFrames(); if (!fs.length) return;
  story.k = (k + fs.length) % fs.length; story.t = performance.now();
  fs.forEach((f, i) => f.classList.toggle("on", i === story.k));
  $$(".bars i", story.el).forEach((b, i) => { b.classList.toggle("seen", i < story.k); b.style.setProperty("--b", i < story.k ? 1 : 0); });
}
function storyRebuild() {
  const n = storyFrames().length;
  const bars = $(".bars", story.el); if (!bars) return;
  bars.innerHTML = Array.from({ length: Math.max(1, n) }, () => "<i><b></b></i>").join("");
  bars.hidden = n < 2;
  storyShow(Math.min(story.k, Math.max(0, n - 1)));
}
function storyLoop(now) {
  if (!story.el) return;
  if (!story.paused && !reduced() && storyFrames().length > 1) {
    const p = (now - story.t) / story.dur;
    const bar = $$(".bars i", story.el)[story.k];
    if (bar) bar.style.setProperty("--b", Math.min(1, p).toFixed(3));
    if (p >= 1) storyShow(story.k + 1);
  } else story.t = now - (Number(($$(".bars i", story.el)[story.k] || { style: { getPropertyValue: () => 0 } }).style.getPropertyValue("--b")) || 0) * story.dur;
  story.raf = requestAnimationFrame(storyLoop);
}
function storyStop() { cancelAnimationFrame(story.raf); story.el = null; }
function mountLook(el) {
  story.el = $("#story", el); story.k = 0; story.paused = false;
  storyRebuild(); story.raf = requestAnimationFrame(storyLoop);
  let pressT = 0, longPress = false;
  story.el.addEventListener("pointerdown", () => { longPress = false; pressT = setTimeout(() => { longPress = true; story.paused = true; story.el.classList.add("paused"); }, 220); });
  const release = () => { clearTimeout(pressT); if (story.paused) { story.paused = false; story.el.classList.remove("paused"); } };
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => story.el.addEventListener(t, release));
  story.el.addEventListener("click", e => { if (longPress) { e.stopPropagation(); e.preventDefault(); longPress = false; } }, true);
  /* pause when the story scrolls out of view */
  if ("IntersectionObserver" in window) new IntersectionObserver(([en]) => { story.paused = en.intersectionRatio < 0.5; }, { threshold: [0, 0.5, 1] }).observe(story.el);
  el.addEventListener("keydown", e => {
    if (e.target.closest("input,textarea")) return;
    if (e.key === "ArrowRight") storyShow(story.k + 1);
    if (e.key === "ArrowLeft") storyShow(story.k - 1);
  });
  /* the bar goes glassy once the photo has scrolled under it */
  const st = story.el;
  el.addEventListener("scroll", () => el.classList.toggle("scrolled", el.scrollTop > st.offsetHeight - 90), { passive: true });
}
function repaintLook() {
  const el = $(".scr.look:not(.out)", stage); if (!el) return;
  const l = looks[M.look];
  $("#pieces", el).innerHTML = piecesHTML(l);
  $("#lookCta", el).innerHTML = ctaHTML(l);
}

/* ---------------- 5. bag ---------------- */
function bagHTML() {
  const items = bagItems(), total = items.reduce((a, it) => a + it.price, 0);
  const saved = items.reduce((a, it) => a + (pctOff(it) ? it.was - it.price : 0), 0);
  return `<section class="scr bag" aria-labelledby="h-bag">
    <header class="bar"><button type="button" class="round" data-act="back" aria-label="Back">←</button><h1 class="title sm" id="h-bag">Bag 🛍️</h1><span></span></header>
    ${items.length ? `<ul class="bag-list">${items.map(it => { const url = safeUrl(it.url); return `<li class="bag-row">
        <div class="ph piece-pic" data-e="${CAT_E[it.cat] || "👕"}">${pic([it.img, it.onYou], `${it.brand} ${it.name}`, "fit")}</div>
        <div class="piece-t"><span class="brand">${esc(it.brand)}</span><b>${esc(it.name)}</b><span class="price"><b class="num">${money(it.price)}</b><span class="size">${esc(it.size || "")}</span></span></div>
        <div class="bag-acts">${url ? `<a class="shop" href="${esc(url)}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(it.name)} at ${esc(host(url))}">Shop ↗</a>` : ""}
          <button type="button" class="x" data-act="rm" data-id="${it.id}" aria-label="Remove ${esc(it.name)}">✕</button></div></li>`; }).join("")}</ul>
      <div class="total"><span>${items.length} ${items.length === 1 ? "piece" : "pieces"}${saved ? `<em>You save ${money(saved)}</em>` : ""}</span><b class="big num">${money(total)}</b></div>
      <p class="fine center">🔒 Saitec never buys. Each Shop link opens the store, and you decide.</p>`
    : `<div class="empty"><div class="empty-e" aria-hidden="true">🛍️</div><h2 class="h2">Nothing yet.</h2><p class="lede">Tap + on a piece you like.</p>
        <button type="button" class="btn ghost-btn" data-go="cards">See the drops</button></div>`}
    <div class="day"><h2 class="h2">How was today?</h2>
      <div class="dirs" role="group" aria-label="How was today">${DIRS.map(d => `<button type="button" class="dir ${S.direction === d.v ? "on" : ""}" data-act="dir" data-v="${d.v}" aria-pressed="${S.direction === d.v}"><i>${d.e}</i><span>${d.label}</span></button>`).join("")}</div></div>
    <div class="cta-bar glass"><button type="button" class="btn primary" data-act="send">${S.submittedAt ? "Send again" : "Send to Muse"} <span class="arr">🚀</span></button></div></section>`;
}

function repaintBag() {
  const old = $(".scr.bag:not(.out)", stage); if (!old) return;
  const y = old.scrollTop, w = document.createElement("div");
  w.innerHTML = bagHTML();
  const el = w.firstElementChild;
  old.replaceWith(el); el.scrollTop = y;
}

/* ---------------- 6. done: the peak and the end ---------------- */
function doneHTML() {
  const items = bagItems(), loved = Object.values(S.verdict).filter(v => v === "accept").length;
  const total = items.reduce((a, it) => a + it.price, 0);
  const COLS = ["#ff4d00", "#0b0b0c", "#3556c8", "#1f9a3c", "#ffffff"];
  return `<section class="scr done" aria-labelledby="h-done">
    <div class="confetti" aria-hidden="true">${Array.from({ length: 28 }, (_, k) => `<i style="--x:${(k * 37) % 100};--r:${(k * 53) % 360};--d:${(k % 7) * 60};--c:${COLS[k % COLS.length]}"></i>`).join("")}</div>
    <div class="done-body">
      <div class="done-e" aria-hidden="true">✨</div>
      <h1 class="mega" id="h-done">That's<br>today.</h1>
      <p class="lede">Muse is already on tomorrow's drop.</p>
      <div class="done-chips">
        <span class="pill">🛍️ ${items.length ? `${items.length} picked · ${money(total)}` : "Nothing picked"}</span>
        ${loved ? `<span class="pill">😍 ${loved} loved</span>` : ""}
        ${S.direction ? `<span class="pill">${DIRS.find(d => d.v === S.direction).e} ${DIRS.find(d => d.v === S.direction).label}</span>` : ""}
      </div>
    </div>
    <div class="cta-bar"><button type="button" class="btn primary" data-go="cards">Back to the drops</button><p class="fine center">See you tomorrow morning 👋</p></div></section>`;
}
function mountDone() { buzz([10, 30, 10, 30, 20]); }

/* ---------------- actions ---------------- */
function toggle(id, force) {
  const on = S.bag.includes(id), want = force === undefined ? !on : force;
  if (want === on) return false;
  S.bag = want ? [...S.bag, id] : S.bag.filter(x => x !== id);
  save(); paintBagCount(); return true;
}
stage.addEventListener("click", e => {
  const card = e.target.closest(".card");
  if (card) return openCard(card);
  const g = e.target.closest("[data-go]");
  if (g) { e.preventDefault(); return g.dataset.go === "cards" && M.fromCards ? history.back() : go(g.dataset.go); }
  const a = e.target.closest("[data-act]");
  if (!a) return;
  const act = a.dataset.act, l = looks[M.look];
  switch (act) {
    case "hi-next": { const el = a.closest(".scr"); if (el && el.hiNext) el.hiNext(); break; }
    case "hi-skip": finishHi(); break;
    case "prev": storyShow(story.k - 1); break;
    case "next": storyShow(story.k + 1); break;
    case "add": {
      const id = a.dataset.id, on = !S.bag.includes(id); toggle(id);
      buzz(on ? 10 : 6);
      a.classList.toggle("on", on); a.textContent = on ? "✓" : "+"; a.setAttribute("aria-pressed", on);
      a.classList.remove("pop"); void a.offsetWidth; a.classList.add("pop");
      $("#lookCta").innerHTML = ctaHTML(l);
      toast(on ? `Added ${esc(byId[id].brand)} 🛍️` : "Removed", on ? null : () => { toggle(id, true); repaintLook(); });
      break;
    }
    case "add-look": {
      const added = l.items.filter(it => toggle(it.id, true));
      buzz([10, 30, 14]); repaintLook();
      $$(".add.on", stage).forEach((b, k) => { b.style.setProperty("--k", k); b.classList.add("pop"); });
      toast(`${l.meta.e} Look added · ${added.length} pieces`, () => { added.forEach(it => toggle(it.id, false)); repaintLook(); });
      break;
    }
    case "vote": {
      const v = a.dataset.v;
      S.verdict[l.slot] = S.verdict[l.slot] === v ? undefined : v;
      if (!S.verdict[l.slot]) delete S.verdict[l.slot];
      if (S.verdict[l.slot] === "accept") delete S.tags[l.slot];
      save(); buzz(8);
      $("#rate").innerHTML = rateHTML(l);
      const b = $(`.vote[data-v="${v}"]`, stage); if (b) b.classList.add("pop");
      break;
    }
    case "tag": {
      const t = a.dataset.t, cur = S.tags[l.slot] || [];
      S.tags[l.slot] = cur.includes(t) ? cur.filter(x => x !== t) : [...cur, t];
      save(); a.classList.toggle("on"); a.setAttribute("aria-pressed", a.classList.contains("on")); buzz(5);
      break;
    }
    case "next-look": go("look", { look: (l.i + 1) % looks.length }); break;
    case "rm": {
      const id = a.dataset.id, row = a.closest(".bag-row"); toggle(id, false); buzz(6);
      row.classList.add("gone");
      setTimeout(repaintBag, reduced() ? 0 : 240);
      toast("Removed", () => { toggle(id, true); repaintBag(); });
      break;
    }
    case "dir": S.direction = S.direction === a.dataset.v ? null : a.dataset.v; save(); buzz(8);
      $$(".dir", stage).forEach(b => { const on = b.dataset.v === S.direction; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      break;
    case "send": S.submittedAt = Date.now(); save(); if (cloud) push(); go("done"); break;
    case "back": history.length > 1 ? history.back() : go("cards"); break;
    case "reload": location.reload(); break;
  }
});
$("#toast").addEventListener("click", e => { if (e.target.closest('[data-act="undo"]') && toast.undo) { const u = toast.undo; toast.undo = null; u(); $("#toast").classList.remove("on"); buzz(6); } });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const r = M.route.split("/")[0];
  if (r === "look" || r === "bag" || r === "done") go("cards");
});

/* ---------------- boot ---------------- */
const hot = window.claude && window.claude.hot;
function start(saved) {
  if (saved && typeof saved === "object" && Number.isInteger(saved.look)) M.look = Math.max(0, Math.min(looks.length - 1, saved.look));
  if (saved && saved.dealt) M.dealt = true;
  const p = guard(parse(location.hash));
  history.replaceState(null, "", hashOf(p));
  render(p);
  initCloud();
}
try { if (hot && hot.snapshot) hot.snapshot(() => ({ look: M.look, dealt: true })); } catch { /* ignore */ }
if (hot && typeof hot.ready === "function") hot.ready(start); else start((hot && hot.data) || {});
})();
