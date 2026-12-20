/* The data Muse writes (data/edition.js, data/library.js) and what the page
   derives from it. One place for every type; screens only read Look and Piece. */

export type RawItem = {
  brand: string; name: string; price: number; was?: number | null; size: string;
  img: string; url: string; onYou?: string; cat?: string; isNew?: boolean;
  why?: string; reasons?: string[];
};
export type RawOutfit = {
  slot: string; name: string; tagline?: string; total?: number; why?: string;
  editorial?: string; studio?: string; realLife?: string;
  /* the day's one video (mp4, 9:16). Set it on one look only; it plays first. */
  video?: string;
  shots?: { src: string; scene?: string; kind?: string }[];
  scenes?: { editorial?: string; studio?: string; realLife?: string };
  items: RawItem[];
};
export type RawEdition = { date: string; market?: string; currency: string; note?: string; portrait?: string; outfits: RawOutfit[] };
export type RawLibrary = { profile?: { name?: string; sizes?: { label: string; value: string }[] } };

export type Piece = RawItem & { id: string; cat: string };
export type Shot = { src: string; caption: string; video?: string };
export type Look = {
  i: number; slot: string; emoji: string; label: string; hue: string;
  name: string; why: string; total: number; was: number; off: number;
  cover: string[]; shots: Shot[]; pieces: Piece[]; video?: string;
};

/* Where Sai is. The timezone is the only signal a static page has; it is a
   guess (travel, VPN), so Setup lets him change it. */
export type Market = { id: "AE" | "IN"; city: string; currency: string; zones: string[] };
export const MARKETS: Market[] = [
  { id: "AE", city: "Dubai", currency: "AED", zones: ["Asia/Dubai", "Asia/Muscat"] },
  { id: "IN", city: "Bangalore", currency: "INR", zones: ["Asia/Kolkata", "Asia/Calcutta"] },
];
export const timeZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { return ""; } };
export const marketForZone = (tz: string) => MARKETS.find((m) => m.zones.includes(tz)) ?? null;
export const marketForCurrency = (c: string) => MARKETS.find((m) => m.currency === c) ?? null;
export const localTime = () => new Date().toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", weekday: "short" });

const SLOTS: Record<string, { emoji: string; label: string; hue: string }> = {
  discounts: { emoji: "💸", label: "Deep discounts", hue: "bg-marigold" },
  drops: { emoji: "🔥", label: "Hot right now", hue: "bg-coral" },
  gaps: { emoji: "🧩", label: "New for you", hue: "bg-sky" },
  personal: { emoji: "🧩", label: "Made for you", hue: "bg-sky" },
};
const CAT: [RegExp, string][] = [
  [/sneaker|shoe|loafer|boot|sandal|trainer/, "Shoes"],
  [/jean|pant|trouser|cargo|short|chino|jogger/, "Bottoms"],
  [/tee|t-shirt|shirt|polo|hoodie|sweat|knit|jacket|overshirt|top/, "Tops"],
];
const catOf = (it: RawItem) => it.cat ?? CAT.find(([re]) => re.test(it.name.toLowerCase()))?.[1] ?? "Extras";
export const CAT_EMOJI: Record<string, string> = { Tops: "👕", Bottoms: "👖", Shoes: "👟", Extras: "🕶️" };

const isPath = (u: unknown): u is string => typeof u === "string" && !u.includes("..") && /^[\w./-]+$|^https:\/\/|^blob:|^data:image\//.test(u);
export const https = (u: unknown) => (typeof u === "string" && /^https:\/\//i.test(u) ? u : "");
export const host = (u: string) => { try { return new URL(u).hostname.replace(/^(www|en-ae|en)\./, ""); } catch { return ""; } };

/* Muse's file is written by a model every morning. Read it forgivingly:
   "AED 27" or "27" both become 27, a piece with no name or price is dropped,
   a look with no pieces is dropped. tools/check.mjs reports all of these. */
const num = (v: unknown) => { const n = typeof v === "number" ? v : Number(String(v ?? "").replace(/[^\d.]/g, "")); return Number.isFinite(n) && n > 0 ? n : 0; };
const str = (v: unknown) => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const item = (it: RawItem): RawItem => ({
  ...it, brand: str(it.brand), name: str(it.name), size: str(it.size), img: str(it.img), url: str(it.url),
  price: num(it.price), was: num(it.was) || null, reasons: Array.isArray(it.reasons) ? it.reasons.map(str).filter(Boolean) : undefined,
});

export function toLooks(e: RawEdition): Look[] {
  const outfits = (Array.isArray(e.outfits) ? e.outfits : [])
    .filter((o) => o && typeof o === "object")
    .map((o) => ({ ...o, slot: str(o.slot) || "look", name: str(o.name) || "Today's look", items: (Array.isArray(o.items) ? o.items : []).filter(Boolean).map(item).filter((it) => it.name && it.price) }))
    .filter((o) => o.items.length);
  return outfits.map((o, i) => {
    const meta = SLOTS[o.slot] ?? { emoji: "👕", label: o.slot, hue: "bg-sky" };
    const pieces = o.items.map((it, j) => ({ ...it, id: `${o.slot}-${j}`, cat: catOf(it) }));
    const total = pieces.reduce((a, p) => a + p.price, 0);
    const was = pieces.reduce((a, p) => a + (p.was && p.was > p.price ? p.was : p.price), 0);
    const sc = o.scenes ?? {};
    const base: Shot[] = o.shots?.length
      ? o.shots.map((s) => ({ src: s.src, caption: s.scene ?? "" }))
      : ([["editorial", sc.editorial], ["studio", sc.studio], ["realLife", sc.realLife]] as const)
          .map(([k, cap]) => ({ src: o[k] ?? "", caption: cap ?? "" }));
    const onYou = pieces.map((p) => ({ src: p.onYou ?? "", caption: `${CAT_EMOJI[p.cat]} ${p.brand}` }));
    const shots: Shot[] = [...base, ...onYou].filter((s) => isPath(s.src));
    const video = isPath(o.video) ? o.video : undefined;
    if (video) shots.unshift({ src: shots[0]?.src ?? "", caption: sc.editorial ?? "", video });
    return {
      i, slot: o.slot, ...meta, name: o.name, why: o.why ?? o.tagline ?? "",
      total, was, off: was > total ? Math.round((1 - total / was) * 100) : 0,
      cover: [o.editorial, o.studio, o.realLife, ...pieces.map((p) => p.img)].filter(isPath),
      shots, pieces, video,
    };
  });
}

export const money = (currency: string, n: number) => `${currency} ${n.toLocaleString("en")}`;
