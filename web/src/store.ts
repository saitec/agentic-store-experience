/* Everything the page remembers, in one object per edition day. It lives on the
   device and, inside the artifact, in the database at feedback/<date>, which is
   where Muse reads it and writes checkout progress back. */
import { useSyncExternalStore } from "react";

/* the five checkout rows Sai sees; Muse writes them back as it works */
export type StepState = "todo" | "running" | "done" | "waiting" | "stopped" | "skipped";

export type Context = { city: string; market: string; tz: string; localTime: string; sizes: string; at: number };
export type Order = {
  look: string; currency: string; total: number; city: string; tz: string; localTime: string;
  pieces: { brand: string; name: string; size: string; price: number; url: string }[];
  approvedAt: string; status: "sent" | "cancelled";
  steps?: StepState[]; // written by Muse as it works
};
export type Day = { edition: string; context: Context | null; skipped: string[]; order: Order | null; reshop: string | null; updatedAt: number };

type Db = { doc: (p: string) => { get: () => Promise<Snap>; set: (d: unknown) => Promise<void>; onSnapshot?: (cb: (s: Snap) => void) => () => void } };
type Snap = { exists: boolean; data: () => Partial<Day>; metadata?: { fromCache?: boolean } };
declare global { interface Window { claude?: { use: (n: string) => Promise<unknown> } } }

const CONTEXT_KEY = "saitec5:context";
let day: Day;
let dayKey = "";
let cloud: ReturnType<Db["doc"]> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null") as T | null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* memory only */ } };

export function initDay(edition: string) {
  dayKey = `saitec5:${edition}`;
  const saved = read<Day>(dayKey);
  day = { edition, context: read<Context>(CONTEXT_KEY), skipped: [], order: null, reshop: null, updatedAt: 0, ...saved };
  void connect(edition);
}

async function connect(edition: string) {
  try {
    const db = (await window.claude?.use("db")) as Db | null | undefined;
    if (!db) return;
    const doc = db.doc(`feedback/${edition}`);
    cloud = doc;
    const adopt = (s: Snap) => {
      if (!s.exists) return;
      const d = s.data();
      /* Muse's progress always wins; everything else, the newest write wins. */
      const steps = d.order?.steps;
      if ((d.updatedAt ?? 0) > day.updatedAt) day = { ...day, ...d, context: d.context ?? day.context };
      if (steps && day.order) day = { ...day, order: { ...day.order, steps } };
      write(dayKey, day);
      emit();
    };
    const first = await doc.get();
    if (first.exists) adopt(first);
    else if (!first.metadata?.fromCache && day.updatedAt) await doc.set(day);
    doc.onSnapshot?.(adopt);
  } catch { /* stays on the device */ }
}

export function update(patch: Partial<Day>) {
  day = { ...day, ...patch, updatedAt: Date.now() };
  write(dayKey, day);
  if (patch.context) write(CONTEXT_KEY, patch.context);
  emit();
  if (cloud) cloud.set(day).catch(() => { /* retried on the next change */ });
}

export function useDay(): Day {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => day);
}
