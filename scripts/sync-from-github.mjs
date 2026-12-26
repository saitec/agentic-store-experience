#!/usr/bin/env node
/* Sync this space verbatim from Sai's Saitec repo on GitHub.
 *
 * Standing rule (Sai, 19 Dec 2026): the space pulls its engine and
 * edition from saitec/agentic-store-experience every day and assembles
 * the store from it. Sai approved running this repo's code each time.
 * The full daily procedure is MUSE.md in the repo.
 *
 * Usage:
 *   node scripts/sync-from-github.mjs [--pull] [--repo <path>]
 *
 * --pull runs `git pull --rebase origin main` in the repo first
 * (cloning it if missing). Without it, syncs the working tree as-is,
 * which is what you want right after building today's edition there.
 *
 * Copies index.html, app.css, app.js, data/edition.js, data/library.js
 * and images/** byte-for-byte into client/src/saitec/, then regenerates
 * client/src/saitec/images.ts (one import per file under images/).
 *
 * The engine owns the whole store (onboarding, film,
 * three boxes, checkout) and mounts itself into #app. The shell only hosts it:
 * space-shell/ in the repo is the exact shell (MUSE.md, "The space").
 */
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const spaceRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const repoFlag = args.indexOf("--repo");
const repo =
  repoFlag >= 0 && args[repoFlag + 1]
    ? args[repoFlag + 1]
    : join(process.env.HOME ?? "~", "workspace/agentic-store-experience");
const dest = join(spaceRoot, "client/src/saitec");

if (args.includes("--pull")) {
  if (!existsSync(join(repo, ".git"))) {
    execFileSync("git", ["clone", "https://github.com/saitec/agentic-store-experience", repo], {
      stdio: "inherit",
    });
  } else {
    execFileSync("git", ["-C", repo, "pull", "--rebase", "origin", "main"], { stdio: "inherit" });
  }
}

for (const required of ["index.html", "app.css", "app.js", "data/edition.js", "data/library.js"]) {
  if (!existsSync(join(repo, required))) {
    console.error(`Missing ${required} in ${repo}. Pull the repo and build today's edition there first.`);
    process.exit(1);
  }
}
const check = (() => {
  try { execFileSync("node", [join(repo, "tools/check.mjs")], { stdio: "pipe" }); return null; }
  catch (e) { return String(e.stdout || e.message).trim().split("\n").slice(-6).join("\n"); }
})();
if (check) {
  console.error(`tools/check.mjs is failing in ${repo}. Fix the edition before syncing:\n${check}`);
  process.exit(1);
}

mkdirSync(join(dest, "data"), { recursive: true });
/* the shell once imported a face file the store no longer has: an empty one keeps an old shell building */
writeFileSync(join(dest, "data", "faces.js"), "window.FACES = {};\n");
for (const file of ["index.html", "app.css", "app.js"]) cpSync(join(repo, file), join(dest, file));
for (const file of ["edition.js", "library.js"]) if (existsSync(join(repo, "data", file))) cpSync(join(repo, "data", file), join(dest, "data", file));
rmSync(join(dest, "images"), { recursive: true, force: true });
cpSync(join(repo, "images"), join(dest, "images"), { recursive: true });

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
const files = walk(join(dest, "images"))
  .map((f) => relative(dest, f).split("\\").join("/"))
  .sort();
const manifest = [
  "/* Generated manifest: repo-relative image path -> bundled asset URL.",
  "   Regenerate after copying a fresh edition from saitec/agentic-store-experience:",
  "   one import per file under images/.",
  "   Run: node scripts/sync-from-github.mjs */",
  ...files.map((f, i) => `import a${i} from "./${f}";`),
  "",
  "export const SAITEC_ASSETS: Record<string, string> = {",
  ...files.map((f, i) => `  "${f}": a${i},`),
  "};",
  "",
].join("\n");
writeFileSync(join(dest, "images.ts"), manifest);
console.log(`Synced ${files.length} image/video files + engine + edition from ${repo} into client/src/saitec/.`);
