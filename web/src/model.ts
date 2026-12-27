/* The data Muse writes (data/edition.js, data/library.js) and what the page
   derives from it. The shape is documented once, in MUSE.md. */
import { MOODS, REASONS, THEMES } from "./themes.js";

export type Mood = keyof typeof MOODS;
export type Reason = { from: keyof typeof REASONS; text: string };
export type Piece = { id: string; brand: string; name: string; size: string; price: number; was: number | null; url: string; img: string; why: string; resized?: boolean };
export type Box = {
  n: number; id: string; theme: string; title: string; name: string; why: string; colour: "blue" | "lilac" | "yellow";
  moods: Mood[]; reasons: Reason[]; photos: string[]; pieces: Piece[]; total: number; was: number; off: number;
};
export type Film = { src: string; poster: string; song: string };
export type Edition = { date: string; city: string; country: string; currency: string; who: string; film: Film | null; boxes: Box[] };
export type Library = { store?: string; profile?: { name?: string; sizes?: { label: string; value: string }[] } };
export type Place = { city: string; country: string; tz: string; how: "gps" | "clock" };

/* the name over the door */
export const storeName = () => (window as unknown as { LIBRARY?: Library }).LIBRARY?.store?.trim() || "Saitec";
export const timeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } };
export const https = (u: string) => (/^https:\/\/\S+$/i.test(u) ? u : "");
export const host = (u: string) => { try { return new URL(u).hostname.replace(/^(www|en-ae|en)\./, ""); } catch { return ""; } };
export const money = (currency: string, n: number) => `${currency}\u00a0${n.toLocaleString("en")}`;
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const shortDate = (d: string) => { const t = new Date(`${d}T12:00:00`); return isNaN(+t) ? d : t.toLocaleDateString("en-GB", { day: "numeric", month: "long" }); };

/* Muse's file is written by a model every morning. Read it forgivingly so the page never
   goes blank: "AED 27" and "27" both become 27, a piece with no name or price is dropped,
   a box with no pieces is dropped. `node muse.mjs check` reports each before it ships. */
type Raw = Record<string, unknown>;
const num = (v: unknown) => { const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.]/g, "")); return Number.isFinite(n) && n > 0 ? n : 0; };
const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
/* words only: emoji look different on every phone */
const words = (v: unknown) => str(v).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, "").replace(/\s{2,}/g, " ").trim();
const list = (v: unknown): Raw[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
const path = (u: unknown): string => (typeof u === "string" && !u.includes("..") && /^[\w./-]+$|^https:\/\/|^blob:|^data:(image|video)\//.test(u) ? u : "");
const COLOURS = ["blue", "lilac", "yellow"] as const;

/* The profile's size always wins over the size a box was packed in. Muse checks it is in
   stock before paying (skills/checkout). `resized` lets the receipt say so. */
export function inMySizes(b: Box, s: { top: string; waist: string; shoes: string }): Box {
  const mine = (z: string) => (/^waist/i.test(z) ? s.waist && `Waist ${s.waist}` : /^uk/i.test(z) ? s.shoes : /^(x{0,2}s|m|x{0,2}l|[34]xl)$/i.test(z) ? s.top : "") || z;
  return { ...b, pieces: b.pieces.map((p) => { const size = mine(p.size); return { ...p, size, resized: size !== p.size }; }) };
}

export function toEdition(e: Raw | null | undefined): Edition | null {
  if (!e || typeof e !== "object") return null;
  const f = (e.film ?? null) as Raw | null;
  const src = f ? path(f.src) : "";
  const boxes = list(e.boxes).map((o): Box | null => {
    const theme = str(o.theme) || "box";
    const T = (THEMES as Record<string, { title: string; moods: string[] }>)[theme];
    const pieces = list(o.pieces).map((p, j): Piece => ({
      id: `${theme}-${j + 1}`, brand: str(p.brand), name: str(p.name), size: str(p.size), price: num(p.price),
      was: num(p.was) || null, url: str(p.url), img: path(p.img), why: words(p.why),
    })).filter((p) => p.name && p.price);
    if (!pieces.length) return null;
    const total = pieces.reduce((a, p) => a + p.price, 0);
    const was = pieces.reduce((a, p) => a + (p.was && p.was > p.price ? p.was : p.price), 0);
    return {
      n: 0, id: theme, theme, title: T?.title ?? (words(o.name) || "Today's box"), name: words(o.name), why: words(o.why), colour: "blue",
      moods: ((Array.isArray(o.moods) && o.moods.length ? o.moods : T?.moods ?? []) as unknown[]).map(str).filter((m): m is Mood => m in MOODS),
      reasons: list(o.reasons).map((r) => ({ from: str(r.from) as Reason["from"], text: words(r.text) })).filter((r) => r.text && r.from in REASONS),
      photos: (Array.isArray(o.photos) ? o.photos : []).map(path).filter(Boolean),
      pieces, total, was, off: was > total ? Math.round((1 - total / was) * 100) : 0,
    };
  }).filter((b): b is Box => !!b).slice(0, 3).map((b, i) => ({ ...b, n: i + 1, colour: COLOURS[i] }));
  return {
    date: str(e.date), city: str(e.city), country: str(e.country), currency: str(e.currency), who: str(e.who),
    film: src ? { src, poster: path(f?.poster), song: words(f?.song) } : null, boxes,
  };
}
