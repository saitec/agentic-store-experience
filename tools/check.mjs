#!/usr/bin/env node
/* Checks today's edition before it ships. Usage: node tools/check.mjs
 *
 * Every problem prints what is wrong and the exact fix, then what is left to
 * render. It ends with OK or FAILED. Fix every ERROR in data/ or images/, never in the engine. Read
 * every warn: the store still ships, but something is off.
 */
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { srcHash, outHash, readStamp, STAMP } from "./stamp.mjs";
import { audit } from "./renders.mjs";
import { COUNTRIES } from "../web/src/places.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = [];
const err = (where, what, fix) => out.push({ lvl: "ERROR", where, what, fix });
const warn = (where, what, fix) => out.push({ lvl: "warn ", where, what, fix });
const abs = (p) => path.join(root, p);
const read = (f) => fs.readFileSync(abs(f), "utf8");

/* ── the media budget (MUSE.md, "Media for the day") ── */
const PHOTOS_MIN = 3, PHOTOS_MAX = 10;
const PHOTO = { minW: 720, ratio: 9 / 16, warnKB: 900, maxKB: 2048 };
const VIDEO = { warnMB: 8, maxMB: 15, minS: 3, maxS: 20 };
const SLOTS = ["discounts", "drops", "gaps"];
/* currency -> the country Muse shopped, and the most a complete look may cost there */
const CUR = Object.fromEntries(Object.values(COUNTRIES).map((c) => [c.currency, c.name]));
const BUDGET = Object.fromEntries(Object.values(COUNTRIES).map((c) => [c.currency, c.budget]));

/* ── load the two data files the way the browser does ── */
const load = (f, key) => {
  try { const w = {}; vm.runInNewContext(read(f), { window: w }); return w[key]; }
  catch (e) { err(f, `does not run: ${e.message.split("\n")[0]}`, `open ${f} and fix the JavaScript (a missing comma or quote is usual), then run this again`); return null; }
};
const E = load("data/edition.js", "EDITION");
const L = load("data/library.js", "LIBRARY");

/* ── file inspection without dependencies ── */
function inspect(p) {
  const b = fs.readFileSync(abs(p));
  const kb = Math.round(b.length / 1024);
  if (b.slice(0, 4).toString("hex") === "89504e47") return { type: "png", w: b.readUInt32BE(16), h: b.readUInt32BE(20), kb };
  if (b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP") {
    const c = b.slice(12, 16).toString();
    if (c === "VP8X") return { type: "webp", w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb };
    if (c === "VP8L") { const v = b.readUInt32LE(21); return { type: "webp", w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff), kb }; }
    return { type: "webp", w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb };
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    for (let i = 2; i < b.length - 9;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1], len = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { type: "jpeg", h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), kb };
      i += 2 + len;
    }
    return { type: "jpeg", w: 0, h: 0, kb };
  }
  if (b.slice(4, 8).toString() === "ftyp") return { type: "mp4", kb };
  if (b.slice(0, 4).toString("hex") === "1a45dfa3") return { type: "webm", kb };
  return { type: "unknown", kb };
}
let ffprobe = true;
const probe = (p) => {
  if (!ffprobe) return null;
  try {
    const j = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=codec_name,width,height:format=duration", "-of", "json", abs(p)], { encoding: "utf8" }));
    const s = j.streams?.[0] ?? {};
    return { codec: s.codec_name, w: s.width, h: s.height, s: Number(j.format?.duration) };
  } catch (e) { if (e.code === "ENOENT") ffprobe = false; return null; }
};

/* a local file the page can load: right characters, exists, right format */
function file(p, where, kind) {
  if (typeof p !== "string" || !p.trim()) return err(where, `${kind} path missing`, `set it to a file under images/, e.g. "images/look-1-editorial.webp"`), null;
  if (/^https?:/i.test(p)) return err(where, `remote ${kind} (${p.slice(0, 50)}) will not load in the artifact`, `download it into images/ and use the local path`), null;
  if (!/^[\w./-]+$/.test(p) || p.includes("..")) return err(where, `path "${p}" has spaces or odd characters, so the page skips it`, `rename the file using only letters, digits, - _ . / (e.g. images/look-1-editorial.webp)`), null;
  if (!fs.existsSync(abs(p))) return err(where, `file not found: ${p}`, kind === "photo" ? `save the file at exactly that path (names are case-sensitive), or delete that line if you skipped this photo` : `save the file at exactly that path (names are case-sensitive)`), null;
  const f = inspect(p);
  if (/\.(avif|heic|heif|gif|tiff?)$/i.test(p) || f.type === "unknown") return err(where, `${p} is not webp, jpeg, png, mp4 or webm`, `convert it: ffmpeg -i ${p} ${p.replace(/\.\w+$/, kind === "video" ? ".mp4" : ".webp")}`), null;
  return f;
}

function lookPhoto(p, where) {
  const f = file(p, where, "photo"); if (!f) return;
  if (!["webp", "jpeg", "png"].includes(f.type)) return err(where, `${p} is a ${f.type}, not a photo`, "use a .webp photo here; the video goes in video at the top");
  if (f.w && f.w < PHOTO.minW) err(where, `${p} is only ${f.w}px wide`, `render at 1080 × 1920 (9:16)`);
  if (f.w && f.h && f.w / f.h > 0.8) err(where, `${p} is ${f.w} × ${f.h}, not portrait`, `render portrait 9:16 (1080 × 1920); cards crop 4:5 and stories show 9:16`);
  else if (f.w && f.h && Math.abs(f.w / f.h - PHOTO.ratio) > 0.07) warn(where, `${p} is ${f.w} × ${f.h}, not 9:16`, `render 1080 × 1920 so the story fills the phone`);
  if (f.kb > PHOTO.maxKB) err(where, `${p} is ${f.kb} KB`, `shrink it: ffmpeg -y -i ${p} -q:v 80 ${p.replace(/\.\w+$/, ".webp")}  (aim under ${PHOTO.warnKB} KB)`);
  else if (f.kb > PHOTO.warnKB) warn(where, `${p} is ${f.kb} KB, heavy on a phone`, `re-save as webp quality 80 (aim under ${PHOTO.warnKB} KB)`);
}

function video(p, where) {
  const f = file(p, where, "video"); if (!f) return;
  if (!["mp4", "webm"].includes(f.type)) return err(where, `${p} is not an mp4 or webm video`, "export the video as H.264 mp4, 720 × 1280 or more");
  const mb = f.kb / 1024;
  if (mb > VIDEO.maxMB) err(where, `${p} is ${mb.toFixed(1)} MB`, `re-encode: ffmpeg -y -i ${p} -an -c:v libx264 -crf 26 -preset slow -vf scale=720:-2 -movflags +faststart ${p}.tmp.mp4 && mv ${p}.tmp.mp4 ${p}`);
  else if (mb > VIDEO.warnMB) warn(where, `${p} is ${mb.toFixed(1)} MB, slow on a phone`, `re-encode with -crf 28 (aim under ${VIDEO.warnMB} MB)`);
  const v = probe(p); if (!v) return;
  if (v.w && v.h && v.w > v.h) err(where, `${p} is landscape (${v.w} × ${v.h})`, "make the video portrait 9:16 (720 × 1280 or more)");
  if (v.codec && !["h264", "vp8", "vp9", "av1"].includes(v.codec)) err(where, `${p} uses ${v.codec}, which many browsers cannot play`, `re-encode to H.264: ffmpeg -y -i ${p} -an -c:v libx264 -pix_fmt yuv420p -movflags +faststart out.mp4`);
  if (v.s && (v.s < VIDEO.minS || v.s > VIDEO.maxS)) warn(where, `${p} runs ${v.s.toFixed(1)} s`, `keep it ${VIDEO.minS} to ${VIDEO.maxS} s (10 is the standard)`);
}

const FAKE = /^https:\/\/([^/]*\.)?(example\.(com|org|net)|localhost|[^/]*\.(test|invalid|example))(\/|:|$)/i;
const https = (u, where) => {
  if (!/^https:\/\/[^\s]+$/.test(u || "")) err(where, `link "${String(u ?? "").slice(0, 40)}" is not an https product page`, "paste the product page address, starting https://");
  else if (FAKE.test(u)) err(where, `link ${u.slice(0, 40)} is a placeholder, not a shop`, "the real product page you checked today");
};
/* every field that still holds TODO, by its path, e.g. looks[1].pieces[0].brand */
const todos = (o, at = "") => typeof o === "string" ? (/TODO/.test(o) ? [at] : []) : o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => todos(v, Array.isArray(o) ? `${at}[${k}]` : at ? `${at}.${k}` : k)) : [];
const todo = (o, where) => { const t = todos(o); if (t.length) err(where, `${t.length} TODO(s) left: ${t.slice(0, 3).join(", ")}${t.length > 3 ? ", …" : ""}`, "replace each with the real value from the product page"); };

/* ── the edition ── */
const OLD = { outfits: "looks", items: "pieces", editorial: "photos", studio: "photos", realLife: "photos", shots: "photos", reasons: "why", total: "nothing (the page adds the prices up)", tagline: "why", scenes: "nothing", market: "nothing (currency says the city)", portrait: "nothing" };
const LOOK_KEYS = ["slot", "name", "why", "photos", "pieces"];
const PIECE_KEYS = ["brand", "name", "size", "price", "was", "url", "img", "why", "onYou"];
const extra = (o, keys, where) => Object.keys(o).filter((k) => !keys.includes(k)).forEach((k) =>
  OLD[k] ? err(where, `"${k}" is the old shape`, `use ${OLD[k]} instead (shape in MUSE.md, or start again: node tools/new-day.mjs AE --force)`) : warn(where, `unknown field "${k}" (typo?)`, `allowed: ${keys.join(", ")}`));
const photos = new Set();
if (E) {
  todo(E, "edition");
  extra(E, ["date", "currency", "video", "looks"], "edition");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(E.date || "")) err("date", `"${E.date}" is not YYYY-MM-DD`, `date: "${new Date().toISOString().slice(0, 10)}"`);
  else {
    const age = (Date.now() - Date.parse(`${E.date}T12:00:00Z`)) / 864e5;
    if (age > 2.5) warn("date", `edition is from ${E.date}, ${Math.floor(age)} days old`, "start today's: node tools/new-day.mjs AE (or IN)");
  }
  if (!CUR[E.currency]) err("currency", `"${E.currency}" is not a currency in web/src/places.js`, `one of ${Object.keys(CUR).join(", ")}`);
  else {
    const other = Object.keys(CUR).find((c) => c !== E.currency && new RegExp(`\\b${c}\\b`).test(JSON.stringify(E.looks ?? [])));
    if (other) err("edition", `mentions ${other} but the edition is in ${E.currency}`, `rewrite every price and line for ${CUR[E.currency]} in ${E.currency}`);
  }
  if (E.video) video(E.video, "video"); else warn("video", "no video today: the opening shows photos instead of the film", 'render one, save it as images/today.mp4 and set video: "images/today.mp4"');
  const looks = Array.isArray(E.looks) ? E.looks : [];
  if (looks.length !== 3) err("looks", `has ${looks.length} looks`, "exactly 3: discounts, drops, gaps, in that order");
  const slots = looks.map((o) => o?.slot);
  if (looks.length === 3 && slots.join() !== SLOTS.join()) warn("looks", `slots are ${slots.join(", ")}`, `use ${SLOTS.join(", ")}, in that order`);
  if (new Set(slots).size !== slots.length) err("looks", "two looks share a slot", "each slot once: discounts, drops, gaps");

  looks.forEach((o, i) => {
    const w = `look ${i + 1} (${o?.slot})`;
    if (!o || typeof o !== "object") return err(w, "is not an object", "copy the look shape from MUSE.md");
    extra(o, LOOK_KEYS, w);
    if (!o.name) err(w, "name missing", 'name: "Two to four words"');
    if (!o.why) warn(w, "no why line", "why: one short line on why this look suits Sai today");
    const own = Array.isArray(o.photos) ? o.photos : [];
    if (!own.length) err(w, "has no photo of Sai", `photos: ["images/look-${i + 1}-editorial.webp"] (the first one is the cover)`);
    own.forEach((p) => { photos.add(p); lookPhoto(p, w); });
    const pieces = Array.isArray(o.pieces) ? o.pieces : [];
    if (!pieces.length) return err(w, "no pieces", "add the 2 to 4 pieces of the look");
    pieces.forEach((it, j) => {
      const iw = `${w} piece ${j + 1}`;
      if (!it || typeof it !== "object") return err(iw, "is not an object", "copy the piece shape from MUSE.md");
      extra(it, PIECE_KEYS, iw);
      ["brand", "name", "size"].forEach((k) => { if (!it[k] || typeof it[k] !== "string") err(iw, `${k} missing`, `${k}: "…" as shown on the product page`); });
      if (typeof it.price !== "number") err(iw, `price is ${JSON.stringify(it.price)}, not a number`, `price: ${Number(String(it.price ?? "").replace(/[^\d.]/g, "")) || 0}   (a plain number, no currency, no quotes)`);
      else if (!(it.price > 0)) err(iw, "price is 0", "the real price from the product page");
      if (it.was != null && (typeof it.was !== "number" || !(it.was > it.price))) err(iw, `was ${JSON.stringify(it.was)} must be a number above price`, "was: the crossed-out price as a number, or null");
      if (!it.why) warn(iw, "no why line", 'why: "one real fact from the product page, in words"');
      if (it.onYou) { photos.add(it.onYou); lookPhoto(it.onYou, `${iw} onYou`); }
      file(it.img, `${iw} img`, "product image") && (() => { const f = inspect(it.img); if (f.kb > 500) warn(iw, `${it.img} is ${f.kb} KB`, "re-save as webp under 300 KB"); })();
      https(it.url, iw);
    });
  });
  looks.forEach((o, i) => {
    const sum = (o?.pieces ?? []).reduce((a, it) => a + (typeof it?.price === "number" ? it.price : 0), 0), max = BUDGET[E.currency];
    if (max && sum > max) warn(`look ${i + 1} (${o?.slot})`, `costs ${E.currency} ${sum}, over Sai's ${E.currency} ${max} per look`, "swap a piece for a cheaper one (budget: SKILL.md)");
  });
  /* the same picture twice means a stand-in, not a render */
  const seen = new Map();
  for (const p of photos) {
    if (typeof p !== "string" || !fs.existsSync(abs(p))) continue;
    const h = crypto.createHash("sha1").update(fs.readFileSync(abs(p))).digest("hex");
    if (seen.has(h)) err("photos", `${p} is the same file as ${seen.get(h)}`, "every photo is its own render; skip a photo rather than repeat one");
    else seen.set(h, p);
  }
  if (photos.size < PHOTOS_MIN) err("photos", `${photos.size} photos of Sai today`, `${PHOTOS_MIN} to ${PHOTOS_MAX}: at least one per look`);
  if (photos.size > PHOTOS_MAX) warn("photos", `${photos.size} photos of Sai today`, `${PHOTOS_MAX} at most: drop the weakest`);
} else if (!out.length) err("data/edition.js", "has no window.EDITION", "start one: node tools/new-day.mjs AE");

/* ── the render prompts: every photo and the video come from a filled template (skills/render-prompts) ── */
const R = E ? audit(root, E) : null;
if (R && !R.exists) err("prompts", `${R.path} is missing`, "node tools/new-day.mjs --log   (writes one template per file; fill it, render from it)");
if (R) R.problems.forEach((p) => err(`prompts ${p.file}`, p.what, `${p.fix}   (in ${R.path})`));

/* ── the library ── */
if (L) {
  (L.scenes || []).forEach((s) => { if (s.sample) file(s.sample, `scene ${s.id}`, "photo"); });
  (L.pins || []).forEach((p) => { file(p.img, `pin ${p.id}`, "photo"); if (p.url) https(p.url, `pin ${p.id}`); });
  if ((L.pins || []).length > 60) warn("library", "more than 60 pins", "drop the lowest scores");
}

/* ── the engine: built from web/src, never edited by hand ── */
const html = read("index.html");
for (const f of ["app.css", "data/edition.js", "data/library.js", "app.js"]) if (!html.includes(f)) err("index.html", `no longer loads ${f}`, "git checkout origin/main -- index.html");
const stamp = readStamp(root);
if (!stamp) err("engine", `${STAMP} missing`, "git checkout origin/main -- web app.js app.css");
else {
  if (stamp.out !== outHash(root)) err("engine", "app.js or app.css was edited by hand", "Muse: git checkout origin/main -- app.js app.css web   (Sai: cd web && npm run build)");
  if (stamp.src !== srcHash(root)) err("engine", "web/src changed but the engine was not rebuilt", "Muse: git checkout origin/main -- web app.js app.css   (Sai: cd web && npm run build)");
}
/* the page's own styles (the torn edges are masks of scanned paper; that is not colour) */
for (const f of ["index.html", ...fs.readdirSync(abs("web/src")).filter((n) => n.endsWith(".css")).map((n) => `web/src/${n}`)]) {
  if (read(f).split("\n").some((l) => /(linear|radial|conic)-gradient\s*\(/i.test(l))) err(f, "has a gradient", "solid colours only");
}

/* ── faces: the store crops each photo of Sai towards his face (data/faces.js) ── */
const F = fs.existsSync(abs("data/faces.js")) ? load("data/faces.js", "FACES") : null;
const facefix = "python3 tools/faces.py   (no Python: write the line by eye, see the top of tools/faces.py)";
if (!F) warn("data/faces.js", "missing, so photos crop from the middle and can cut off Sai's head", facefix);
else {
  const off = [...photos].filter((p) => fs.existsSync(abs(p)) && !(Array.isArray(F[p]) && F[p][2] === fs.statSync(abs(p)).size));
  if (off.length) warn("data/faces.js", `${off.length} photo(s) of Sai with no face point, or changed since: ${off.slice(0, 3).join(", ")}${off.length > 3 ? ", …" : ""}`, facefix);
}

/* ── images nobody uses any more (keeps the repo small) ── */
const used = new Set((read("data/edition.js") + read("data/library.js") + html).match(/images\/[\w./-]+/g) ?? []);
const walk = (d) => fs.readdirSync(abs(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const stale = fs.existsSync(abs("images")) ? walk("images").filter((p) => !used.has(p) && !/\/(\.gitkeep|README\.md)$/.test(p)) : [];
if (stale.length) warn("images", `${stale.length} file(s) not used by today's edition: ${stale.slice(0, 4).join(", ")}${stale.length > 4 ? ", …" : ""}`, `these are leftovers (git history keeps them): git rm ${stale.map((p) => (/\s/.test(p) ? `"${p}"` : p)).join(" ")}`);

/* ── report ── */
const errors = out.filter((o) => o.lvl === "ERROR"), warns = out.filter((o) => o.lvl !== "ERROR");
[...errors, ...warns].forEach((o, n) => console.log(`${n + 1}. ${o.lvl} ${o.where}: ${o.what}\n   FIX: ${o.fix}`));
if (R?.exists) {
  console.log(`\nRenders (${R.path}):`);
  for (const f of R.files) {
    const mine = R.problems.filter((p) => p.file === f);
    console.log(`  ${mine.some((p) => !p.after) ? "FILL  " : mine.length ? "RENDER" : "done  "} ${f}`);
  }
  console.log("  FILL: fix the prompt first. RENDER: render from exactly that text, then fill Took. done: nothing left.");
}

if (E) console.log(`\n${E.date} · ${E.currency} · ${photos.size} photos of Sai · ${E.video ? 1 : 0} video · prompts ${R ? (R.exists ? `${R.files.length} logged` : "not logged") : "not required before 2026-12-20"}${ffprobe ? "" : " (ffprobe not installed: video length and codec not checked)"}`);
console.log(errors.length ? `FAILED: ${errors.length} error(s). Fix them in data/, images/ or prompts/log/, then run this again.` : warns.length ? `OK (${warns.length} warning(s) to read)` : "OK");
process.exit(errors.length ? 1 : 0);
