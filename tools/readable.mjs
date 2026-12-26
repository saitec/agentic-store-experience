#!/usr/bin/env node
/* The whole journey, walked like Sai would, in a stand-in for Muse's space: a dark host app
   with its own colours, and a small database behind window.claude.
     node tools/readable.mjs            inside the dark host
     node tools/readable.mjs --plain    the bare index.html
     node tools/readable.mjs --shots <folder>   keep a picture of every screen
   Fails when text is under 4.5:1 contrast (3:1 from 24 px), when anything runs past the screen,
   when the page throws an error, or when a new phone asks someone who is already known.
   Needs Playwright with Chromium. Without it, it says so and exits 0: then open the space on
   a phone and walk the journey by hand. */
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
<script src="data/edition.js"></script><script src="data/library.js"></script><script>window.claude={use:async()=>({doc:(p)=>({get:async()=>{const t=await(await fetch("/db/"+p)).text();return{exists:!!t,data:()=>JSON.parse(t)}},set:async(d)=>{await fetch("/db/"+p,{method:"PUT",body:JSON.stringify(d)})}})})}</script><script src="app.js"></script>
</body></html>`;

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".mp4": "video/mp4", ".woff2": "font/woff2" };
const db = new Map();
const server = http.createServer((req, res) => {
  if (req.url.startsWith("/db/")) {
    if (req.method !== "PUT") return res.end(db.get(req.url) ?? "");
    let t = ""; req.on("data", (c) => (t += c)); return req.on("end", () => { db.set(req.url, t); res.end(); });
  }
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

const at = process.argv.indexOf("--shots"), shots = at > 0 && path.resolve(process.argv[at + 1] ?? "shots");
if (shots) fs.mkdirSync(shots, { recursive: true });
const SAID = "I'm a guy I wear plain tees straight jeans and navy never send me big logos or neon I'm a medium waist 32 shoes UK 9";
const b = await chromium.launch();
let bad = 0, seen = 0;
const fail = (what) => { bad++; console.log(`FAIL  ${what}`); };
const SIZES = [["phone 390", 390, 844], ["phone 360", 360, 740], ["phone 320", 320, 568], ["desktop", 1280, 860]];
for (const [size, width, height] of SIZES) {
  db.clear();
  const phone = async () => {
    const ctx = await b.newContext({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1, hasTouch: width < 600, reducedMotion: "reduce", timezoneId: "Asia/Dubai" });
    /* headless Chromium has no speech service, so a stand-in hears one sentence */
    await ctx.addInitScript((said) => { window.SpeechRecognition = class { start() { setTimeout(() => this.onresult({ results: [[{ transcript: said }]] }), 60); } stop() { setTimeout(() => this.onend(), 30); } abort() {} }; }, SAID);
    const p = await ctx.newPage();
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => fail(`${size}: ${e.message}`));
    await p.goto(base); return p;
  };
  const look = async (p, name) => {
    await p.waitForTimeout(700);
    if (shots) await p.screenshot({ path: path.join(shots, `${size.replace(" ", "-")}-${name.replace(/ /g, "-")}.png`) });
    /* the whole page, a screen at a time */
    let rows = [];
    for (let y = 0, n = 0; n < 8; n++, y += height * 0.8) {
      const more = await p.evaluate((t) => { scrollTo(0, t); return t + innerHeight < document.documentElement.scrollHeight; }, y);
      rows.push(...await p.evaluate(audit)); if (!more) break;
    }
    await p.evaluate(() => scrollTo(0, 0));
    seen += rows.length;
    const low = [...new Map(rows.filter((r) => r.ratio < r.need || r.out > 1).map((r) => [r.text + r.ratio + r.out, r])).values()];
    bad += low.length;
    console.log(`${low.length ? "FAIL" : "ok  "}  ${size}, ${name}: ${rows.length} elements, lowest contrast ${Math.min(...rows.map((r) => r.ratio))}:1`);
    for (const r of low.slice(0, 8)) console.log(r.out > 1 ? `        ${r.out}px past the screen edge: "${r.text || "(button)"}"` : `        ${r.ratio}:1  "${r.text}"  ${r.color} on ${r.bg}`);
  };
  const press = (p, name) => p.getByRole("button", { name }).first().click();
  try {
    /* by tapping */
    let p = await phone();
    await look(p, "hello");
    await press(p, "WhatsApp"); await look(p, "whatsapp"); await press(p, "Back");
    await press(p, "I'll tap"); await look(p, "who"); await p.getByRole("radio", { name: "Women's" }).click();
    await press(p, "Next"); await look(p, "likes"); await press(p, "Surprise me"); await look(p, "never");
    await press(p, "I'm open to anything"); await look(p, "sizes"); await press(p, "Show me my boxes"); await look(p, "packing yours");
    await p.context().close(); db.clear();

    /* by voice, then the whole shop */
    p = await phone();
    const mic = await p.getByRole("button", { name: "Hold to talk" }).boundingBox();
    await p.mouse.move(mic.x + 40, mic.y + 40); await p.mouse.down(); await p.waitForTimeout(500); await look(p, "listening"); await p.mouse.up();
    await p.getByText("Got it. Right?").waitFor(); await look(p, "heard");
    await press(p, "That's me"); await look(p, "film");
    await press(p, /three boxes/); await p.getByRole("radio", { name: "Loud" }).click(); await look(p, "boxes");
    await p.locator(".crate").first().click(); await p.getByRole("button", { name: /I want this/ }).waitFor(); await look(p, "box");
    await press(p, /I want this/); if (!(await p.getByText("Waist 32").count())) fail(`${size}: the receipt does not use the profile's sizes`); await look(p, "receipt");
    await press(p, /Yes, buy it/); await look(p, "bought");
    await press(p, "Ask Muse"); await look(p, "ask"); await p.keyboard.press("Escape"); await p.waitForTimeout(500);
    await press(p, "You"); await look(p, "you");
    await p.context().close();

    /* a phone that has never seen Sai */
    if (!plain) {
      const me = JSON.parse(db.get("/db/feedback/2000-01-01") ?? "{}");
      if (!me.done || me.said !== SAID) fail(`${size}: the onboarding did not reach the database`);
      p = await phone(); await p.waitForTimeout(1200);
      if (await p.getByText("I'm Muse").count()) fail(`${size}: a second phone asks everything again`);
      if (JSON.parse(db.get("/db/feedback/2000-01-01")).who !== "man") fail(`${size}: a second phone overwrote the profile`);
      await p.context().close();
    }
  } catch (x) { fail(`${size}: the journey stops. ${x.message.split("\n")[0]}`); }
}
await b.close(); server.close();
const where = plain ? "on the bare page" : "inside a dark host";
console.log(bad ? `readable: ${bad} problems ${where}` : `readable: OK, ${seen} elements read ${where}, onboarding asked once`);
process.exit(bad ? 1 : 0);
