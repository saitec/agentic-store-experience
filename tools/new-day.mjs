#!/usr/bin/env node
/* Starts today's edition.
 *
 *   node tools/new-day.mjs AE      Dubai, prices in AED
 *   node tools/new-day.mjs IN      Bangalore, prices in INR
 *   node tools/new-day.mjs --log   only add missing prompt templates to today's log
 *
 * Writes data/edition.js with every field in place, every file name fixed and
 * TODO where a real value goes, and prompts/log/<date>.md with one prompt
 * template per photo and the video. tools/check.mjs fails until both are filled.
 * Add --force to start again on a day that already has an edition.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { ensureLog, logPath } from "./renders.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "data/edition.js");
const load = (src) => { const w = {}; vm.runInNewContext(src, { window: w }); return w.EDITION; };
const args = process.argv.slice(2);

if (args.includes("--log")) {
  const E = load(fs.readFileSync(file, "utf8"));
  const did = ensureLog(root, E);
  console.log(did.wrote ? `Wrote ${logPath(E.date)}.` : did.added.length ? `Added ${did.added.join(", ")} to ${logPath(E.date)}.` : `${logPath(E.date)} already has every file.`);
  process.exit(0);
}

const MARKETS = { AE: { city: "Dubai", currency: "AED", tz: "Asia/Dubai" }, IN: { city: "Bangalore", currency: "INR", tz: "Asia/Kolkata" } };
const id = (args.find((a) => /^[A-Z]{2}$/i.test(a)) || "").toUpperCase();
const m = MARKETS[id];
if (!m) { console.log("Which city? node tools/new-day.mjs AE (Dubai) or IN (Bangalore).\nfeedback/<yesterday>: reshop wins, else context.market, else yesterday's."); process.exit(1); }

const today = new Intl.DateTimeFormat("en-CA", { timeZone: m.tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
let prev = {};
try { prev = load(fs.readFileSync(file, "utf8")) || {}; } catch { /* starting fresh */ }
if (prev.date === today && !args.includes("--force")) { console.log(`data/edition.js is already dated ${today}. Keep filling it, or add --force to start again.`); process.exit(1); }

const SLOTS = [["discounts", "deep discounts"], ["drops", "hot right now"], ["gaps", "something he does not own yet"]];
const piece = (slot, j) => `        { brand: "TODO", name: "TODO", size: "TODO", price: 0, was: null, url: "TODO https://", img: "images/products/${slot}-${j}.webp", why: "TODO one real fact, starting with an emoji" }`;
const look = ([slot, what], i) => `    {
      slot: "${slot}",   // ${what}
      name: "TODO two to four words",
      why: "TODO one line: why this suits Sai today",
      photos: ["images/look-${i + 1}-editorial.webp", "images/look-${i + 1}-studio.webp", "images/look-${i + 1}-reallife.webp"],
      pieces: [
${[0, 1, 2].map((j) => piece(slot, j)).join(",\n")}
      ]
    }`;

const src = `/* EDITION ${today}, ${m.city}. Started by: node tools/new-day.mjs ${id}
   Replace every TODO. Prices are plain numbers (27, not "AED 27"); was is the old price or null.
   photos: first one is the cover; delete a path you did not render. Then: node tools/check.mjs */
window.EDITION = {
  date: "${today}",
  currency: "${m.currency}",
  video: "images/today.mp4",   // the opening film. Delete this line only if it failed twice.

  looks: [
${SLOTS.map(look).join(",\n")}
  ]
};
`;
fs.writeFileSync(file, src);
const did = ensureLog(root, load(src));
console.log(`Wrote data/edition.js for ${today}, ${m.city}, ${m.currency}.
${did.wrote ? "Wrote" : "Kept"} ${logPath(today)}: one prompt template per photo and the video.

Next: shop the three looks, fill every TODO, fill the prompts, render, then run
  node tools/check.mjs
It lists everything left, with a FIX for each, until it ends with OK.`);
