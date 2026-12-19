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
Tomorrow: follow MUSE.md, "Every day, in order". Short version:
1. git pull --rebase origin main. Never build on a stale copy.
2. Read MUSE.md, SKILL.md, skills/render-prompts/SKILL.md. Read
   yesterday's round (feedback/<yesterday>, field "round").
3. Build data/edition.js + images for Sai's market. node tools/check.mjs -> OK.
4. Commit and push to main.
5. In the Saitec space: node scripts/sync-from-github.mjs --pull,
   rebuild the same space, walk the acceptance check in MUSE.md.
6. Update the Saitec artifact too. One short message to Sai.
`);
process.exit(bad ? 1 : 0);
