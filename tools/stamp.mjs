/* Build stamp: proves app.js/app.css were built from web/src and not edited by hand.
   Written by `npm run build` (web/vite.config.ts), read by tools/check.mjs. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const hash = (root, files) => {
  const h = crypto.createHash("sha256");
  for (const f of files) { h.update(path.relative(root, f).split(path.sep).join("/")); h.update("\0"); h.update(fs.readFileSync(f).toString("utf8").replace(/\r\n/g, "\n")); h.update("\0"); }
  return h.digest("hex").slice(0, 16);
};
export const srcHash = (root) => hash(root, [...walk(path.join(root, "web/src")), path.join(root, "web/package.json"), path.join(root, "web/vite.config.ts")].sort());
export const outHash = (root) => hash(root, ["app.js", "app.css"].map((f) => path.join(root, f)));
export const STAMP = "web/build-stamp.json";
export const writeStamp = (root) => fs.writeFileSync(path.join(root, STAMP), JSON.stringify({ src: srcHash(root), out: outHash(root) }, null, 2) + "\n");
export const readStamp = (root) => { try { return JSON.parse(fs.readFileSync(path.join(root, STAMP), "utf8")); } catch { return null; } };
