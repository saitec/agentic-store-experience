/* Shared by muse.mjs and tools/check.mjs. No dependencies. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { COUNTRIES as SHOPS, countryOfCurrency as byCurrency } from "../web/src/places.js";
import { DISLIKES, MOODS, REASONS, THEMES } from "../web/src/themes.js";
import { OWNER } from "./owner.mjs";

/* SAITEC_ROOT lets the tests run on a copy */
export const ROOT = process.env.SAITEC_ROOT || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const abs = (p) => path.join(ROOT, p);
export const has = (p) => fs.existsSync(abs(p));
export const read = (p) => fs.readFileSync(abs(p), "utf8");
export const write = (p, s) => { fs.mkdirSync(path.dirname(abs(p)), { recursive: true }); fs.writeFileSync(abs(p), s); };
export const json = (p, or = null) => { try { return JSON.parse(read(p)); } catch { return or; } };
export const load = (p, key) => { const w = {}; vm.runInNewContext(read(p), { window: w }); return JSON.parse(JSON.stringify(w[key] ?? null)); };
export const edition = () => { try { return load("data/edition.js", "EDITION"); } catch { return null; } };
export const library = () => { try { return load("data/library.js", "LIBRARY") ?? {}; } catch { return {}; } };

const HEAD = `/* Today's edition. Written by muse.mjs, read by the store. Shape: MUSE.md, "The edition".
   Nothing private goes in here. */
`;
export const saveEdition = (e) => write("data/edition.js", `${HEAD}window.EDITION = ${JSON.stringify(e, null, 2)};\n`);
export const logPath = (date) => `prompts/log/${date}.md`;

/* whose store this is, and the countries it can shop: the table, plus the owner's own country and budget */
export const owner = () => json(OWNER);
export const COUNTRIES = (() => {
  const o = owner(), all = { ...SHOPS };
  if (o?.country && (o.budget || !all[o.country])) all[o.country] = { name: all[o.country]?.name ?? o.country, currency: all[o.country]?.currency ?? o.currency, budget: o.budget };
  return all;
})();
/* euros are spent in many countries: the owner's comes first */
export const countryOfCurrency = (c) => { const k = owner()?.country; return k && COUNTRIES[k]?.currency === c ? k : byCurrency(c) || (Object.keys(COUNTRIES).find((x) => COUNTRIES[x].currency === c) ?? ""); };
export const countryOf = (e) => (e?.country in COUNTRIES ? e.country : countryOfCurrency(e?.currency));
export const budgetOf = (currency) => COUNTRIES[countryOfCurrency(currency)]?.budget ?? 0;
export const total = (b) => b.pieces.reduce((a, p) => a + p.price, 0);
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const todayIn = (tz) => { try { return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date()); } catch { return new Date().toISOString().slice(0, 10); } };
export const run = (cmd, args, o = {}) => execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...o });
export const hasBin = (cmd) => { try { execFileSync(cmd, ["-version"], { stdio: "ignore" }); return true; } catch { return false; } };

/* width, height and type from the file's own bytes */
export function inspect(p) {
  const b = fs.readFileSync(path.isAbsolute(p) ? p : abs(p)), kb = Math.round(b.length / 1024);
  if (b.slice(0, 4).toString("hex") === "89504e47") return { type: "png", w: b.readUInt32BE(16), h: b.readUInt32BE(20), kb };
  if (b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP") {
    const c = b.slice(12, 16).toString();
    if (c === "VP8X") return { type: "webp", w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3), kb };
    if (c === "VP8L") { const v = b.readUInt32LE(21); return { type: "webp", w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff), kb }; }
    return { type: "webp", w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff, kb };
  }
  if (b[0] === 0xff && b[1] === 0xd8) return { type: "jpeg", w: 0, h: 0, kb };
  if (b.slice(4, 8).toString() === "ftyp") return { type: "mp4", kb };
  return { type: "unknown", kb };
}
export function probe(p) {
  try {
    const j = JSON.parse(run("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height:format=duration", "-of", "json", path.isAbsolute(p) ? p : abs(p)]));
    const v = j.streams.find((s) => s.codec_type === "video"), a = j.streams.find((s) => s.codec_type === "audio");
    return { codec: v?.codec_name, w: v?.width, h: v?.height, audio: a?.codec_name, secs: Number(j.format.duration) };
  } catch { return null; }
}

/* Everything that can be wrong with one box, as [level, what, fix]. Used when a box goes in
   and again before it ships, so the two never disagree. */
const EMOJI = /\p{Extended_Pictographic}/u, FAKE = /example\.(com|org)|placeholder|localhost|TODO|lorem/i;
export function boxProblems(b, { currency, dislikes = [], recent = [] } = {}) {
  const out = [], err = (w, f) => out.push(["ERROR", w, f]), warn = (w, f) => out.push(["warn", w, f]);
  if (!b || typeof b !== "object") return [["ERROR", "is not an object", "start from: node muse.mjs box 1"]];
  if (!(b.theme in THEMES)) err(`theme "${b.theme}" does not exist`, `one of: ${Object.keys(THEMES).join(", ")}`);
  for (const k of ["name", "why"]) if (!String(b[k] ?? "").trim()) err(`no ${k}`, `write it: ${k === "name" ? "a few words" : "one line, plain, said to them"}`);
  if (String(b.why ?? "").length > 110) warn(`why is ${b.why.length} characters`, "one line, under 110");
  if (FAKE.test(JSON.stringify(b))) err("has a TODO or a placeholder link", "fill it with the real thing");
  if (EMOJI.test(JSON.stringify(b))) err("has an emoji", "words only");
  const reasons = Array.isArray(b.reasons) ? b.reasons : [];
  if (reasons.length < 2 || reasons.length > 3) err(`${reasons.length} reasons`, "2 or 3, each a real fact");
  reasons.forEach((r, i) => {
    if (!(r?.from in REASONS)) err(`reason ${i + 1}: from "${r?.from}"`, `one of: ${Object.keys(REASONS).join(", ")}`);
    if (!r?.text || r.text.length > 60) err(`reason ${i + 1}: ${r?.text ? `${r.text.length} characters` : "empty"}`, "under 60 characters");
  });
  if ((b.moods ?? []).some((m) => !(m in MOODS))) err(`moods ${JSON.stringify(b.moods)}`, `from: ${Object.keys(MOODS).join(", ")}, or leave it out`);
  const ps = Array.isArray(b.pieces) ? b.pieces : [];
  if (!ps.length || ps.length > 4) err(`${ps.length} pieces`, "1 to 4");
  ps.forEach((p, i) => {
    const at = `piece ${i + 1}`;
    for (const k of ["brand", "name", "size", "look"]) if (!String(p[k] ?? "").trim()) err(`${at}: no ${k}`, k === "look" ? "what a camera sees, for the photo prompt: \"plain black crew-neck tee\"" : "copy it from the product page");
    if (typeof p.price !== "number" || !(p.price > 0)) err(`${at}: price ${JSON.stringify(p.price)}`, "a number, read on the product page today");
    if (p.was != null && !(typeof p.was === "number" && p.was > p.price)) err(`${at}: was ${JSON.stringify(p.was)}`, "the crossed-out price, higher than price, or null");
    if (!/^https:\/\/[^/]+\/.+/.test(p.url ?? "")) err(`${at}: url`, "the product page itself, https");
    if (!p.img) err(`${at}: no img`, "the shop's own photo: a file or an https link");
    const text = `${p.name} ${p.look}`.toLowerCase();
    for (const d of dislikes) { const w = d.toLowerCase().replace(/^(big|loud) /, "").replace(/ fits?$/, "").replace(/s$/, ""); if (text.includes(w)) warn(`${at}: "${p.name}" may be on the never-send list (${d})`, "swap it unless you are sure it is not"); }
    const seen = recent.find((h) => h.url === p.url);
    if (seen) warn(`${at}: was already in a box on ${seen.date}`, "send something new, unless it is a uniform box or the price dropped");
  });
  if (b.theme === "deals" && ps.some((p) => !p.was)) err("a deals box with a piece that is not reduced", "every piece needs a real was price, or use the theme prices");
  const max = budgetOf(currency), sum = ps.reduce((a, p) => a + (Number(p.price) || 0), 0);
  if (max && sum > max) warn(`costs ${currency} ${sum}, over the ${currency} ${max} budget`, "swap a piece");
  return out;
}

/* pieces from the last 7 days, today left out */
export const recentPieces = (date) => (json("data/history.json", []) ?? []).filter((d) => d.date !== date && daysBetween(d.date, date) <= 7).flatMap((d) => d.boxes.flatMap((b) => b.pieces.map((p) => ({ ...p, date: d.date }))));

/* what the store saved, once Muse has copied it into .muse/ (never committed) */
export const PROFILE = ".muse/profile.json", FEEDBACK = ".muse/feedback.json", VOICE = ".muse/voice.json";
export const profile = () => json(PROFILE), feedback = () => json(FEEDBACK);
export { DISLIKES, MOODS, REASONS, THEMES };
