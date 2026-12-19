#!/usr/bin/env node
/* Tomorrow's run, preflight. Usage: node tools/tomorrow.mjs
 *
 * GitHub is boilerplate: pull it, assemble the Saitec space locally
 * in Muse, use it. Pushing is optional bookkeeping, never a blocker.
 *
 * This script checks the repo is ready for the next daily run and
 * prints the exact sequence. It changes nothing.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const need = [
  "MUSE.md", "SKILL.md", "index.html", "app.css", "app.js",
  "data/edition.js", "data/library.js", "tools/check.mjs",
  "scripts/sync-from-github.mjs", "space-shell/client/App.tsx",
  "space-shell/client/theme.css", "space-shell/server/actions.ts",
  "images/hero.mp4", "images/hero-poster.jpg",
];
let bad = 0;
for (const f of need) {
  const ok = fs.existsSync(path.join(root, f));
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "MISS"} ${f}`);
}
try {
  const branch = execFileSync("git", ["-C", root, "branch", "--show-current"], { encoding: "utf8" }).trim();
  console.log(`branch: ${branch}`);
} catch { console.log("branch: (git unavailable)"); }

console.log(`
Tomorrow, in order:
1. git pull --rebase origin main   (boilerplate first, never stale)
2. Read MUSE.md, then SKILL.md in full. Read yesterday's feedback
   round (artifact feedback/<yesterday>, field "round") including
   onboarding answers; let both change today's picks.
3. Build today's edition for Sai's market (Dubai AED, Bangalore INR):
   3 drops, verified price/size/stock, product photos local,
   10 new 9:16 Zara-style photos of Sai, onYou per product,
   2-4 real reasons, 5 Pinterest pins re-ranked, real dated news only.
4. New Muse Video VFX zoom wardrobe film -> images/hero.mp4
   (keyframe-dense for scroll-scrubbing) + images/hero-poster.jpg.
5. Write data/edition.js + data/library.js. node tools/check.mjs -> OK.
6. Assemble locally: node scripts/sync-from-github.mjs in the space,
   rebuild the existing Saitec space (never a new one). Verify:
   onboarding scenes, scrub film, press-and-hold unlock, drops,
   contrast dark ink on light.
7. One short message to Sai. Push only if clean; never block on it.
`);
process.exit(bad ? 1 : 0);
