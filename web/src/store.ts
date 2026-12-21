/* Everything the page remembers, one document per edition date: on the device,
   and in the artifact database (or the space's feedback actions) at
   feedback/<date>, where Muse reads it. The page writes Sai's fields; Muse
   writes only `muse`. Field list for Muse: MUSE.md, "What the store saves". */
import { useSyncExternalStore } from "react";

/* where he opened it: city, country (a code from places.js, "" if Muse can't shop there), how we know */
export type Context = { city: string; country: string; tz: string; how: "gps" | "clock"; sizes: string; at: number };
/* what he said after shaking the phone: Muse reads these on the next run */
export type Note = { at: string; screen: string; text: string; city: string };
export type Order = {
  look: string; city: string; currency: string; total: number;
  pieces: { brand: string; name: string; size: string; price: number; url: string }[];
  approvedAt: string; status: "sent" | "cancelled";
};
/* Muse's reply to an order: checking it, bought it, or stopped because something moved */
export type Muse = { status: "checking" | "bought" | "stopped"; note?: string };
export type Day = { edition: string; context: Context | null; skipped: string[]; order: Order | null; reshop: string | null; notes: Note[]; muse: Muse | null; updatedAt: number };

type Snap = { exists: boolean; data: () => Partial<Day> };
type Doc = { get: () => Promise<Snap>; set: (d: unknown) => Promise<void>; onSnapshot?: (cb: (s: Snap) => void) => () => void };
declare global { interface Window { claude?: { use: (n: string) => Promise<unknown> } } }

let day: Day;
let key = "";
let cloud: Doc | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const save = () => { try { localStorage.setItem(key, JSON.stringify(day)); } catch { /* memory only */ } };

export function initDay(edition: string) {
  key = `saitec:${edition}`;
  let saved: Partial<Day> = {};
  try { saved = JSON.parse(localStorage.getItem(key) || "{}") as Partial<Day>; } catch { /* fresh */ }
  day = { edition, context: null, skipped: [], order: null, reshop: null, notes: [], muse: null, updatedAt: 0, ...saved };
  void connect(edition);
}

async function connect(edition: string) {
  try {
    const db = (await window.claude?.use("db")) as { doc: (p: string) => Doc } | null | undefined;
    if (!db) return;
    cloud = db.doc(`feedback/${edition}`);
    const adopt = (s: Snap) => {
      if (!s.exists) return;
      const d = s.data();
      /* Sai's fields: the newest write wins. Muse's reply always wins. */
      if ((d.updatedAt ?? 0) > day.updatedAt) day = { ...day, ...d };
      if (d.muse) day = { ...day, muse: d.muse };
      save();
      emit();
    };
    const first = await cloud.get();
    if (first.exists) adopt(first);
    else if (day.updatedAt) await cloud.set(day);
    cloud.onSnapshot?.(adopt);
  } catch { /* stays on the device */ }
}

export function update(patch: Partial<Day>) {
  day = { ...day, ...patch, updatedAt: Date.now() };
  save();
  emit();
  cloud?.set(day).catch(() => { /* the next change carries it */ });
}

export function useDay(): Day {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => day);
}
