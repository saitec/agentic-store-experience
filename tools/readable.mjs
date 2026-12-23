#!/usr/bin/env node
/* Can Sai read every word and reach every button, in Muse's space?
 *
 * Muse's space is its own app. Its theme can be dark: pale text on the
 * wrapper around #app, dark colour-scheme, its own CSS variables, plain
 * element rules. The shell forces the background white, so text that took
 * its colour from the host turned pale on white (21 Dec 2026: "NEW FOR YOU."
 * nearly invisible). Text and buttons also ran past the right edge of a
 * 390 px phone, hidden because the page clips sideways overflow.
 *
 * This loads the engine inside a stand-in for that host, opens each screen
 * at 390, 360 and 320 px phones and a desktop, with the lights on and off, and fails when:
 *   - any visible text is under 4.5:1 contrast against what is behind it
 *     (3:1 for letters 24 px and up, the big Wiggle lines);
 *   - any text or button ends outside the screen.
 *   node tools/readable.mjs            inside a dark host (what Muse runs)
 *   node tools/readable.mjs --plain    the bare index.html
 * Needs Playwright with Chromium. Without it, it says so and exits 0:
 * then open the space on a phone and read every screen.
 */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const plain = process.argv.includes("--plain");
const require = createRequire(import.meta.url);
let chromium;
for (const from of [ROOT, process.cwd(), "/opt/node22/lib/node_modules", ""]) {
  try { ({ chromium } = from ? require(require.resolve("playwright", { paths: [from] })) : require("playwright")); break; } catch {}
}
if (!chromium) {
  console.log("readable: skipped, Playwright is not installed here. Open the space on a phone and read every screen instead.");
  process.exit(0);
}

/* The stand-in host: a dark theme that sets pale text and its own variables
   (named like ours on purpose), loaded AFTER app.css, then the shell's one
   line that paints the page white (space-shell/client/theme.css). */
const HOST = `<!DOCTYPE html><html class="dark"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="app.css">
<style>
  :root { color-scheme: dark; }
  html.dark { --ink: #e6edf7; --paper: #0a0a0a; --hl: #3a3a1a; --mark: #555; --foreground: #e6edf7; --background: #0a0a0a; }
  body { color: #e6edf7; background: #0a0a0a; font-family: system-ui; }
  #root { color: var(--foreground); }
  h1, h2, h3, p, span, a, button { color: inherit; }
</style>
<style>html, body, #root { min-height: 100%; margin: 0; background: #fff; }</style>
</head><body><div id="root"><div id="app"></div></div>
<script src="data/edition.js"></script><script src="data/library.js"></script><script src="data/faces.js"></script><script src="app.js"></script>
</body></html>`;

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0]);
  if (url === "/host.html") { res.writeHead(200, { "content-type": "text/html" }); return res.end(HOST); }
  const file = path.join(ROOT, url === "/" ? "index.html" : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/${plain ? "index.html" : "host.html"}`;

/* Runs in the page: every visible element with its own text, its colour
   (with ancestor opacity) and the first solid background behind it. */
function audit() {
  const parse = (c) => { const m = c.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const mix = (fg, bg, a) => fg.map((v, i) => v * a + bg[i] * (1 - a));
  const out = [];
  for (const el of document.querySelectorAll("#app *")) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (!own && !el.matches("a, button")) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) continue;
    const s = getComputedStyle(el);
    if (s.visibility === "hidden") continue;
    if (el.closest("[aria-hidden='true']") && !el.closest("[data-target]")) continue;
    let op = 1, bg = null;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) {
      const cs = getComputedStyle(n);
      op *= Number(cs.opacity);
      const c = parse(cs.backgroundColor);
      /* a torn strip is a picture of white paper behind the line */
      if (!bg && n.classList.contains("strip")) bg = [255, 253, 248];
      if (!bg && (c[3] ?? 1) > 0.5) bg = c.slice(0, 3);
    }
    if (op < 0.05) continue;
    /* Where the letters really are: a long word can spill out of its own box. */
    const edge = { left: r.left, right: r.right };
    for (const n of el.childNodes) {
      if (n.nodeType !== 3 || !n.textContent.trim()) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      for (const q of range.getClientRects()) { edge.left = Math.min(edge.left, q.left); edge.right = Math.max(edge.right, q.right); }
    }
    /* Text a box clips on purpose (a name cut with "…") only shows inside that box.
       The page itself (html, body, #app) clips sideways too, but that is the bug. */
    for (let n = el; n && n.id !== "app" && n !== document.body; n = n.parentElement) {
      if (getComputedStyle(n).overflowX === "visible") continue;
      const c = n.getBoundingClientRect();
      edge.left = Math.max(edge.left, c.left); edge.right = Math.min(edge.right, c.right);
    }
    bg = bg ?? [255, 255, 255];
    const fill = s.webkitTextFillColor && s.webkitTextFillColor !== s.color ? s.webkitTextFillColor : s.color;
    const fc = parse(fill);
    const fg = mix(mix(fc.slice(0, 3), bg, fc[3] ?? 1), bg, op);
    const L1 = lum(fg), L2 = lum(bg);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const need = parseFloat(s.fontSize) >= 24 ? 3 : 4.5;
    out.push({ need, text: el.textContent.trim().replace(/\s+/g, " ").slice(0, 40), ratio: Math.round(ratio * 10) / 10, color: fill, bg: `rgb(${bg.join(",")})`, op: Math.round(op * 100) / 100, out: Math.round(Math.max(edge.right - innerWidth, -edge.left, 0)) });
  }
  return out;
}

const b = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const shots = process.env.READABLE_SHOTS;
let bad = 0, seen = 0;
for (const lights of ["light", "dark"])
for (const [kind, viewport, phone] of [["phone", { width: 390, height: 844 }, true], ["small phone", { width: 360, height: 740 }, true], ["narrowest phone", { width: 320, height: 640 }, true], ["desktop", { width: 1440, height: 900 }, false]]) {
  const size = `${kind}, ${lights}`;
  /* the store follows the device's light or dark the first time */
  const ctx = await b.newContext({ viewport, timezoneId: "Asia/Dubai", isMobile: phone, hasTouch: phone, colorScheme: lights, reducedMotion: "reduce" });
  /* Each screen on a fresh page: the store replays its opening on every load. */
  const screen = async (name, hash, act) => {
    const p = await ctx.newPage();
    await p.goto(base + hash); await p.waitForTimeout(700);
    if (act) await act(p);
    await p.waitForTimeout(900);
    if (shots) await p.screenshot({ path: path.join(shots, `${size.replace(", ", "-").replace(/ /g, "-")}-${name}.png`) });
    const rows = await p.evaluate(audit);
    await p.close();
    seen += rows.length;
    const low = rows.filter((r) => r.ratio < r.need || r.out > 1);
    bad += low.length;
    console.log(`${low.length ? "FAIL" : "ok  "}  ${size}, ${name}: ${rows.length} elements, lowest contrast ${rows.length ? Math.min(...rows.map((r) => r.ratio)) : "-"}:1`);
    for (const r of low.slice(0, 8)) console.log(r.out > 1 ? `        ${r.out}px past the screen edge: "${r.text || "(button)"}"` : `        ${r.ratio}:1  "${r.text}"  ${r.color} on ${r.bg}${r.op < 1 ? ` at opacity ${r.op}` : ""}`);
  };
  const skip = async (p) => { const s = p.getByRole("button", { name: /skip/i }); if (await s.count()) { await s.first().click(); await p.waitForTimeout(600); } };
  await screen("opening", "", null);
  await screen("today", "", skip);
  for (const n of [0, 1, 2]) await screen(`look ${n + 1}`, `#look/${n}`, null);
  await screen("tell", "#look/0", (p) => p.getByRole("button", { name: /tell muse/i }).first().click());
  await screen("receipt", "#look/0", (p) => p.getByRole("button", { name: /^buy it$/i }).click());
  await ctx.close();
}
await b.close(); server.close();
const where = plain ? "on the bare page" : "inside a dark host";
console.log(bad ? `readable: ${bad} of ${seen} elements unreadable or cut off ${where}` : `readable: OK, ${seen} elements, all at 4.5:1 or better (3:1 for big letters) and on screen, lights on and off, ${where}`);
process.exit(bad ? 1 : 0);
