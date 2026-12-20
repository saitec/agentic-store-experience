#!/usr/bin/env node
/* Starts today's edition. Usage:
 *
 *   node tools/new-day.mjs AE      Dubai, prices in AED
 *   node tools/new-day.mjs IN      Bangalore, prices in INR
 *
 * Writes data/edition.js with every field in place, every file name fixed,
 * and TODO where a real value goes. tools/check.mjs fails until every TODO
 * is replaced. Then prints the media list for the day. Add --force to
 * overwrite an edition that is already dated today.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { ensureLog, logPath } from "./renders.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MARKETS = { AE: { market: "UAE (Dubai)", currency: "AED", tz: "Asia/Dubai" }, IN: { market: "India (Bangalore)", currency: "INR", tz: "Asia/Kolkata" } };
const args = process.argv.slice(2);
const id = (args.find((a) => /^[A-Z]{2}$/i.test(a)) || "").toUpperCase();
const m = MARKETS[id];
if (!m) { console.log("Which market? node tools/new-day.mjs AE (Dubai) or IN (Bangalore).\nRead feedback/<date>: reshop wins, else context.market, else yesterday's market."); process.exit(1); }

const today = new Intl.DateTimeFormat("en-CA", { timeZone: m.tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const file = path.join(root, "data/edition.js");
let prev = {};
try { const w = {}; vm.runInNewContext(fs.readFileSync(file, "utf8"), { window: w }); prev = w.EDITION || {}; } catch {}
if (prev.date === today && !args.includes("--force")) { console.log(`data/edition.js is already dated ${today}. Edit it, or add --force to start again.`); process.exit(1); }

const SLOTS = [["discounts", "Deep discounts"], ["drops", "Hot right now"], ["gaps", "New for you"]];
const item = (slot, j) => `        { brand: "TODO", name: "TODO", price: 0, was: null, size: "TODO", img: "images/products/${slot}-${j}.webp", url: "TODO https://",
          reasons: ["TODO fact from the product page", "TODO fact about Sai's wardrobe or size"] }`;
const look = ([slot, label], i) => `    {
      slot: "${slot}",                     // ${label}
      name: "TODO two to four words",
      why: "TODO one line: why this suits Sai today",
      total: 0,                            // the items' prices added up
      editorial: "images/look-${i + 1}-editorial.webp",   // required, 1080 x 1920
      studio: "images/look-${i + 1}-studio.webp",         // optional: delete the line if skipped
      realLife: "images/look-${i + 1}-reallife.webp",     // optional: delete the line if skipped
      scenes: { editorial: "TODO place, light", studio: "White cyclorama, softbox", realLife: "TODO place, phone camera" },${i === 0 ? `
      video: "images/today.mp4",             // the day's one video. Move this line to the strongest look.` : ""}
      items: [
${[0, 1, 2].map((j) => item(slot, j)).join(",\n")}
      ]
    }`;

const src = `/* ================= EDITION ${today} — written by Muse =================
   Started by: node tools/new-day.mjs ${id}
   Replace every TODO. Prices are plain numbers (27, not "AED 27").
   Then: node tools/check.mjs  ->  must end with OK. */
window.EDITION = {
  date: "${today}",
  market: "${m.market}",
  currency: "${m.currency}",
  handle: "${prev.handle || "sai.dailywardrobe"}",
  note: "Prices verified ${today} on product pages. Renders are previews; product photos are truth.",
  portrait: "${prev.portrait || "images/portrait-zara-editorial.webp"}",

  outfits: [
${SLOTS.map(look).join(",\n")}
  ]
};
`;
fs.writeFileSync(file, src);
const w = {}; vm.runInNewContext(src, { window: w });
const wroteLog = ensureLog(root, w.EDITION);
console.log(`Wrote data/edition.js for ${today}, ${m.market}, ${m.currency}.
${wroteLog.wrote ? "Wrote" : "Kept"} ${logPath(today)}: one prompt template per photo and the video.

Media for today (overwrite these same names every day):
  1 video   images/today.mp4                    9:16, 720 x 1280 or more, H.264, 10 s, no sound, under 8 MB
  3-10 photos of Sai, all 9:16, 1080 x 1920, webp, under 900 KB:
            images/look-1-editorial.webp      required, one per look
            images/look-2-editorial.webp
            images/look-3-editorial.webp
            images/look-N-studio.webp         optional
            images/look-N-reallife.webp       optional
  9 product photos from the shops            images/products/<slot>-<0..2>.webp, under 300 KB

Framing for every photo of Sai: face in the top third, head to shoes in frame,
nothing important in the outer tenth of each side (cards crop to 4:5).

Every render starts from its template in ${logPath(today)} (method: skills/render-prompts/SKILL.md).
Fill every [slot], run  node tools/renders.mjs  until the file says RENDER, render from exactly that text.

Next: fill the TODOs, make the media, then run  node tools/check.mjs`);
