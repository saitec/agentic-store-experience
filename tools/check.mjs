#!/usr/bin/env node
// Validates data/edition.js and data/library.js before publishing. Usage: node tools/check.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const errs = [], warns = [];
const load = f => { const w = {}; vm.runInNewContext(fs.readFileSync(path.join(root, f), "utf8"), { window: w }); return w; };
const E = load("data/edition.js").EDITION, L = load("data/library.js").LIBRARY;
const local = (p, where) => {
  if (!p) return errs.push(`${where}: image missing`);
  if (/^https?:/i.test(p)) return errs.push(`${where}: remote image will not load in the artifact (${p.slice(0, 60)})`);
  if (!fs.existsSync(path.join(root, p))) errs.push(`${where}: file not found ${p}`);
};
const https = (u, where) => { if (!/^https:\/\//.test(u || "")) errs.push(`${where}: link must be https`); };

if (!E) errs.push("EDITION missing");
else {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(E.date || "")) errs.push("date must be YYYY-MM-DD");
  if (!E.currency) errs.push("currency missing");
  local(E.portrait, "portrait");
  if (E.splash) {
    if (E.splash.video) { local(E.splash.video, "splash video"); if (!/\.(mp4|webm)$/i.test(E.splash.video)) errs.push("splash video must be .mp4 or .webm");
      else if (fs.existsSync(path.join(root, E.splash.video)) && fs.statSync(path.join(root, E.splash.video)).size > 8e6) warns.push("splash video is over 8 MB, it will open slowly on a phone"); }
    if (E.splash.poster) local(E.splash.poster, "splash poster");
    if (E.splash.title && E.splash.title.length > 22) warns.push("splash title is long, keep it under 22 characters");
  } else warns.push("no opening film (EDITION.splash): the splash falls back to the three looks");
  if (!Array.isArray(E.outfits) || E.outfits.length !== 3) errs.push("need exactly 3 outfits");
  const slots = new Set();
  (E.outfits || []).forEach((o, i) => {
    const w = `outfit ${i + 1} (${o.slot})`;
    if (slots.has(o.slot)) errs.push(`${w}: duplicate slot`); slots.add(o.slot);
    if (!["discounts", "drops", "gaps", "personal"].includes(o.slot)) warns.push(`${w}: unknown slot`);
    if (o.slot === "personal") warns.push(`${w}: slot 3 should be "gaps" from 2026-12-20`);
    if (!o.name) errs.push(`${w}: name missing`);
    if (Array.isArray(o.shots) && o.shots.length) o.shots.forEach((s, k) => local(s.src, `${w} shot ${k + 1}`));
    else ["editorial", "studio", "realLife"].forEach(k => local(o[k], `${w} ${k}`));
    if (o.video) local(o.video, `${w} video`);
    if (!Array.isArray(o.items) || !o.items.length) return errs.push(`${w}: no items`);
    const sum = o.items.reduce((a, it) => a + Number(it.price || 0), 0);
    if (sum !== o.total) errs.push(`${w}: total ${o.total} but items add up to ${sum}`);
    o.items.forEach((it, j) => {
      const iw = `${w} item ${j + 1}`;
      ["brand", "name", "size"].forEach(k => { if (!it[k]) errs.push(`${iw}: ${k} missing`); });
      if (!(it.price > 0)) errs.push(`${iw}: price missing`);
      if (it.was != null && !(it.was > it.price)) errs.push(`${iw}: was must be above price, or null`);
      local(it.img, iw); https(it.url, iw);
      if (o.slot === "gaps" && !it.why) warns.push(`${iw}: add a one-line why`);
    });
  });
  (E.news || []).forEach((n, i) => { if (!n.title || !n.source || !n.date) errs.push(`news ${i + 1}: title, source and date required`); https(n.url, `news ${i + 1}`); });
  (E.store || []).forEach((it, i) => { local(it.img, `store ${i + 1}`); https(it.url, `store ${i + 1}`); });
}
if (!L) errs.push("LIBRARY missing");
else {
  (L.scenes || []).forEach(s => { if (s.sample) local(s.sample, `scene ${s.id}`); });
  (L.pins || []).forEach(p => { local(p.img, `pin ${p.id}`); if (p.url) https(p.url, `pin ${p.id}`); });
  if (!(L.pins || []).length) warns.push("no Pinterest pins saved yet");
  if ((L.pins || []).length > 60) warns.push("more than 60 pins: drop the lowest scores");
}
for (const f of ["app.css", "app.js", "index.html"]) {
  const hits = fs.readFileSync(path.join(root, f), "utf8").split("\n").filter(l => /gradient/i.test(l) && !/no gradients/i.test(l));
  if (hits.length) errs.push(`${f}: gradient found (solid colours only)`);
}
warns.forEach(w => console.log("warn  " + w));
errs.forEach(e => console.log("ERROR " + e));
console.log(errs.length ? `FAILED: ${errs.length} problem(s)` : "OK");
process.exit(errs.length ? 1 : 0);
