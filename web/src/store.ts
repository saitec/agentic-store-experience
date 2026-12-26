/* Everything the page remembers. Two documents, on the device and in the space's
   database (window.claude.use("db")), where Muse reads them:
     feedback/<edition date>   one day: mood, what was left out, the order, notes
     feedback/2000-01-01       who they are: the onboarding answers (PROFILE_KEY)
   The page writes everything except `muse`, which is Muse's reply to an order.
   Field list for Muse: MUSE.md, "What the store saves". */
import { useSyncExternalStore } from "react";
import type { Mood } from "./model";
import { PROFILE_KEY, VOICE_KEY } from "./themes.js";

export type Context = { city: string; country: string; tz: string; how: "gps" | "clock"; at: number };
export type Note = { at: string; screen: string; text: string; city: string };
export type Order = {
  box: string; city: string; currency: string; total: number;
  pieces: { brand: string; name: string; size: string; price: number; url: string }[];
  approvedAt: string; status: "sent" | "cancelled";
};
export type Muse = { status: "checking" | "bought" | "stopped"; note?: string };
export type Day = {
  edition: string; context: Context | null; mood: Mood | null; opened: string[]; skipped: string[];
  order: Order | null; reshop: string | null; notes: Note[]; muse: Muse | null; updatedAt: number;
};
export type Who = "man" | "woman" | "both";
export type Profile = {
  who: Who | null; likes: string[]; dislikes: string[];
  sizes: { top: string; waist: string; shoes: string }; said: string; done: boolean; updatedAt: number;
};
export type Voice = { audio: string; type: string; heard: boolean; updatedAt: number };

type Snap = { exists: boolean; data: () => Record<string, unknown> };
type Doc = { get: () => Promise<Snap>; set: (d: unknown) => Promise<void>; onSnapshot?: (cb: (s: Snap) => void) => () => void };
declare global { interface Window { claude?: { use: (n: string) => Promise<unknown> } } }

/* one document: this device first, the database behind it, the newest write wins */
function makeDoc<T extends { updatedAt: number }>(blank: T, adopt?: (now: T, cloud: Partial<T>) => T) {
  let value = blank, key = "", cloud: Doc | null = null;
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((l) => l());
  const keep = () => { try { localStorage.setItem(`saitec:${key}`, JSON.stringify(value)); } catch { /* memory only */ } };
  const take = (s: Snap) => {
    if (!s.exists) return;
    const d = s.data() as Partial<T>;
    if ((d.updatedAt ?? 0) > value.updatedAt) value = { ...value, ...d };
    if (adopt) value = adopt(value, d);
    keep(); emit();
  };
  return {
    get: () => value,
    async open(k: string) {
      key = k;
      try { value = { ...value, ...(JSON.parse(localStorage.getItem(`saitec:${k}`) || "{}") as Partial<T>) }; } catch { /* fresh */ }
      try {
        const db = (await window.claude?.use("db")) as { doc: (p: string) => Doc } | null | undefined;
        if (!db) return;
        /* read before the first write, so a new phone never saves blanks over real answers */
        const doc = db.doc(`feedback/${k}`), first = await doc.get();
        take(first);
        cloud = doc;
        if (value.updatedAt > ((first.exists && Number(first.data().updatedAt)) || 0)) await doc.set(value);
        doc.onSnapshot?.(take);
      } catch { /* stays on the device */ }
    },
    /* Muse writes while the page is open (an order, a WhatsApp voice note): look again */
    async refresh() { try { const s = await cloud?.get(); if (s) take(s); } catch { /* next time */ } },
    set(patch: Partial<T>) {
      value = { ...value, ...patch, updatedAt: Date.now() };
      keep(); emit();
      cloud?.set(value).catch(() => { /* the next change carries it */ });
    },
    use: () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l); }; }, () => value),
  };
}

export const day = makeDoc<Day>(
  { edition: "", context: null, mood: null, opened: [], skipped: [], order: null, reshop: null, notes: [], muse: null, updatedAt: 0 },
  (now, cloud) => (cloud.muse ? { ...now, muse: cloud.muse } : now),
);
export const profile = makeDoc<Profile>(
  { who: null, likes: [], dislikes: [], sizes: { top: "", waist: "", shoes: "" }, said: "", done: false, updatedAt: 0 },
  /* answered once, on any phone, by tap or by WhatsApp: never asked again */
  (now, cloud) => (cloud.done && !now.done ? { ...now, ...cloud } : now),
);
export const voice = makeDoc<Voice>({ audio: "", type: "", heard: false, updatedAt: 0 });

/* Open both. A slow database never holds up someone this phone knows; someone new waits a
   little longer, so a person who has answered elsewhere is not asked twice. */
export function openStore(edition: string): Promise<unknown> {
  day.set = ((set) => (p: Partial<Day>) => set({ edition, ...p }))(day.set);
  const both = Promise.all([day.open(edition || "today"), profile.open(PROFILE_KEY), voice.open(VOICE_KEY)]);
  return Promise.race([both, new Promise((r) => setTimeout(r, profile.get().done ? 1500 : 6000))]);
}
