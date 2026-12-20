#!/usr/bin/env node
/* Preflight for the daily run. Usage: node tools/tomorrow.mjs
 * Checks the repo is ready and prints the day in order. Changes nothing. */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { srcHash, outHash, readStamp } from "./stamp.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const need = [
  "MUSE.md", "SKILL.md", "index.html", "app.css", "app.js", "web/build-stamp.json",
  "data/edition.js", "data/library.js", "tools/check.mjs", "tools/new-day.mjs",
  "tools/renders.mjs", "skills/render-prompts/SKILL.md",
  "scripts/sync-from-github.mjs", "space-shell/client/App.tsx",
];
let bad = 0;
for (const f of need) { const ok = fs.existsSync(path.join(root, f)); if (!ok) bad++; console.log(`${ok ? "ok  " : "MISS"} ${f}`); }
const st = readStamp(root);
const fresh = st && st.src === srcHash(root) && st.out === outHash(root);
if (!fresh) bad++;
console.log(`${fresh ? "ok  " : "BAD "} engine matches its build stamp`);
try { console.log(`branch: ${execFileSync("git", ["-C", root, "branch", "--show-current"], { encoding: "utf8" }).trim()}`); } catch { console.log("branch: (git unavailable)"); }

console.log(`
The day, in order (MUSE.md has the detail):
1. git pull --rebase origin main
2. Read feedback/<yesterday>. Run an approved order first (MUSE.md Step 3).
3. node tools/new-day.mjs AE   (or IN: reshop wins, then context.market)
4. Shop, fill every TODO. Fill the prompts in prompts/log/<date>.md,
   node tools/renders.mjs until each file says RENDER, then make 1 video +
   3-10 photos from exactly those prompts (skills/render-prompts/SKILL.md).
5. node tools/check.mjs   until it ends with OK
6. git add -A && git commit -m "Edition <date>" && git push origin main
7. In the space: node scripts/sync-from-github.mjs --pull, rebuild, walk MUSE.md section 5.
8. Update the same Saitec artifact. One short message to Sai.
`);
process.exit(bad ? 1 : 0);
