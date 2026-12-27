#!/usr/bin/env node
/* Is today fit to ship? Every problem comes with its fix. Ends with OK or FAILED.
     node muse.mjs check
   ERROR stops the day. warn does not, but read it. */
import fs from "node:fs";
import { abs, boxProblems, COUNTRIES, countryOfCurrency, edition, feedback, has, hasBin, inspect, library, logPath, probe, profile, read, recentPieces, run } from "./lib.mjs";
import { outHash, readStamp, srcHash, STAMP } from "./stamp.mjs";
import { ROOT } from "./lib.mjs";

export function check() {
  const out = [];
  const err = (where, what, fix) => out.push({ lvl: "ERROR", where, what, fix }), warn = (where, what, fix) => out.push({ lvl: "warn", where, what, fix });
  const E = edition(), me = profile();
  const D = "data/edition.js";

  if (!E) { err(D, "is missing or does not run", "node muse.mjs start"); return out; }
  if (E.looks) { err(D, "is in the shape from before 26 Dec 2026", "node muse.mjs start"); return out; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(E.date ?? "")) err(D, `date ${JSON.stringify(E.date)}`, "YYYY-MM-DD, their own date");
  const country = countryOfCurrency(E.currency);
  if (!country) err(D, `currency ${JSON.stringify(E.currency)}`, `one of: ${[...new Set(Object.values(COUNTRIES).map((c) => c.currency))].join(", ")}`);
  if (!["man", "woman", "both"].includes(E.who)) err(D, `who ${JSON.stringify(E.who)}`, "man, woman or both");
  else if (me?.who && me.who !== "both" && me.who !== E.who) err(D, `these boxes are for a ${E.who}, the profile says ${me.who}`, "node muse.mjs start, then shop again");
  if (!Object.keys(library()).length) err("data/library.js", "does not run", "undo your last edit to it");

  const boxes = E.boxes ?? [];
  if (!boxes.length) err(D, "no boxes", "node muse.mjs box 1");
  else if (boxes.length < 3) warn(D, `${boxes.length} of 3 boxes`, "add more, or ship what is ready");
  const themes = boxes.map((b) => b.theme);
  if (new Set(themes).size < themes.length) err(D, "two boxes have the same theme", "change one");

  if (feedback()?.notes?.length && boxes.length === 3 && !themes.includes("asked")) warn(D, "they asked for something and no box is it", "make box 1 the asked box: node muse.mjs brief, line SAID");

  const used = new Set();
  const image = (p, where, { tall = false, max = 900 } = {}) => {
    if (used.has(p)) err(where, `${p} is used twice`, "each picture once");
    used.add(p);
    if (!has(p)) return err(where, `${p} is not there`, tall ? "node muse.mjs photo <n> <file>" : "put the shop's photo in with: node muse.mjs box <n> <file.json>");
    const i = inspect(p);
    if (!["webp", "jpeg", "png"].includes(i.type)) return err(p, "is not a picture", "save it again as webp");
    if (i.kb > max) err(p, `is ${i.kb} KB`, `under ${max} KB`);
    if (tall && (Math.abs(i.w / i.h - 9 / 16) > 0.01 || i.w < 1000)) err(p, `is ${i.w} x ${i.h}`, "1080 x 1920: node muse.mjs photo <n> <file> does it");
  };
  const log = has(logPath(E.date)) ? read(logPath(E.date)) : "";
  const logged = (file, where, how) => { if (E.date > "2026-12-19" && !log.includes(`## ${file}\n`)) err(where, `${file} has no prompt in ${logPath(E.date)}`, how); };
  boxes.forEach((b, i) => {
    const where = `box ${i + 1} (${b.theme})`;
    for (const [lvl, what, fix] of boxProblems(b, { currency: E.currency, dislikes: me?.dislikes, recent: recentPieces(E.date) })) out.push({ lvl, where, what, fix });
    for (const p of b.pieces ?? []) if (p.img) image(p.img, where, { max: 300 });
    if (!b.photos?.length) err(where, "no photo", `node muse.mjs prompt photo ${i + 1}, render it, then: node muse.mjs photo ${i + 1} <file>`);
    for (const p of b.photos ?? []) { image(p, where, { tall: true }); logged(p, where, `node muse.mjs prompt photo ${i + 1}`); }
  });

  if (E.film === false) { /* left out on purpose */ }
  else if (!E.film) warn(D, "no film today", "node muse.mjs prompt film. Two failed renders, or no video today: node muse.mjs skip film");
  else {
    const f = E.film.src;
    used.add(f); if (E.film.poster) image(E.film.poster, "film");
    if (!has(f)) err("film", `${f} is not there`, "node muse.mjs film <file>");
    else {
      const kb = Math.round(fs.statSync(abs(f)).size / 1024), v = probe(f);
      if (kb > 6000) err("film", `is ${kb} KB`, "under 6000 KB: node muse.mjs film <file> makes it fit");
      if (v) {
        if (v.codec !== "h264") err("film", `is ${v.codec}`, "node muse.mjs film <file>");
        if (Math.abs(v.w / v.h - 9 / 16) > 0.01) err("film", `is ${v.w} x ${v.h}`, "render it 9:16");
        if (v.secs < 4 || v.secs > 20) err("film", `is ${v.secs} s`, "10 seconds");
        if (!v.audio) err("film", "has no music", "render it with sound on; the prompt asks for the music");
      } else if (!hasBin("ffprobe")) warn("film", "length and music not checked", "install ffmpeg");
    }
    logged(f, "film", "node muse.mjs prompt film");
  }

  const walk = (d) => (has(d) ? fs.readdirSync(abs(d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`])) : []);
  const stale = walk("images").filter((p) => !used.has(p));
  if (stale.length) warn("images", `${stale.length} not used: ${stale.slice(0, 4).join(", ")}`, `rm ${stale.join(" ")}`);

  /* the engine is built from web/, never edited */
  const stamp = readStamp(ROOT);
  if (!stamp) err(STAMP, "is missing", "git checkout HEAD -- app.js app.css web index.html");
  else {
    if (stamp.out !== outHash(ROOT)) err("app.js, app.css", "were edited by hand", "git checkout HEAD -- app.js app.css");
    if (stamp.src !== srcHash(ROOT)) err("web/src", "changed and was not built", "cd web && npm ci && npm run build. Muse: git checkout HEAD -- web app.js app.css");
  }
  try { if (run("git", ["ls-files", ".muse"]).trim()) err(".muse", "is in git, and it is private", "git rm -r --cached .muse"); } catch { /* not a checkout */ }
  return out;
}

export function report(out) {
  const errors = out.filter((o) => o.lvl === "ERROR"), warns = out.filter((o) => o.lvl !== "ERROR");
  [...errors, ...warns].forEach((o, n) => console.log(`${n + 1}. ${o.lvl} ${o.where}: ${o.what}\n   FIX: ${o.fix}`));
  console.log(errors.length ? `FAILED: ${errors.length} to fix` : warns.length ? `OK (${warns.length} to read)` : "OK");
  return errors.length ? 1 : 0;
}
if (process.argv[1]?.endsWith("check.mjs")) process.exit(report(check()));
