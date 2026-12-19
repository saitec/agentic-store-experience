/* Saitec engine. Reads window.EDITION (today) and window.LIBRARY (long-lived)
   and assembles the store. No build step. Nothing here changes day to day. */
(() => {
"use strict";

const E = window.EDITION;
const L = window.LIBRARY || {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $("#app");

/* ---------------- helpers ---------------- */
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = u => (typeof u === "string" && /^https:\/\//i.test(u) ? u : "");
const num = n => Number(n || 0).toLocaleString("en");
const money = n => `${esc(E.currency)} ${num(n)}`;
const pctOff = it => (it.was && it.was > it.price ? Math.round((1 - it.price / it.was) * 100) : 0);
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const host = u => { try { return new URL(u).hostname.replace(/^(www|en-ae)\./, ""); } catch { return ""; } };

const P = {
  today: '<path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/><circle cx="12" cy="12" r="4"/>',
  store: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  you: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.2-6 8-6s6.800 2 8 6"/>',
  bag: '<path d="M5 8h14l-1 12.500H6L5 8Z"/><path d="M9 8V6.500a3 3 0 0 1 6 0V8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
  heart: '<path d="M12 20.500s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.600a4.300 4.300 0 0 1 7.500 2.700c0 5.600-7.500 10.200-7.500 10.200Z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  out: '<path d="M8 16 16 8M9 8h7v7"/>',
  expand: '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
  sort: '<path d="M7 5v14M7 19l-3-3M7 19l3-3M17 19V5M17 5l-3 3M17 5l3 3"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6.500A2.500 2.500 0 0 0 13.500 4h-7A2.500 2.500 0 0 0 4 6.500v7A2.500 2.500 0 0 0 6.500 16H8"/>',
  trash: '<path d="M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13"/>'
};
const ico = (n, s = 22, cls = "") =>
  `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;

/* ---------------- guard: no edition ---------------- */
if (!E || !Array.isArray(E.outfits) || !E.outfits.length) {
  $("#view-today").innerHTML = `<div class="pad" style="padding-top:24px"><div class="empty"><div class="h2">No edition yet.</div>
    <p class="sub">data/edition.js is missing or has no outfits. Muse writes it on the next run.</p></div></div>`;
  return;
}

/* ---------------- model ---------------- */
const SLOT = {
  discounts: { label: "Deep discounts", short: "Deals", e: "💸" },
  drops: { label: "Hot right now", short: "Hot", e: "🔥" },
  hot: { label: "Hot right now", short: "Hot", e: "🔥" },
  gaps: { label: "New for your wardrobe", short: "New for you", e: "🧩" },
  personal: { label: "Made for you", short: "For you", e: "✨" }
};
const slotMeta = s => SLOT[s] || { label: s, short: s, e: "👕" };
const CAT_E = { Tops: "👕", Bottoms: "👖", Shoes: "👟", Extras: "🕶️" };
/* TasteLab feedback model: verdicts, quick tags, notes, spectrum, direction. */
const VERDICTS = [{ v: "accept", e: "😍", label: "Accept" }, { v: "maybe", e: "🤔", label: "Maybe" }, { v: "reject", e: "👎", label: "Reject" }];
const TAGS = [{ id: "ai-slop", label: "🤖 Looks fake" }, { id: "too-generic", label: "🥱 Too generic" }, { id: "too-busy", label: "🌀 Too busy" },
  { id: "off-brand", label: "🙅 Not me" }, { id: "wrong-tone", label: "🎭 Wrong vibe" }, { id: "too-pricey", label: "💰 Too pricey" }];
const DIRS = [{ v: "on_track", e: "🎯", label: "On track", sub: "More like today" }, { v: "refine", e: "🔧", label: "Refine", sub: "Close. Fix what I flagged" },
  { v: "rethink", e: "🔄", label: "Rethink", sub: "Wrong direction. Start fresh" }];
const catOf = it => {
  if (it.cat) return it.cat;
  const n = `${it.name} ${it.size || ""}`.toLowerCase();
  if (/sneaker|shoe|loafer|boot|sandal|slide|trainer/.test(n)) return "Shoes";
  if (/jean|pant|trouser|cargo|short|chino|jogger|denim straight/.test(n)) return "Bottoms";
  if (/tee|t-shirt|shirt|polo|hoodie|sweat|knit|jacket|overshirt|blazer|top|vest/.test(n)) return "Tops";
  return "Extras";
};
const shotsOf = o => {
  if (Array.isArray(o.shots) && o.shots.length) return o.shots.filter(s => s && s.src);
  const sc = o.scenes || {};
  const out = [];
  if (o.video) out.push({ src: o.video, kind: "Film", scene: sc.video || "", video: true });
  if (o.editorial) out.push({ src: o.editorial, kind: "Editorial", scene: sc.editorial || "" });
  if (o.studio) out.push({ src: o.studio, kind: "Studio", scene: sc.studio || "" });
  if (o.realLife) out.push({ src: o.realLife, kind: "Street + details", scene: sc.realLife || "" });
  return out;
};
const looks = E.outfits.map((o, i) => {
  const items = (o.items || []).map((it, j) => ({ ...it, id: `${o.slot}-${j}`, look: i, slot: o.slot, cat: catOf(it) }));
  const sum = items.reduce((a, it) => a + it.price, 0);
  const was = items.reduce((a, it) => a + (it.was && it.was > it.price ? it.was : it.price), 0);
  const total = Number.isFinite(o.total) ? o.total : sum;
  return { i, slot: o.slot, meta: slotMeta(o.slot), name: o.name, tagline: o.tagline || "", why: o.why || "", total, was, saved: Math.max(0, was - sum),
    items, shots: shotsOf(o), n: String(i + 1).padStart(2, "0") };
});
const extras = (E.store || []).map((it, k) => ({ ...it, id: `x-${k}`, look: null, slot: it.slot || "drops", cat: catOf(it) }));
const ALL = [...looks.flatMap(l => l.items), ...extras];
const byId = Object.fromEntries(ALL.map(it => [it.id, it]));
const shops = [...new Set(ALL.map(it => host(it.url)).filter(Boolean))];

/* ---------------- state ---------------- */
const KEY = `saitec:${E.date}`;
const S = { bag: [], verdict: {}, tags: {}, notes: {}, calib: null, direction: null, submittedAt: 0, updatedAt: 0 };
const UI = { tab: "today", drop: 0, shot: looks.map(() => 0), filter: "all", sort: 0, q: "", pal: "wear", sw: 0 };
const TABS = ["today", "store", "you", "bag"];
const SORTS = ["Today's order", "Biggest cut", "Lowest price"];

const adopt = d => {
  if (!d || typeof d !== "object") return;
  S.bag = Array.isArray(d.bag) ? d.bag.filter(id => byId[id]) : [];
  const isSlot = k => looks.some(l => l.slot === k), obj = o => (o && typeof o === "object" ? Object.entries(o) : []);
  S.verdict = Object.fromEntries(obj(d.verdict).filter(([k, v]) => isSlot(k) && VERDICTS.some(x => x.v === v)));
  S.tags = Object.fromEntries(obj(d.tags).filter(([k, v]) => isSlot(k) && Array.isArray(v)).map(([k, v]) => [k, v.filter(t => TAGS.some(x => x.id === t))]));
  S.notes = Object.fromEntries(obj(d.notes).filter(([k, v]) => isSlot(k) && typeof v === "string").map(([k, v]) => [k, v.slice(0, 600)]));
  S.calib = [1, 2, 3, 4, 5].includes(d.calib) ? d.calib : null;
  S.direction = DIRS.some(x => x.v === d.direction) ? d.direction : null;
  S.submittedAt = Number(d.submittedAt) || 0;
  S.updatedAt = Number(d.updatedAt) || 0;
};
try { adopt(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { /* storage unavailable: run in memory */ }

let cloud = null, cloudState = "local", pushTimer = 0, pushing = false, pushDirty = false;
const snapshotS = () => ({ bag: [...S.bag], verdict: { ...S.verdict }, tags: { ...S.tags }, notes: { ...S.notes }, calib: S.calib, direction: S.direction,
  submittedAt: S.submittedAt, updatedAt: S.updatedAt, edition: E.date, round: musePayload() });
const save = () => {
  S.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(snapshotS())); } catch { /* ignore */ }
  if (cloud) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 700); }
};
async function push() {
  if (!cloud) return;
  if (pushing) { pushDirty = true; return; }
  pushing = true;
  try { await cloud.set(snapshotS()); setCloud("cloud"); }
  catch { setCloud("local"); }
  pushing = false;
  if (pushDirty) { pushDirty = false; push(); }
}
function setCloud(s) { cloudState = s; const el = $("#syncLine"); if (el) el.textContent = syncText(); }
const syncText = () => cloudState === "cloud" ? "☁️ Saved for Muse" : "📱 Saved on this device";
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
        sync();
        setCloud("cloud");
      } else if (S.updatedAt > (Number(d.updatedAt) || 0)) push();
      else setCloud("cloud");
    } else if (!fromCache && S.updatedAt) push();
    else if (!fromCache) setCloud("cloud");
  } catch { /* stay local */ }
}

/* ---------------- shared bits ---------------- */
const prodImg = it => `<img src="${esc(it.img || "")}" alt="${esc(it.brand)} ${esc(it.name)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-fb="${esc(it.brand)}|${esc(it.name)}">`;
const fbTile = (brand, name) => `<div class="fb"><b>${esc(brand)}</b><span>${esc(name)}</span></div>`;
document.addEventListener("error", e => {
  const t = e.target;
  if (!t || t.tagName !== "IMG") return;
  if (t.dataset.fb !== undefined) {
    const [b, n] = t.dataset.fb.split("|");
    const d = document.createElement("div");
    d.innerHTML = fbTile(b, n || "");
    t.replaceWith(d.firstChild);
  } else t.style.visibility = "hidden";
}, true);

const onYouOf = it => it.onYou ? { src: it.onYou, full: true } : (it.look != null ? (() => { const sh = looks[it.look].shots; const pick = sh.find(x => /studio/i.test(x.kind)) || sh.find(x => !x.video); return pick ? { src: pick.src } : null; })() : null);
const mediaHTML = it => { const oy = onYouOf(it);
  return oy ? `<span class="oy ${oy.full ? "full" : "c-" + esc(it.cat)}"><img src="${esc(oy.src)}" alt="${esc(it.name)} on ${esc(L.profile?.name || "you")}" loading="lazy" decoding="async"></span><span class="shopimg">${prodImg(it)}</span>` : prodImg(it); };
const flipBtn = it => onYouOf(it) ? `<button type="button" class="flip" data-act="flip" aria-label="Switch between on you and the shop photo" aria-pressed="false"></button>` : "";
const priceHTML = it => `<div class="price"><b class="num">${money(it.price)}</b>${pctOff(it) ? `<s class="num">${money(it.was)}</s>` : ""}</div>`;
const tagHTML = it => {
  const t = [];
  if (pctOff(it)) t.push(`<span class="chip hot num">-${pctOff(it)}%</span>`);
  if (it.isNew) t.push(`<span class="chip dark">New in</span>`);
  return t.length ? `<div class="tags">${t.join("")}</div>` : "";
};
const addBtn = (it, cls = "add") => `<button type="button" class="${cls}" data-act="add" data-id="${it.id}" aria-pressed="${S.bag.includes(it.id)}" aria-label="${S.bag.includes(it.id) ? "Remove" : "Add"} ${esc(it.name)}">${ico("plus", 20, "i-plus")}${ico("check", 20, "i-check")}</button>`;
const card = it => `<div class="prod">
  <button type="button" class="prod-open" data-act="item" data-id="${it.id}" aria-label="${esc(it.brand)} ${esc(it.name)}, ${money(it.price)}">
    <div class="ph">${mediaHTML(it)}${tagHTML(it)}</div>
    <div class="prod-info"><div class="br">${CAT_E[it.cat] || ""} ${esc(it.brand)}</div>${priceHTML(it)}<div class="sz">${esc(it.size || "")}</div></div>
  </button>${flipBtn(it)}${addBtn(it)}</div>`;

let toastT = 0;
const toast = m => { const t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 1800); };

const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch { /* ignore */ } };
function countUp(el) {
  const to = +el.dataset.count; if (!Number.isFinite(to)) return;
  if (reduced()) { el.textContent = num(to); return; }
  const t0 = performance.now(), dur = 650;
  const step = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = num(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function burst(from, emoji) { // a few emoji float up from a button
  if (reduced() || !from.animate) return;
  const r = from.getBoundingClientRect(), a = app.getBoundingClientRect();
  for (let i = 0; i < 6; i++) {
    const p = document.createElement("span"); p.className = "fx"; p.textContent = emoji;
    p.style.left = `${r.left - a.left + r.width / 2}px`; p.style.top = `${r.top - a.top + r.height / 2}px`;
    app.appendChild(p);
    const dx = (Math.random() - .5) * 110, dy = -70 - Math.random() * 90, rot = (Math.random() - .5) * 70;
    p.animate([{ transform: "translate(-50%,-50%) scale(.4)", opacity: 1 }, { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(1.25) rotate(${rot}deg)`, opacity: 0 }],
      { duration: 750 + Math.random() * 350, easing: "cubic-bezier(.2,.7,.2,1)", delay: i * 35 }).onfinish = () => p.remove();
  }
}
function flyToBag(from) { // a dot travels from the button to the bag tab
  const tab = $('#tabs [data-tab="bag"]'); if (reduced() || !from || !tab || !from.animate) return;
  const r = from.getBoundingClientRect(), t = tab.getBoundingClientRect(), a = app.getBoundingClientRect();
  const d = document.createElement("span"); d.className = "fly"; app.appendChild(d);
  const x0 = r.left - a.left + r.width / 2, y0 = r.top - a.top + r.height / 2, x1 = t.left - a.left + t.width / 2, y1 = t.top - a.top + t.height / 2;
  d.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1 }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 60}px) scale(1.3)`, opacity: 1, offset: .5 },
    { transform: `translate(${x1}px,${y1}px) scale(.3)`, opacity: .2 }], { duration: 520, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => d.remove();
}
function placeThumb(seg) {
  if (!seg) return;
  const on = $('[aria-selected="true"]', seg), th = $(".thumb", seg);
  if (!on || !th || !on.offsetWidth) return;
  th.style.width = on.offsetWidth + "px";
  th.style.transform = `translateX(${on.offsetLeft - 4}px)`;
}
const placeThumbs = () => $$(".seg").forEach(placeThumb);

/* ---------------- top + tabs ---------------- */
function renderChrome() {
  const d = new Date(E.date + "T12:00:00");
  const nice = isNaN(d) ? E.date : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  $("#topMeta").innerHTML = `<b>${esc(nice)}</b>${esc(E.market || "")} · ${esc(E.currency)}`;
  $("#avatarBtn").innerHTML = E.portrait ? `<img src="${esc(E.portrait)}" alt="">` : "";
  const labels = { today: "Today", store: "Store", you: "You", bag: "Bag" };
  $("#tabs").innerHTML = TABS.map(t => `<button type="button" class="tab" data-act="tab" data-tab="${t}" aria-label="${labels[t]}">${ico(t)}<span>${labels[t]}</span>${t === "bag" ? `<i class="badge" id="bagBadge" hidden></i>` : ""}</button>`).join("");
}

/* ---------------- today ---------------- */
function renderToday() {
  const sumAll = looks.reduce((a, l) => a + l.total, 0), savedAll = looks.reduce((a, l) => a + l.saved, 0);
  const cuts = ALL.filter(pctOff).sort((a, b) => pctOff(b) - pctOff(a)).slice(0, 6);
  const news = (E.news || []).filter(n => n && n.title && safeUrl(n.url)).slice(0, 4);
  const cal = E.calibration || { prompt: "How far should tomorrow push?", low: "Safe", high: "Experimental" };
  $("#view-today").innerHTML = `
  <div class="drops" id="dropSeg" role="tablist" aria-label="Today's drops">
    ${looks.map((l, k) => { const cover = (l.shots.find(x => !x.video) || {}).src, off = l.was ? Math.round(l.saved / l.was * 100) : 0;
      return `<button type="button" role="tab" data-act="drop" data-i="${l.i}" aria-selected="${l.i === UI.drop}" aria-label="${esc(l.meta.label)}, ${money(l.total)}" style="--r:${[-4, 3, -2][k % 3]}deg">
        ${cover ? `<img class="dt-bg" src="${esc(cover)}" alt="" decoding="async">` : ""}<span class="dt-e">${l.meta.e}</span>
        ${off ? `<span class="dt-off chip hot num">-${off}%</span>` : ""}
        <span class="dt-t"><b>${esc(l.meta.short)}</b><small class="num">${money(l.total)}</small></span></button>`; }).join("")}</div>
  <div class="pager" id="pager" tabindex="0" aria-label="Looks. Swipe sideways, or use the arrow keys.">
    ${looks.map(l => { const off = l.was ? Math.round(l.saved / l.was * 100) : 0, nw = l.items.filter(it => it.isNew).length, shopsN = new Set(l.items.map(it => host(it.url))).size;
      const tiles = [l.saved ? [`-${off}%`, `${money(l.saved)} saved`, 1] : null, [l.items.length, "pieces"], ["✅", esc(l.items.map(it => (it.size || "").replace(/^(Size|Waist)\s*/i, "")).join(" · "))], nw ? [`🆕 ${nw}`, "new in"] : [shopsN, shopsN === 1 ? "shop" : "shops"]].filter(Boolean);
      return `<article class="page" aria-label="${esc(l.meta.label)}: ${esc(l.name)}"><div class="look" data-look="${l.i}">
      <div class="look-media story">
        ${l.shots.map((sh, k) => sh.video
          ? `<video class="${k === 0 ? "on" : ""}" src="${esc(sh.src)}" muted loop playsinline preload="metadata"></video>`
          : `<img class="${k === 0 ? "on" : ""}" src="${esc(sh.src)}" alt="${esc(L.profile?.name || "You")} in ${esc(l.name)}, ${esc(sh.kind)}" ${l.i === 0 && k === 0 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`).join("")}
        <div class="bars">${l.shots.map(() => `<i><b></b></i>`).join("")}</div>
        <button type="button" class="zone l" data-act="shot" data-dir="-1" data-look="${l.i}" aria-label="Previous photo"></button>
        <button type="button" class="zone r" data-act="shot" data-dir="1" data-look="${l.i}" aria-label="Next photo"></button>
        <div class="cap"><span class="chip" data-cap></span></div>
        <button type="button" class="expand press" data-act="expand" data-look="${l.i}" aria-label="Open photos full screen">${ico("expand", 18)}</button>
      </div>
      <div class="pdp">
        <div class="buy">
          <div class="buy-top"><h2 class="h2">${l.meta.e} ${esc(l.meta.label)}</h2>
            <div class="vd" role="group" aria-label="Rate this look">${VERDICTS.map(x => `<button type="button" data-act="verdict" data-v="${x.v}" data-slot="${esc(l.slot)}" aria-pressed="false" aria-label="${x.label} this look">${x.e}</button>`).join("")}</div></div>
          <div class="buy-price"><b class="amt num"><small>${esc(E.currency)}</small><span data-count="${l.total}">${num(l.total)}</span></b>${l.saved ? `<s class="num">${num(l.was)}</s><span class="chip hot num">-${off}%</span>` : ""}</div>
          <button type="button" class="btn wide" data-act="add-all" data-addall="${l.i}"></button>
        </div>
        <div class="tiles">${tiles.map(t => `<div class="tile${t[2] ? " hot" : ""}"><b class="num">${t[0]}</b><span>${t[1]}</span></div>`).join("")}</div>
        <div class="lines">${l.items.map(it => `<div class="line-item">
          <button type="button" class="th" data-act="item" data-id="${it.id}" aria-label="Open ${esc(it.name)}">${mediaHTML(it)}</button>
          <div class="tx"><div class="br">${CAT_E[it.cat] || ""} ${esc(it.brand)}</div><div class="nm">${esc(it.name)}</div>
            <div class="meta"><b class="num">${money(it.price)}</b>${pctOff(it) ? `<s class="num">${money(it.was)}</s>` : ""}<span>${esc(it.size || "")}</span></div></div>
          <div class="line-acts">${addBtn(it, "mini")}</div></div>`).join("")}</div>
        ${foldHTML("💡 Why it's a good buy", lookReasons(l), true)}
        ${Array.isArray(E.outfits[l.i].compare) && E.outfits[l.i].compare.length ? foldHTML("🏆 How it ranks", E.outfits[l.i].compare.map((c, k) => `<span class="rk"><i>${k + 1}</i><b>${esc(c.name)}</b>${c.note ? `<small>${esc(c.note)}</small>` : ""}<em class="num">${esc(c.score)}</em></span>`)) : ""}
        ${foldHTML("🏷️ Price breakdown", l.items.map(it => `<span class="rk"><b>${esc(it.brand)}</b><small>${esc(it.cat)}</small><em class="num">${money(it.price)}${pctOff(it) ? ` <s>${num(it.was)}</s>` : ""}</em></span>`))}
      </div></div></article>`; }).join("")}
  </div>
  <div class="dots" id="dots" aria-hidden="true">${looks.map(l => `<i class="${l.i === UI.drop ? "on" : ""}"></i>`).join("")}</div>

  <div class="sec" style="padding-top:22px"><div class="stats">
    <div class="stat"><b class="num" data-count="${sumAll}">${num(sumAll)}</b><span>💰 all ${looks.length} looks</span></div>
    <div class="stat"><b class="num" style="color:var(--accent)" data-count="${savedAll}">${num(savedAll)}</b><span>🏷️ saved</span></div>
    <div class="stat"><b class="num" id="cd">--:--</b><span>⏰ next drop</span></div>
  </div></div>

  ${cuts.length ? `<div class="sec"><div class="sec-head"><h2 class="h2">✂️ Biggest cuts</h2><button type="button" class="link" data-act="see" data-filter="discounts">See all</button></div>
    <div class="row">${cuts.map(card).join("")}</div></div>` : ""}

  ${news.length ? `<div class="sec"><div class="sec-head"><h2 class="h2">📰 In the air</h2></div><div class="news">
    ${news.map(n => `<a href="${esc(safeUrl(n.url))}" target="_blank" rel="noopener"><div><div class="t">${esc(n.title)}</div>
      <div class="m">${esc([n.tag, n.source, niceDate(n.date)].filter(Boolean).join(" · "))}</div></div><span class="go">${ico("out", 18)}</span></a>`).join("")}
  </div></div>` : ""}

  <div class="sec"><div class="calib"><h2 class="h2">🎚️ ${esc(cal.prompt)}</h2>
    <div class="scale" role="group" aria-label="${esc(cal.prompt)}">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="num" data-act="calib" data-n="${n}" aria-pressed="false">${n}</button>`).join("")}</div>
    <div class="poles"><span>🛟 ${esc(cal.low)}</span><span>${esc(cal.high)} 🚀</span></div></div></div>

  <p class="fine">✅ Prices checked ${esc(niceDate(E.date))} · 🔒 Nothing bought without your OK</p>
  <p class="fine"><button type="button" class="replay" data-act="splash">▶ Replay today's opening</button></p>`;

  const pager = $("#pager");
  let raf = 0;
  pager.addEventListener("scroll", () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (UI.tab !== "today" || !pager.clientWidth) return;
      const pos = pager.scrollLeft / pager.clientWidth;
      if (!reduced()) $$(".story", pager).forEach((el, k) => { const d = Math.min(1, Math.abs(pos - k)); el.style.transform = `scale(${1 - d * .06})`; });
      const i = Math.max(0, Math.min(looks.length - 1, Math.round(pos)));
      if (i !== UI.drop) { UI.drop = i; paintDrop(); paintShot(i); const amt = $(`.look[data-look="${i}"] [data-count]`); if (amt) countUp(amt); buzz(5); }
    });
  }, { passive: true });
  pager.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); goDrop(UI.drop + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goDrop(UI.drop - 1); }
  });
  looks.forEach(l => paintShot(l.i));
  pager.addEventListener("animationend", e => { // a story bar filled: next shot, looping inside the look
    if (e.animationName !== "fill") return; const el = e.target.closest(".look"); if (!el) return;
    const li = +el.dataset.look; UI.shot[li] = (UI.shot[li] + 1) % looks[li].shots.length; paintShot(li);
  });
  let downAt = 0;
  pager.addEventListener("pointerdown", e => { if (e.target.closest(".story")) { downAt = performance.now(); app.classList.add("hold"); } });
  const up = () => { app.classList.remove("hold"); };
  addEventListener("pointerup", up); addEventListener("pointercancel", up);
  pager.addEventListener("click", e => { if (e.target.closest(".zone") && performance.now() - downAt > 380) e.stopPropagation(); }, true);
}
const niceDate = s => { const d = new Date(s + "T12:00:00"); return isNaN(d) ? (s || "") : d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };

function paintDrop() {
  $$("#pager .look").forEach(el => el.classList.toggle("active", +el.dataset.look === UI.drop));
  $$("#dropSeg button").forEach((b, i) => b.setAttribute("aria-selected", i === UI.drop));
  placeThumb($("#dropSeg"));
  $$("#dots i").forEach((d, i) => d.classList.toggle("on", i === UI.drop));
  $$("#pager video").forEach(v => { const mine = +v.closest(".look").dataset.look === UI.drop && v.classList.contains("on"); mine ? v.play().catch(() => {}) : v.pause(); });
}
function goDrop(i, instant) {
  i = Math.max(0, Math.min(looks.length - 1, i));
  const pager = $("#pager");
  if (!pager) return;
  UI.drop = i; paintDrop();
  pager.scrollTo({ left: i * pager.clientWidth, behavior: instant || reduced() ? "auto" : "smooth" });
}
function paintShot(li) {
  const l = looks[li], el = $(`.look[data-look="${li}"]`);
  if (!el || !l.shots.length) return;
  const k = UI.shot[li] = Math.max(0, Math.min(l.shots.length - 1, UI.shot[li]));
  $$(".look-media img,.look-media video", el).forEach((m, j) => {
    m.classList.toggle("on", j === k);
    if (m.tagName === "IMG" && Math.abs(j - k) <= 1) m.loading = "eager";
    if (m.tagName === "VIDEO") (j === k && li === UI.drop) ? m.play().catch(() => {}) : m.pause();
  });
  $$(".bars i", el).forEach((b, j) => { b.classList.toggle("done", j < k); b.classList.remove("run"); if (j === k) { void b.offsetWidth; b.classList.add("run"); } });
  const s = l.shots[k];
  $("[data-cap]", el).textContent = s.scene ? `📍 ${s.scene.split(",")[0]}` : s.kind;

}
function stepShot(li, dir) {
  const l = looks[li], k = UI.shot[li] + dir;
  if (k >= l.shots.length) { if (li < looks.length - 1) goDrop(li + 1); else { UI.shot[li] = 0; paintShot(li); } return; }
  if (k < 0) { if (li > 0) goDrop(li - 1); return; }
  UI.shot[li] = k; paintShot(li);
}

/* ---------------- store ---------------- */
function filters() {
  const f = [{ k: "all", label: "🛒 All" }];
  [...new Set(ALL.map(it => it.slot))].forEach(s => f.push({ k: s, label: `${slotMeta(s).e} ${slotMeta(s).short}` }));
  ["Tops", "Bottoms", "Shoes", "Extras"].forEach(c => { if (ALL.some(it => it.cat === c)) f.push({ k: c, label: `${CAT_E[c]} ${c}` }); });
  return f;
}
function storeList() {
  const q = UI.q.trim().toLowerCase();
  let list = ALL.filter(it => (UI.filter === "all" || it.slot === UI.filter || it.cat === UI.filter) &&
    (!q || `${it.brand} ${it.name} ${it.cat} ${it.size || ""}`.toLowerCase().includes(q)));
  if (UI.sort === 1) list = [...list].sort((a, b) => pctOff(b) - pctOff(a) || a.price - b.price);
  if (UI.sort === 2) list = [...list].sort((a, b) => a.price - b.price);
  return list;
}
function renderStore() {
  if (!filters().some(f => f.k === UI.filter)) UI.filter = "all";
  $("#view-store").innerHTML = `
  <div class="pad" style="padding-top:6px;padding-bottom:16px"><h1 class="h1">Your store.</h1>
    <p class="sub" style="margin-top:10px">${ALL.length} pieces · ${shops.length} shops · ✅ your size</p></div>
  <label class="search">${ico("search", 20)}<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="Search" aria-label="Search the store" value="${esc(UI.q)}"></label>
  <div class="chips" role="group" aria-label="Filter">${filters().map(f => `<button type="button" class="fchip" data-act="filter" data-k="${esc(f.k)}" aria-pressed="${f.k === UI.filter}">${esc(f.label)}</button>`).join("")}</div>
  <div class="bar"><span id="storeCount" aria-live="polite"></span><button type="button" class="sort" data-act="sort" id="sortBtn">${ico("sort", 18)}<span></span></button></div>
  <div class="pad"><div class="grid" id="grid"></div></div>`;
  $("#q").addEventListener("input", e => { UI.q = e.target.value; paintGrid(); });
  paintGrid();
}
function paintGrid() {
  const list = storeList(), g = $("#grid");
  if (!g) return;
  $$("#view-store .fchip").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === UI.filter));
  $("#storeCount").textContent = `${list.length} ${list.length === 1 ? "piece" : "pieces"}`;
  $("#sortBtn span").textContent = SORTS[UI.sort];
  g.style.display = list.length ? "" : "block";
  g.innerHTML = list.length ? list.map(card).join("") :
    `<div class="empty"><div class="h2">🤷 No match</div><button type="button" class="btn" data-act="clear">Clear</button></div>`;
}

/* ---------------- you ---------------- */
function renderYou() {
  const p = L.profile || {}, pal = p.palette || { wear: [], avoid: [] };
  const scenes = (L.scenes || []), pins = [...(L.pins || [])].sort((a, b) => (b.score || 0) - (a.score || 0));
  const shot = scenes.filter(s => s.sample), todo = scenes.filter(s => !s.sample);
  $("#view-you").innerHTML = `
  <div class="pad" style="padding-top:6px"><h1 class="h1">${esc(p.name || "You")}.</h1></div>
  <div class="sec" style="padding-top:16px"><div class="me">
    ${E.portrait ? `<div class="me-pic"><img src="${esc(E.portrait)}" alt="Portrait of ${esc(p.name || "you")}"></div>` : ""}
    <div class="me-info"><div class="sizes">${(p.sizes || []).map(s => `<div class="size"><span>${esc(s.label)}</span><b>${esc(s.value)}</b></div>`).join("")}</div>
      ${p.budget ? `<span class="chip dark" style="align-self:flex-start">${esc(p.budget)}</span>` : ""}</div></div>
    ${(p.traits || []).length ? `<div class="traits">${p.traits.map(t => `<div class="trait"><span>${esc(t.label)}</span><b>${esc(t.value)}</b></div>`).join("")}</div>` : ""}
</div>

  ${(pal.wear.length || pal.avoid.length) ? `<div class="sec"><h2 class="h2">🎨 Your colours</h2><div class="pal">
    <div class="seg" id="palSeg" role="tablist" aria-label="Colours"><span class="thumb"></span>
      <button type="button" role="tab" data-act="pal" data-k="wear" aria-selected="true">✅ Wear</button>
      <button type="button" role="tab" data-act="pal" data-k="avoid" aria-selected="false">🚫 Avoid</button></div>
    <div class="swatches" id="swatches"></div>
    <div class="pal-row">${E.portrait ? `<span class="ring" id="palRing"><img src="${esc(E.portrait)}" alt=""></span>` : ""}<div class="pal-why" id="palWhy" aria-live="polite"></div></div></div></div>` : ""}

  ${(L.gaps || []).length ? `<div class="sec"><h2 class="h2">🧩 Missing pieces</h2>
    <div class="list">${L.gaps.map((g, i) => `<button type="button" class="li" data-act="gap" aria-expanded="${i === 0}"><span class="ix">${String(i + 1).padStart(2, "0")}</span><div><b>${esc(g.name)}</b><span class="why"><span>${esc(g.why || "")}</span></span></div><i class="chev">${ico("plus", 18)}</i></button>`).join("")}</div></div>` : ""}

  ${(L.wardrobe || []).length ? `<div class="sec"><h2 class="h2">🧺 You own</h2><div class="owned">${L.wardrobe.map(w => `<span class="chip" style="font-size:14px;padding:9px 14px">${CAT_E[w.cat] || "•"} ${esc(w.name)}</span>`).join("")}</div></div>` : ""}

  ${scenes.length ? `<div class="sec"><div class="sec-head"><h2 class="h2">📸 Scenes</h2><span class="sub">${shot.length} shot · ${todo.length} queued</span></div>
    <div class="shots">${shot.map((s, i) => `<button type="button" class="shot press" data-act="scene" data-i="${i}"><div class="im"><img src="${esc(s.sample)}" alt="${esc(s.name)}" loading="lazy" decoding="async"></div>
      <div class="tx"><b>${esc(s.name)}</b><span>💡 ${esc([s.light, s.condition].filter(Boolean).join(" · "))}</span></div></button>`).join("")}
      ${todo.map(s => `<div class="shot todo"><div class="im">⏳ Queued</div><div class="tx"><b>${esc(s.name)}</b><span>${esc([s.light, s.condition].filter(Boolean).join(" · "))}</span></div></div>`).join("")}</div></div>` : ""}

  <div class="sec"><h2 class="h2">📌 Pins</h2>
    ${pins.length ? `<div class="pins">${pins.map(pn => { const u = safeUrl(pn.url); return `<${u ? `a href="${esc(u)}" target="_blank" rel="noopener"` : "div"} class="pin">
      ${pn.img ? `<img src="${esc(pn.img)}" alt="${esc(pn.title || "Pin")}" loading="lazy" decoding="async">` : ""}
      <div class="tx"><b>${esc(pn.title || "Untitled pin")}</b><span>${esc((pn.tags || []).slice(0, 3).join(" · "))}${Number.isFinite(pn.score) ? ` · ${pn.score}` : ""}</span></div></${u ? "a" : "div"}>`; }).join("")}</div>`
      : `<div class="empty"><div class="h2">No pins yet</div><p class="sub">Muse adds five from Pinterest each run.</p></div>`}</div>`;
  paintPal();
}
function paintPal() {
  const pal = L.profile?.palette; if (!pal || !$("#swatches")) return;
  const list = pal[UI.pal] || [];
  UI.sw = Math.max(0, Math.min(list.length - 1, UI.sw));
  $$("#palSeg button").forEach(b => b.setAttribute("aria-selected", b.dataset.k === UI.pal));
  placeThumb($("#palSeg"));
  $("#swatches").innerHTML = list.map((c, i) => `<button type="button" class="sw" data-act="sw" data-i="${i}" aria-pressed="${i === UI.sw}" aria-label="${esc(c.name)}" style="background:${/^#[0-9a-f]{3,8}$/i.test(c.hex) ? c.hex : "#888"}"></button>`).join("");
  const c = list[UI.sw];
  $("#palWhy").innerHTML = c ? `<b>${UI.pal === "wear" ? "✅" : "🚫"} ${esc(c.name)}</b><span>${esc(c.why || "")}</span>` : `<span>Nothing yet.</span>`;
  const ring = $("#palRing"); if (ring && c) { ring.style.setProperty("--c", /^#[0-9a-f]{3,8}$/i.test(c.hex) ? c.hex : "#888"); ring.classList.remove("pop"); void ring.offsetWidth; ring.classList.add("pop"); }
}

/* ---------------- bag ---------------- */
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
function renderBag() {
  const items = bagItems(), total = items.reduce((a, it) => a + it.price, 0);
  const saved = items.reduce((a, it) => a + (pctOff(it) ? it.was - it.price : 0), 0);
  const cal = E.calibration || {};
  $("#view-bag").innerHTML = `
  <div class="pad" style="padding-top:6px"><h1 class="h1">Bag. 🛍️</h1></div>
  <div class="sec" style="padding-top:16px">
  ${items.length ? `<div class="lines">${items.map(it => `<div class="line-item">
      <button type="button" class="th" data-act="item" data-id="${it.id}" aria-label="Open ${esc(it.name)}">${prodImg(it)}</button>
      <div class="tx"><div class="br">${esc(it.brand)}</div><div class="nm">${esc(it.name)}</div>
        <div class="meta"><b class="num">${money(it.price)}</b>${pctOff(it) ? `<s class="num">${money(it.was)}</s>` : ""}<span>${esc(it.size || "")}</span></div></div>
      <div class="line-acts">${safeUrl(it.url) ? `<a class="mini" href="${esc(it.url)}" target="_blank" rel="noopener" aria-label="Open ${esc(it.name)} at ${esc(host(it.url))}">${ico("out", 18)}</a>` : ""}
        <button type="button" class="mini" data-act="add" data-rm="1" data-id="${it.id}" aria-label="Remove ${esc(it.name)}">${ico("trash", 18)}</button></div></div>`).join("")}</div>
    <div class="total"><div class="big"><span>${items.length} ${items.length === 1 ? "piece" : "pieces"}${saved ? `<br>${money(saved)} under list` : ""}</span><b class="num">${money(total)}</b></div>
      <button type="button" class="btn wide" data-act="copy-list">${ico("copy", 18)}Copy the list</button>
      <p>🔒 Nothing is ordered without your OK.</p></div>`
  : `<div class="empty"><div class="h2">Empty</div><p class="sub">Tap ＋ on any piece.</p><button type="button" class="btn" data-act="tab" data-tab="store">Open the store</button></div>`}
  </div>
  <div class="sec"><h2 class="h2">🧪 Teach tomorrow</h2>
    <div class="learn"><ul>
      ${looks.map(l => { const v = VERDICTS.find(x => x.v === S.verdict[l.slot]), tg = (S.tags[l.slot] || []).map(t => (TAGS.find(x => x.id === t) || {}).label).filter(Boolean);
        return `<li><span>${l.meta.e} ${esc(l.meta.short)}</span><button type="button" class="vlink" data-act="rate" data-slot="${esc(l.slot)}">${v ? `${v.e} ${v.label}` : "Not rated"}${tg.length ? `<small>${esc(tg.join(", "))}</small>` : ""}</button></li>`; }).join("")}
      <li><span>🎚️ Push</span><b>${S.calib ? `${S.calib} of 5${S.calib === 1 ? `, ${esc(cal.low || "safe")}` : S.calib === 5 ? `, ${esc(cal.high || "bold")}` : ""}` : "Not set"}</b></li>
      <li><span>🛍️ Picked</span><b>${items.length ? `${items.length} for ${money(total)}` : "Nothing"}</b></li></ul>
    <div class="dirs" role="group" aria-label="Overall direction">${DIRS.map(d => `<button type="button" class="dir" data-act="dir" data-v="${d.v}" aria-pressed="${S.direction === d.v}" title="${d.sub}"><i>${d.e}</i><b>${d.label}</b></button>`).join("")}</div>
    <button type="button" class="btn wide" data-act="submit">${S.submittedAt ? "✅ Sent · Send again" : "🚀 Send to Muse"}</button>
    <p class="sync" id="syncLine">${syncText()}</p></div></div>`;
}

/* ---------------- sync dynamic bits ---------------- */
function sync() {
  $$('[data-act="add"]').forEach(b => {
    if (b.dataset.rm) return;
    const on = S.bag.includes(b.dataset.id);
    b.setAttribute("aria-pressed", on);
    const it = byId[b.dataset.id];
    if (it && !b.classList.contains("btn")) b.setAttribute("aria-label", `${on ? "Remove" : "Add"} ${it.name}`);
    if (b.classList.contains("btn") && it) b.innerHTML = on ? `${ico("check", 18)}In bag` : `${ico("plus", 18)}Add`;
  });
  const badge = $("#bagBadge");
  if (badge) { badge.hidden = !S.bag.length; badge.textContent = S.bag.length; }
  $$('[data-act="verdict"]').forEach(b => b.setAttribute("aria-pressed", S.verdict[b.dataset.slot] === b.dataset.v));
  $$('[data-act="calib"]').forEach(b => b.setAttribute("aria-pressed", +b.dataset.n === S.calib));
  $$("[data-addall]").forEach(b => {
    const l = looks[+b.dataset.addall], all = l.items.every(it => S.bag.includes(it.id));
    b.innerHTML = all ? `${ico("check", 18)}In your bag` : `🛍️ Add all · ${money(l.total)}`;
    b.dataset.all = all ? "1" : "";
  });
  renderBag();
}
function toggleBag(id, silent, from) {
  const it = byId[id]; if (!it) return;
  const i = S.bag.indexOf(id);
  if (i >= 0) S.bag.splice(i, 1); else { S.bag.push(id); flyToBag(from); buzz(8); }
  save(); sync();
  const badge = $("#bagBadge");
  if (badge && !badge.hidden) { badge.classList.remove("bump"); void badge.offsetWidth; badge.classList.add("bump"); }
  if (!silent) toast(i >= 0 ? "Removed" : "🛍️ Added");
}

/* ---------------- tabs + routing ---------------- */
function show(tab, fromHash) {
  if (!TABS.includes(tab)) tab = "today";
  const changed = tab !== UI.tab;
  UI.tab = tab;
  TABS.forEach(t => { const v = $(`#view-${t}`); v.hidden = t !== tab; v.classList.remove("enter"); });
  const v = $(`#view-${tab}`);
  if (changed) { void v.offsetWidth; v.classList.add("enter"); }
  $$("#tabs .tab").forEach(b => b.dataset.tab === tab ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  if (tab === "today") { const p = $("#pager"); if (p) p.scrollLeft = UI.drop * p.clientWidth; paintDrop(); }
  placeThumbs();
  if (!fromHash) { try { if (location.hash !== "#" + tab) history.replaceState(null, "", "#" + tab); } catch { try { location.hash = tab; } catch { /* ignore */ } } }
}
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (TABS.includes(h) && h !== UI.tab) { closeAll(); show(h, true); } });

/* ---------------- sheet ---------------- */
let sheetOpen = false, sheetT = 0, lastFocus = null;
function openSheet(html) {
  clearTimeout(sheetT);
  const sh = $("#sheet"), sc = $("#scrim");
  if (!sheetOpen) lastFocus = document.activeElement;
  $("#sheetBody").innerHTML = html;
  $("#sheetBody").scrollTop = 0;
  sh.hidden = false; sc.hidden = false; sh.style.transform = "";
  void sh.offsetWidth;
  sh.classList.add("on"); sc.classList.add("on");
  sheetOpen = true; app.classList.add("busy");
  sync();
  const c = $(".close", sh); if (c) c.focus({ preventScroll: true });
}
function closeSheet(instant) {
  if (!sheetOpen) return;
  sheetOpen = false; if (!viewerOpen) app.classList.remove("busy");
  const sh = $("#sheet"), sc = $("#scrim");
  sh.style.transform = ""; sh.classList.remove("on", "drag"); sc.classList.remove("on");
  const done = () => { sh.hidden = true; sc.hidden = true; $("#sheetBody").innerHTML = ""; };
  clearTimeout(sheetT);
  if (instant || reduced()) done(); else sheetT = setTimeout(done, 430);
  if (lastFocus && document.contains(lastFocus) && !viewerOpen) { try { lastFocus.focus({ preventScroll: true }); } catch { /* ignore */ } }
}
(() => { // drag the sheet down by its handle
  const g = $("#sheetGrab"), sh = $("#sheet"); let y0 = null, dy = 0;
  g.addEventListener("pointerdown", e => { y0 = e.clientY; dy = 0; sh.classList.add("drag"); try { g.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
  g.addEventListener("pointermove", e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = `translateY(${dy}px)`; });
  const end = () => { if (y0 === null) return; y0 = null; sh.classList.remove("drag"); if (dy > 90) closeSheet(); else sh.style.transform = ""; };
  g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
})();

const sheetHead = (title) => `<div class="sheet-head"><h2 class="h2" id="sheetTitle">${title}</h2>
  <button type="button" class="close press" data-act="close-sheet" aria-label="Close">${ico("x", 20)}</button></div>`;

function lookSheet(li) {
  const l = looks[li]; if (!l) return;
  openSheet(`${sheetHead(`${l.meta.e} ${esc(l.name)}`)}
  <div class="lines">${l.items.map(it => `<div class="line-item">
    <button type="button" class="th" data-act="item" data-id="${it.id}" aria-label="Open ${esc(it.name)}">${prodImg(it)}</button>
    <div class="tx"><div class="br">${CAT_E[it.cat] || ""} ${esc(it.brand)}</div><div class="nm">${esc(it.name)}</div>
      <div class="meta"><b class="num">${money(it.price)}</b>${pctOff(it) ? `<s class="num">${money(it.was)}</s><span class="chip hot num" style="font-size:11px;padding:3px 7px">-${pctOff(it)}%</span>` : ""}<span>${esc(it.size || "")}</span></div></div>
    <div class="line-acts">${addBtn(it, "mini")}</div></div>`).join("")}</div>
  ${foldHTML("💡 Why this look", lookReasons(l))}
  <div class="sheet-foot"><button type="button" class="btn" data-act="add-all" data-addall="${li}"></button></div>`);
}
/* The "why buy" fold. Muse supplies item.reasons (array of short lines) and item.why;
   the engine adds what it can prove from the data: the cut, the size check, colour fit,
   what Sai already owns, and what the piece completes. */
const COLOURS = [["navy", /navy|dark blue|midnight/], ["white", /white|ivory|ecru/], ["charcoal", /charcoal|graphite|dark grey|dark gray/], ["cobalt", /cobalt|royal blue|electric blue/],
  ["green", /green|olive|forest/], ["black", /black/], ["blue", /blue|denim/], ["peach", /peach|apricot/], ["coral", /coral|salmon/], ["tan", /\btan\b|camel|beige|khaki/]];
const colourOf = it => (it.colour || (COLOURS.find(([, re]) => re.test(it.name.toLowerCase())) || [""])[0]).toLowerCase();
function reasonsFor(it) {
  const r = [], pal = (L.profile && L.profile.palette) || { wear: [], avoid: [] }, col = colourOf(it), u = safeUrl(it.url);
  (Array.isArray(it.reasons) ? it.reasons : []).forEach(x => r.push(esc(x)));
  if (it.why) r.push(esc(it.why));
  if (pctOff(it)) r.push(`🏷️ <b>${pctOff(it)}% off.</b> You save ${money(it.was - it.price)}.`);
  const same = ALL.filter(x => x.cat === it.cat);
  if (same.length > 1 && same.every(x => x.price >= it.price)) r.push(`🥇 Cheapest ${esc(it.cat.toLowerCase())} in today's store.`);
  if (it.isNew) r.push("🆕 New in this week.");
  r.push(`📏 <b>${esc(it.size || "Your size")}</b> in stock${u ? ` at ${esc(host(u))}` : ""}, checked ${esc(niceDate(E.date))}.`);
  const w = pal.wear.find(c => c.name.toLowerCase() === col), a = pal.avoid.find(c => c.name.toLowerCase() === col);
  if (w) r.push(`🎨 <b>${esc(w.name)}</b> is one of your colours. ${esc(w.why || "")}`);
  else if (a) r.push(`⚠️ <b>${esc(a.name)}</b> is on your avoid list. ${esc(a.why || "")}`);
  else if (col === "black") r.push("🖤 Black is your baseline. Zero risk.");
  const own = (L.wardrobe || []).find(o => o.cat === it.cat && col && o.name.toLowerCase().includes(col === "blue" || col === "navy" ? "dark" : col));
  if (own) r.push(`🧺 Heads up: you own <b>${esc(own.name.toLowerCase())}</b>. This is a spare, not a new look.`);
  else if (it.slot === "gaps") r.push("🧩 Nothing like it in your wardrobe yet.");
  if (it.look != null) { const l = looks[it.look]; r.push(`🧥 Completes <b>${esc(l.name)}</b>: ${l.items.length} pieces for ${money(l.total)}.`); }
  return r;
}
function lookReasons(l) {
  const r = [];
  if (l.tagline) r.push(esc(l.tagline));
  if (l.why) r.push(esc(l.why));
  if (l.saved) r.push(`🏷️ <b>${money(l.saved)}</b> under list price (${Math.round(l.saved / l.was * 100)}% off).`);
  r.push(`📏 Every piece in your size: ${esc(l.items.map(it => it.size).filter(Boolean).join(" · "))}.`);
  if (L.profile && L.profile.budget) r.push(`💰 ${money(l.total)} total. Your budget: ${esc(L.profile.budget)}.`);
  return r;
}
const foldHTML = (title, lines, open) => lines.length ? `<div class="fold"><button type="button" class="fold-head" data-act="fold" aria-expanded="${!!open}"><b>${title}</b><span class="chip dark num">${lines.length}</span><i class="chev">${ico("plus", 18)}</i></button>
  <div class="fold-body"><ul>${lines.map(x => `<li>${x}</li>`).join("")}</ul></div></div>` : "";

function rateSheet(slot) {
  const l = looks.find(x => x.slot === slot); if (!l) return;
  const cur = S.verdict[slot];
  openSheet(`${sheetHead(cur === "accept" ? "Loved it. 😍" : "What's off?")}
  <div class="vd big" role="group" aria-label="Verdict">${VERDICTS.map(x => `<button type="button" data-act="verdict" data-v="${x.v}" data-slot="${esc(slot)}" data-insheet="1" aria-pressed="${cur === x.v}">${x.e}<small>${x.label}</small></button>`).join("")}</div>
  <div class="tagwrap" role="group" aria-label="Quick tags">${TAGS.map(t => `<button type="button" class="fchip" data-act="tag" data-slot="${esc(slot)}" data-tag="${t.id}" aria-pressed="${(S.tags[slot] || []).includes(t.id)}">${t.label}</button>`).join("")}</div>
  <textarea class="notebox" id="note-${esc(slot)}" data-note="${esc(slot)}" maxlength="600" placeholder="Note (optional)" aria-label="Note for ${esc(l.name)}">${esc(S.notes[slot] || "")}</textarea>
  <div class="sheet-foot"><button type="button" class="btn" data-act="close-sheet">Done</button></div>`);
}
$("#sheetBody").addEventListener("input", e => { const k = e.target.dataset && e.target.dataset.note; if (k) { S.notes[k] = e.target.value.slice(0, 600); save(); } });
function itemSheet(id) {
  const it = byId[id]; if (!it) return;
  const l = it.look != null ? looks[it.look] : null, u = safeUrl(it.url);
  openSheet(`${sheetHead(esc(it.brand))}
  <div class="pd"><div class="ph" style="position:relative">${mediaHTML(it)}${tagHTML(it)}${flipBtn(it)}</div>
    <div class="pd-info"><div class="nm">${esc(it.name)}</div>${priceHTML(it)}
      <div class="facts"><span class="chip dark">${esc(it.size || "Your size")}</span><span class="chip">${esc(it.cat)}</span>${pctOff(it) ? `<span class="chip hot num">Save ${money(it.was - it.price)}</span>` : ""}</div>
</div></div>
  ${foldHTML("💡 Why it's a good buy", reasonsFor(it))}
  ${l && l.shots.length ? `<button type="button" class="onyou press" data-act="onyou" data-look="${l.i}"><span class="im"><img src="${esc((l.shots.find(s => !s.video) || l.shots[0]).src)}" alt=""></span>
    <span><b>👀 See it on you</b><span>${money(l.total)} for the look</span></span>${ico("right", 20)}</button>` : ""}
  <div class="sheet-foot"><button type="button" class="btn" data-act="add" data-id="${it.id}" aria-pressed="false"></button>
    ${u ? `<a class="btn ghost" href="${esc(u)}" target="_blank" rel="noopener">${ico("out", 18)}Shop</a>` : ""}</div>`);
}
function copySheet(title, text) {
  openSheet(`${sheetHead(esc(title))}<p class="sub">Select and copy.</p>
  <textarea class="copybox" id="copyBox" readonly aria-label="${esc(title)}">${esc(text)}</textarea>`);
  const b = $("#copyBox"); if (b) { b.focus(); b.select(); }
}
async function copy(text, title, ok) {
  try { await navigator.clipboard.writeText(text); toast(ok); }
  catch { copySheet(title, text); }
}

/* ---------------- viewer ---------------- */
let viewerOpen = false, V = null, vRaf = 0, vFocus = null;
const SHOT_MS = 5000;
function openViewer(shots, index, title, sub, lookIndex) {
  shots = (shots || []).filter(s => s && s.src);
  if (!shots.length) return;
  closeSheet(true);
  vFocus = document.activeElement;
  const el = $("#viewer");
  V = { shots, i: Math.max(0, Math.min(shots.length - 1, index || 0)), t: 0, last: 0, paused: false, title, sub, lookIndex };
  el.innerHTML = `<div class="v-stage" id="vStage">
      <div class="v-top"><div class="bars">${shots.map(() => "<i><b></b></i>").join("")}</div>
        <div class="v-head"><div class="v-who">${E.portrait ? `<img src="${esc(E.portrait)}" alt="">` : ""}<span>${esc(E.handle || "saitec")}</span><small id="vKind"></small></div>
          <button type="button" data-act="close-viewer" aria-label="Close photos">${ico("x", 20)}</button></div></div>
      <div id="vMedia" style="display:contents"></div></div>
    <div class="v-foot"><div class="tx"><b>${esc(title || "")}</b><span id="vSub"></span></div>
      ${lookIndex != null ? `<button type="button" class="btn press" data-act="viewer-shop" data-look="${lookIndex}">Shop the look</button>` : ""}</div>`;
  el.hidden = false; el.style.transform = "";
  void el.offsetWidth; el.classList.add("on");
  viewerOpen = true; app.classList.add("busy");
  paintViewer();
  $("[data-act='close-viewer']", el).focus({ preventScroll: true });
  cancelAnimationFrame(vRaf); V.last = performance.now(); vRaf = requestAnimationFrame(tick);
}
function paintViewer() {
  if (!V) return;
  const s = V.shots[V.i];
  $("#vMedia").innerHTML = s.video ? `<video src="${esc(s.src)}" muted loop playsinline autoplay></video>` : `<img src="${esc(s.src)}" alt="${esc(V.title || "")}, ${esc(s.kind || "")}">`;
  $("#vKind").textContent = s.kind || "";
  $("#vSub").textContent = [s.scene, V.sub].filter(Boolean).join(" · ");
  $$("#viewer .bars i").forEach((b, j) => { b.classList.toggle("done", j < V.i); b.firstChild.style.width = j < V.i ? "100%" : j === V.i ? `${(V.t / SHOT_MS) * 100}%` : "0"; });
  const nx = V.shots[V.i + 1]; if (nx && !nx.video) { const im = new Image(); im.src = nx.src; }
}
function tick(now) {
  if (!viewerOpen || !V) return;
  const dt = Math.min(100, now - V.last); V.last = now;
  if (!V.paused && !document.hidden && !reduced() && V.shots.length > 1) {
    V.t += dt;
    if (V.t >= SHOT_MS) { if (V.i < V.shots.length - 1) { V.i++; V.t = 0; paintViewer(); } else V.t = SHOT_MS; }
    const b = $$("#viewer .bars i b")[V.i]; if (b) b.style.width = `${Math.min(100, (V.t / SHOT_MS) * 100)}%`;
  }
  vRaf = requestAnimationFrame(tick);
}
function viewerStep(d) {
  if (!V) return;
  const k = V.i + d;
  if (k >= V.shots.length) { closeViewer(); return; }
  if (k < 0) { V.t = 0; paintViewer(); return; }
  V.i = k; V.t = 0; paintViewer();
}
function closeViewer() {
  if (!viewerOpen) return;
  viewerOpen = false; cancelAnimationFrame(vRaf); if (!sheetOpen) app.classList.remove("busy");
  const el = $("#viewer"); el.classList.remove("on"); el.style.transform = "";
  setTimeout(() => { if (!viewerOpen) { el.hidden = true; el.innerHTML = ""; V = null; } }, reduced() ? 0 : 260);
  if (vFocus && document.contains(vFocus)) { try { vFocus.focus({ preventScroll: true }); } catch { /* ignore */ } }
}
(() => { // taps, hold to pause, swipe down to close
  const el = $("#viewer"); let p = null;
  el.addEventListener("pointerdown", e => {
    if (!V || e.target.closest("button,a")) return;
    p = { x: e.clientX, y: e.clientY, t: performance.now(), dy: 0, dx: 0 }; V.paused = true;
    try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });
  el.addEventListener("pointermove", e => {
    if (!p) return; p.dy = e.clientY - p.y; p.dx = e.clientX - p.x;
    if (p.dy > 12 && Math.abs(p.dy) > Math.abs(p.dx)) { el.style.transition = "none"; el.style.transform = `translateY(${p.dy}px) scale(${Math.max(.88, 1 - p.dy / 1600)})`; }
  });
  const end = e => {
    if (!p) return; const q = p; p = null; el.style.transition = ""; if (V) V.paused = false;
    if (e.type === "pointercancel") { el.style.transform = ""; return; }
    if (q.dy > 110 && Math.abs(q.dy) > Math.abs(q.dx)) { closeViewer(); return; }
    el.style.transform = "";
    const held = performance.now() - q.t, moved = Math.hypot(q.dx, q.dy);
    if (Math.abs(q.dx) > 50 && Math.abs(q.dx) > Math.abs(q.dy)) { viewerStep(q.dx < 0 ? 1 : -1); return; }
    if (held < 260 && moved < 12) { const r = el.getBoundingClientRect(); viewerStep((q.x - r.left) / r.width < .36 ? -1 : 1); }
  };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
})();
function closeAll() { closeViewer(); closeSheet(true); }

/* ---------------- actions ---------------- */
app.addEventListener("click", e => {
  if (e.target.id === "scrim") { closeSheet(); return; }
  const b = e.target.closest("[data-act]");
  if (!b || !app.contains(b)) return;
  const a = b.dataset.act, li = +b.dataset.look;
  switch (a) {
    case "tab": closeAll(); show(b.dataset.tab); break;
    case "drop": goDrop(+b.dataset.i); break;
    case "shot": stepShot(li, +b.dataset.dir); break;
    case "expand": { const l = looks[li]; openViewer(l.shots, UI.shot[li], l.name, `${l.meta.label} · ${money(l.total)}`, li); break; }
    case "viewer-shop": closeViewer(); lookSheet(li); break;
    case "onyou": { const l = looks[li]; openViewer(l.shots, 0, l.name, `${l.meta.label} · ${money(l.total)}`, li); break; }
    case "verdict": {
      const sl = b.dataset.slot, v = b.dataset.v, inSheet = !!b.dataset.insheet;
      if (S.verdict[sl] === v && !inSheet) delete S.verdict[sl]; else S.verdict[sl] = v;
      save(); sync();
      b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
      const now = S.verdict[sl];
      if (now === v) { burst(b, (VERDICTS.find(x => x.v === v) || {}).e || "✨"); buzz(10); }
      if (inSheet) { const t = $("#sheetTitle"); if (t) t.textContent = now === "accept" ? "Loved it. 😍" : "What's off?"; }
      else if (now === "maybe" || now === "reject") rateSheet(sl);
      else toast(now === "accept" ? "😍 More like this" : "Cleared");
      break;
    }
    case "rate": rateSheet(b.dataset.slot); break;
    case "tag": {
      const sl = b.dataset.slot, t = b.dataset.tag, cur = S.tags[sl] || [];
      S.tags[sl] = cur.includes(t) ? cur.filter(x => x !== t) : [...cur, t];
      b.setAttribute("aria-pressed", S.tags[sl].includes(t)); save(); renderBag();
      break;
    }
    case "dir": { const v = b.dataset.v; S.direction = S.direction === v ? null : v; save(); sync(); const nb = $(`[data-act="dir"][data-v="${v}"]`); if (S.direction && nb) burst(nb, (DIRS.find(d => d.v === v) || {}).e); break; }
    case "submit": {
      S.submittedAt = Date.now(); save(); if (cloud) { clearTimeout(pushTimer); push(); }
      sync(); copy(JSON.stringify(musePayload(), null, 2), "Feedback for Muse", "🚀 Sent to Muse");
      break;
    }
    case "calib": { const n = +b.dataset.n; S.calib = S.calib === n ? null : n; save(); sync(); if (S.calib) { burst(b, n >= 4 ? "🚀" : n <= 2 ? "🛟" : "👌"); buzz(8); } toast(S.calib ? `🎚️ Push ${S.calib}/5` : "Cleared"); break; }
    case "add": toggleBag(b.dataset.id, false, b); break;
    case "add-all": {
      const l = looks[+b.dataset.addall]; if (!l) break;
      const all = b.dataset.all === "1";
      l.items.forEach(it => { const has = S.bag.includes(it.id); if (all ? has : !has) toggleBag(it.id, true, b); });
      toast(all ? "Removed" : `🛍️ ${l.items.length} added`);
      break;
    }
    case "item": itemSheet(b.dataset.id); break;
    case "close-sheet": closeSheet(); break;
    case "close-viewer": closeViewer(); break;
    case "see": closeAll(); UI.filter = b.dataset.filter; UI.sort = 1; UI.q = ""; if ($("#q")) $("#q").value = ""; paintGrid(); show("store"); $("#view-store").scrollTop = 0; break;
    case "filter": UI.filter = b.dataset.k; paintGrid(); break;
    case "sort": UI.sort = (UI.sort + 1) % SORTS.length; paintGrid(); break;
    case "clear": UI.filter = "all"; UI.q = ""; if ($("#q")) $("#q").value = ""; paintGrid(); break;
    case "gap": { const open = b.getAttribute("aria-expanded") === "true"; $$('#view-you [data-act="gap"]').forEach(x => x.setAttribute("aria-expanded", "false")); b.setAttribute("aria-expanded", String(!open)); break; }
    case "flip": { const box = b.closest(".prod,.ph"); if (box) { const on = box.classList.toggle("flipped"); b.setAttribute("aria-pressed", on); buzz(5); } break; }
    case "splash": openSplash(); break;
    case "fold": b.setAttribute("aria-expanded", String(b.getAttribute("aria-expanded") !== "true")); break;
    case "pal": UI.pal = b.dataset.k; UI.sw = 0; paintPal(); break;
    case "sw": UI.sw = +b.dataset.i; paintPal(); break;
    case "scene": { const sc = (L.scenes || []).filter(s => s.sample); openViewer(sc.map(s => ({ src: s.sample, kind: s.name, scene: [s.light, s.condition].filter(Boolean).join(" · ") })), +b.dataset.i, "Shot library", "", null); break; }
    case "copy-list": {
      const items = bagItems();
      copy(items.map(it => `${it.brand} · ${it.name} · ${it.size || ""} · ${E.currency} ${it.price}\n${it.url || ""}`).join("\n\n") + `\n\nTotal: ${E.currency} ${items.reduce((a, it) => a + it.price, 0)}`, "Your list", "📋 List copied");
      break;
    }
  }
});
$("#homeBtn").addEventListener("click", () => { closeAll(); show("today"); $("#view-today").scrollTo({ top: 0, behavior: reduced() ? "auto" : "smooth" }); });
$("#avatarBtn").addEventListener("click", () => { closeAll(); show("you"); });
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (viewerOpen) closeViewer(); else if (sheetOpen) closeSheet(); return; }
  if (viewerOpen) { if (e.key === "ArrowRight") viewerStep(1); if (e.key === "ArrowLeft") viewerStep(-1); if (e.key === " ") { e.preventDefault(); V.paused = !V.paused; } return; }
  if (sheetOpen && e.key === "Tab") { // keep focus inside the open sheet
    const f = $$("#sheet button,#sheet a[href],#sheet textarea").filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
let rz = 0;
addEventListener("resize", () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { placeThumbs(); const p = $("#pager"); if (p && UI.tab === "today") p.scrollLeft = UI.drop * p.clientWidth; }); });

/* ---------------- countdown ---------------- */
function tickClock() {
  const el = $("#cd"); if (!el) return;
  const now = new Date(), t = new Date(now); t.setHours(9, 30, 0, 0); if (t <= now) t.setDate(t.getDate() + 1);
  const d = Math.floor((t - now) / 1000), p = n => String(n).padStart(2, "0");
  el.textContent = `${p(d / 3600 | 0)}:${p(d / 60 % 60 | 0)}:${p(d % 60)}`;
}

/* ---------------- export + boot ---------------- */
addEventListener("claude:export", e => {
  try { e.detail.setRows("#grid", ALL.map(it => ({ Drop: slotMeta(it.slot).label, Brand: it.brand, Piece: it.name, Size: it.size || "", Price: `${E.currency} ${it.price}`, Was: it.was ? `${E.currency} ${it.was}` : "", Link: it.url || "", "In bag": S.bag.includes(it.id) ? "Yes" : "" }))); } catch { /* ignore */ }
});

/* ---------------- splash: the day opens on a film, then zooms into the store ----------------
   EDITION.splash = { video, poster, title } plays a scroll-scrubbed film (Muse: push into Sai's wardrobe,
   land on today's look). Without a video the three looks pour into each other as a story. */
const SP = { open: false, i: 0, z: 1, p: 0, shown: 0, last: 0, prev: 0, raf: 0, timer: 0, video: null, slides: [], y0: null, yl: 0, moved: false, noFilm: false };
const SPLASH_KEY = `saitec:splash:${E.date}`;
const splashEl = $("#splash");
const splashSeen = () => { try { return localStorage.getItem(SPLASH_KEY) === "1"; } catch { return false; } };
function splashRail(items) {
  return items.map((it, k) => `<span class="sp-chip" style="--k:${k}">${it.img ? `<img src="${esc(it.img)}" alt="">` : `<b>${CAT_E[it.cat] || "👕"}</b>`}</span>`).join("");
}
function paintSplash() {
  const l = looks[SP.i]; if (!l) return;
  const w = $("#spWord");
  w.innerHTML = `<span>${l.meta.e}</span> ${esc(l.meta.short)}`;
  $("#spRail").innerHTML = splashRail(l.items.slice(0, 4));
  $("#spGo").innerHTML = `<span>${money(l.total)}</span><i>↑</i>`;
  $("#spGo").setAttribute("aria-label", `Open ${l.meta.label}, ${E.currency} ${l.total}`);
  $$("#splash .sp-bars i").forEach((b, k) => { b.classList.remove("run"); void b.offsetWidth; b.classList.toggle("done", k < SP.i); b.classList.toggle("run", k === SP.i); });
  w.classList.remove("in"); void w.offsetWidth; w.classList.add("in");
}
function pourTo(i, x, y) {
  const n = SP.slides.length; if (!n) return;
  SP.i = (i + n) % n;
  const all = $$("#splash .sp-img"), img = all[SP.i];
  all.forEach(el => { if (el !== img && +el.style.zIndex < SP.z) el.classList.remove("on"); });
  img.classList.remove("on"); img.style.setProperty("--x", (x == null ? 50 : x) + "%"); img.style.setProperty("--y", (y == null ? 42 : y) + "%");
  img.style.zIndex = ++SP.z; void img.offsetWidth; img.classList.add("on");
  paintSplash(); clearTimeout(SP.timer);
  if (!reduced()) SP.timer = setTimeout(() => SP.open && pourTo(SP.i + 1), 3200);
}
function filmTick(now) {
  if (!SP.open || !SP.video) return;
  const v = SP.video, d = v.duration;
  if (d && isFinite(d) && SP.plain) { // this host cannot seek: just play it through
    $("#spBar").style.transform = `scaleX(${(v.currentTime / d).toFixed(4)})`;
    if (v.ended || v.currentTime >= d - .06 || SP.p >= .5) { closeSplash(); return; }
  } else if (d && isFinite(d)) {
    if (SP.shown > .02 && v.currentTime < .001 && !v.seeking && ++SP.stuck > 20) { SP.plain = true; SP.p = 0; v.play().catch(() => closeSplash()); }
    if (now - SP.last > 1400 && !reduced() && SP.prev) SP.p = Math.min(1, SP.p + (now - SP.prev) / (d * 1000)); // nobody scrolling: it plays itself
    SP.shown += (SP.p - SP.shown) * .22;
    const t = Math.min(d - .05, SP.shown * d);
    if (Math.abs(v.currentTime - t) > .03 && !v.seeking) { try { v.currentTime = t; } catch { /* not ready */ } }
    $("#spBar").style.transform = `scaleX(${SP.shown.toFixed(4)})`;
    if (SP.p >= 1 && SP.shown > .985) { closeSplash(); return; }
  }
  SP.prev = now; SP.raf = requestAnimationFrame(filmTick);
}
function scrub(dp) { SP.p = Math.max(0, Math.min(1, SP.p + dp)); SP.last = performance.now(); }
function openSplash() {
  const sp = E.splash || {};
  SP.slides = looks.map(l => (l.shots.find(s => !s.video) || {}).src).filter(Boolean);
  const film = !!sp.video && !SP.noFilm;
  if (!film && !SP.slides.length) return;
  closeAll(); clearTimeout(SP.timer); cancelAnimationFrame(SP.raf);
  const d = new Date(E.date + "T12:00:00");
  const day = isNaN(d) ? E.date : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  splashEl.innerHTML = `
    <div class="sp-media" id="spMedia">${film
      ? `<video id="spVideo" muted playsinline preload="auto" ${sp.poster ? `poster="${esc(sp.poster)}"` : ""}></video>`
      : SP.slides.map(src => `<img class="sp-img" src="${esc(src)}" alt="" draggable="false">`).join("")}</div>
    <div class="sp-bars">${film ? `<i class="film"><b id="spBar"></b></i>` : SP.slides.map(() => "<i><b></b></i>").join("")}</div>
    <div class="sp-top"><span class="sp-brand">saitec<i></i></span><span class="sp-day">${esc(day)}</span>
      <button type="button" class="sp-skip" data-sp="go" aria-label="Skip to the store">Skip</button></div>
    <div class="sp-foot">
      <h1 class="sp-word" id="spWord">${film ? esc(sp.title || day) : ""}</h1>
      <div class="sp-rail" id="spRail">${film ? splashRail(looks.map(l => l.items[0]).filter(Boolean)) : ""}</div>
      <button type="button" class="sp-go" id="spGo" data-sp="go">${film ? `<span>Open the store</span><i>↑</i>` : ""}</button>
    </div>`;
  splashEl.hidden = false; splashEl.className = film ? "film" : "";
  SP.open = true; SP.p = 0; SP.shown = 0; SP.z = 1; SP.prev = 0; SP.last = performance.now(); SP.video = null;
  app.classList.add("splash"); ["#top", "#views", "#tabs"].forEach(q => { const el = $(q); if (el) el.inert = true; });
  requestAnimationFrame(() => splashEl.classList.add("in"));
  if (film) {
    const v = SP.video = $("#spVideo"); SP.plain = false; SP.stuck = 0;
    const fail = () => { if (SP.video === v) { SP.noFilm = true; openSplash(); } };
    // a blob copy seeks smoothly on any host; fall back to the plain file, then to the story
    fetch(sp.video).then(r => r.ok ? r.blob() : Promise.reject()).then(b => { if (SP.video !== v) return; v.addEventListener("error", () => { v.addEventListener("error", fail, { once: true }); v.src = sp.video; }, { once: true }); v.src = URL.createObjectURL(b); })
      .catch(() => { if (SP.video !== v) return; v.addEventListener("error", fail, { once: true }); v.src = sp.video; });
    $("#spWord").classList.add("in");
    SP.raf = requestAnimationFrame(filmTick);
  } else { SP.i = Math.min(UI.drop, SP.slides.length - 1); pourTo(SP.i); }
  splashEl.tabIndex = -1; splashEl.focus({ preventScroll: true });
}
function closeSplash() {
  if (!SP.open) return;
  const film = !!SP.video;
  SP.open = false; clearTimeout(SP.timer); cancelAnimationFrame(SP.raf);
  try { localStorage.setItem(SPLASH_KEY, "1"); } catch { /* private mode */ }
  ["#top", "#views", "#tabs"].forEach(q => { const el = $(q); if (el) el.inert = false; });
  if (!film && looks[SP.i]) { show("today"); goDrop(SP.i, true); }
  app.classList.remove("splash"); splashEl.classList.add("out");
  const done = () => { if (SP.open) return; splashEl.hidden = true; splashEl.className = ""; splashEl.innerHTML = ""; SP.video = null;
    $$("#view-today .look.active [data-count]").forEach(countUp); };
  if (reduced()) done(); else setTimeout(done, 620);
}
splashEl.addEventListener("click", e => {
  if (!SP.open) return;
  if (e.target.closest('[data-sp="go"]')) { closeSplash(); return; }
  if (SP.moved) return;
  if (SP.video) { scrub(.2); return; }
  const r = splashEl.getBoundingClientRect();
  pourTo(SP.i + (e.clientX - r.left < r.width * .28 ? -1 : 1), (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
});
splashEl.addEventListener("wheel", e => { if (!SP.open) return; e.preventDefault(); if (SP.video) scrub(e.deltaY / 1600); else if (e.deltaY > 30) closeSplash(); }, { passive: false });
splashEl.addEventListener("pointerdown", e => { SP.y0 = e.clientY; SP.yl = e.clientY; SP.moved = false; });
splashEl.addEventListener("pointermove", e => {
  if (SP.y0 == null || !SP.open) return;
  if (Math.abs(e.clientY - SP.y0) > 8) SP.moved = true;
  if (SP.video) { scrub((SP.yl - e.clientY) / (splashEl.clientHeight * 1.2)); SP.yl = e.clientY; }
  else if (SP.y0 - e.clientY > 70) { SP.y0 = null; closeSplash(); }
});
["pointerup", "pointercancel"].forEach(t => splashEl.addEventListener(t, () => { SP.y0 = null; setTimeout(() => { SP.moved = false; }, 0); }));
addEventListener("keydown", e => {
  if (!SP.open) return;
  e.stopImmediatePropagation();
  const onBtn = document.activeElement && document.activeElement.closest && document.activeElement.closest("#splash button");
  if (e.key === "Escape" || e.key === "ArrowUp") { e.preventDefault(); closeSplash(); }
  else if ((e.key === "Enter" || e.key === " ") && onBtn) { /* the button's own click closes it */ }
  else if (e.key === "Enter") { e.preventDefault(); closeSplash(); }
  else if (e.key === "ArrowDown" || e.key === " ") { e.preventDefault(); if (SP.video) scrub(.12); else closeSplash(); }
  else if (e.key === "ArrowRight" && !SP.video) pourTo(SP.i + 1);
  else if (e.key === "ArrowLeft" && !SP.video) pourTo(SP.i - 1);
  else if (e.key === "Tab") { e.preventDefault(); const f = $$("#splash button"); const k = f.indexOf(document.activeElement); (f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length] || f[0]).focus(); }
}, true);

function start(saved) {
  if (saved && typeof saved === "object") {
    if (TABS.includes(saved.tab)) UI.tab = saved.tab;
    if (Number.isInteger(saved.drop)) UI.drop = Math.max(0, Math.min(looks.length - 1, saved.drop));
    if (typeof saved.filter === "string") UI.filter = saved.filter;
    if (Number.isInteger(saved.sort)) UI.sort = saved.sort % SORTS.length;
    if (typeof saved.q === "string") UI.q = saved.q;
  }
  const h = location.hash.slice(1); if (TABS.includes(h)) UI.tab = h;
  renderChrome(); renderToday(); renderStore(); renderYou(); sync();
  const tab = UI.tab; UI.tab = ""; show(tab, true);
  tickClock(); setInterval(tickClock, 1000);
  $$("#view-today [data-count]").forEach(el => { if (!el.closest(".look") || el.closest('.look[data-look="' + UI.drop + '"]')) countUp(el); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeThumbs).catch(() => {});
  initCloud();
  if ((!saved || !Object.keys(saved).length) && (!splashSeen() || /[?&]splash\b/.test(location.search))) openSplash();
}
const hot = window.claude && window.claude.hot;
try { if (hot && hot.snapshot) hot.snapshot(() => ({ tab: UI.tab, drop: UI.drop, filter: UI.filter, sort: UI.sort, q: UI.q })); } catch { /* ignore */ }
if (hot && typeof hot.ready === "function") hot.ready(start); else start((hot && hot.data) || {});
})();
