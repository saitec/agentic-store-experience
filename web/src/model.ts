/* The data Muse writes every day (data/edition.js, data/library.js) and what
   the page derives from it. The shape is documented once, in MUSE.md. */

export type RawPiece = { brand: string; name: string; size: string; price: number; was?: number | null; url: string; img: string; why?: string; onYou?: string };
export type RawLook = { slot: string; name: string; why?: string; photos: string[]; pieces: RawPiece[] };
export type RawEdition = { date: string; currency: string; video?: string; looks: RawLook[] };
export type RawLibrary = { profile?: { name?: string; sizes?: { label: string; value: string }[] } };

export type Piece = RawPiece & { id: string; why: string };
export type Look = { i: number; slot: string; name: string; word: string; why: string; total: number; was: number; off: number; photos: string[]; pieces: Piece[] };

/* Where the store is opened: web/src/places.js (shared with Muse's tools) */
export type Place = { city: string; country: string; tz: string; how: "gps" | "clock" };
export const timeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } };

/* Where Sai's face is in a photo, [x %, y %], from data/faces.js (python3 tools/faces.py) */
export const faceOf = (src: string): [number, number] | undefined => {
  const f = (window as { FACES?: Record<string, unknown> }).FACES?.[src];
  return Array.isArray(f) && typeof f[0] === "number" && typeof f[1] === "number" ? [f[0], f[1]] : undefined;
};

export const https = (u: string) => (/^https:\/\/\S+$/i.test(u) ? u : "");
export const host = (u: string) => { try { return new URL(u).hostname.replace(/^(www|en-ae|en)\./, ""); } catch { return ""; } };
export const money = (currency: string, n: number) => `${currency} ${n.toLocaleString("en")}`;
export const isPath = (u: unknown): u is string => typeof u === "string" && !u.includes("..") && /^[\w./-]+$|^https:\/\/|^blob:|^data:image\//.test(u);

/* Muse's file is written by a model every morning. Read it forgivingly so the
   page never goes blank: "AED 27" and "27" both become 27, a piece with no
   name or price is dropped, a look with no pieces is dropped.
   tools/check.mjs reports every one of these before the store ships. */
const num = (v: unknown) => { const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.]/g, "")); return Number.isFinite(n) && n > 0 ? n : 0; };
const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
/* a line in words only: emoji are not icons (they render differently on every phone) */
export const words = (v: unknown) => str(v).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, "").replace(/\s{2,}/g, " ").trim();
const list = <T,>(v: unknown): T[] => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);

/* one big line per look, said the way Sai would say it */
const wordFor = (slot: string, off: number, name: string) =>
  slot === "discounts" ? (off >= 10 ? `${off}% off.` : "Steal.") : slot === "drops" ? "Just dropped." : slot === "gaps" ? "New for you." : name;

export function toLooks(e: RawEdition): Look[] {
  return list<RawLook>(e.looks)
    .map((o) => {
      const slot = str(o.slot) || "look";
      const pieces: Piece[] = list<RawPiece>(o.pieces)
        .map((p, j) => ({
          ...p, id: `${slot}-${j}`, brand: str(p.brand), name: str(p.name), size: str(p.size), url: str(p.url), img: str(p.img),
          price: num(p.price), was: num(p.was) || null, why: words(p.why), onYou: isPath(p.onYou) ? p.onYou : undefined,
        }))
        .filter((p) => p.name && p.price);
      return { o, slot, pieces };
    })
    .filter((x) => x.pieces.length)
    .map(({ o, slot, pieces }, i) => {
      const total = pieces.reduce((a, p) => a + p.price, 0);
      const was = pieces.reduce((a, p) => a + (p.was && p.was > p.price ? p.was : p.price), 0);
      const off = was > total ? Math.round((1 - total / was) * 100) : 0;
      const name = str(o.name) || "Today's look";
      const photos = [...(Array.isArray(o.photos) ? o.photos : []), ...pieces.map((p) => p.onYou)].filter(isPath);
      return { i, slot, name, word: wordFor(slot, off, name), why: words(o.why), total, was, off, photos, pieces };
    });
}
