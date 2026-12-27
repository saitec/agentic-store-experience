#!/usr/bin/env node
/* Puts the store and today's edition into this space, byte for byte.
 *
 *   node scripts/sync-from-github.mjs [--pull] [--repo <path>]
 *
 * --repo is the folder with the store in it (default ~/workspace/agentic-store-experience).
 * --pull updates that folder from its own origin first. Only for a store kept on GitHub.
 *
 * Copies index.html, app.css, app.js, data/ and images/ into client/src/saitec/ and writes
 * client/src/saitec/images.ts (one import per file under images/). It refuses while the
 * store's check fails, and while the store has no owner, so an example can never go live
 * as somebody's store. "saitec" is only a folder name: the shell imports from it. */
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
    console.error(`No git checkout in ${repo}. Clone it and run: node muse.mjs`);
    process.exit(1);
  } else {
    execFileSync("git", ["-C", repo, "pull", "--rebase", "origin", "main"], { stdio: "inherit" });
  }
}

if (!existsSync(join(repo, ".muse/owner.json"))) {
  console.error(`The store in ${repo} has no owner yet. Run there: node muse.mjs`);
  process.exit(1);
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
  "   Regenerate after every new edition:",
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
