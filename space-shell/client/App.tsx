// The Saitec space shell: a host for the engine, nothing else.
// 1. loads today's data and the engine's CSS (copied in by scripts/sync-from-github.mjs)
// 2. rewrites image paths to bundled assets
// 3. gives the engine window.claude.use("db") backed by the feedback actions,
//    so Sai's choices reach feedback/<date> for Muse
// 4. renders one empty #app and imports the engine, which draws the whole store into it
import { useEffect } from "react";
import { api } from "./api";
import { SAITEC_ASSETS } from "./saitec/images";
import "./saitec/data/edition.js";
import "./saitec/data/library.js";
import "./saitec/data/faces.js";
import "./saitec/app.css";
import "./theme.css";

type AnyRecord = Record<string, unknown>;

function rewritePaths(value: unknown): unknown {
  if (typeof value === "string") return SAITEC_ASSETS[value] ?? value;
  if (Array.isArray(value)) return value.map(rewritePaths);
  if (value && typeof value === "object") {
    const out: AnyRecord = {};
    for (const [k, v] of Object.entries(value as AnyRecord)) out[k] = rewritePaths(v);
    return out;
  }
  return value;
}

let booted = false;
function boot() {
  if (booted) return;
  booted = true;
  const w = window as unknown as AnyRecord;
  if (w.EDITION) w.EDITION = rewritePaths(w.EDITION);
  if (w.LIBRARY) w.LIBRARY = rewritePaths(w.LIBRARY);
  // where Sai's face is, keyed by photo path: the keys move with the paths
  if (w.FACES) w.FACES = Object.fromEntries(Object.entries(w.FACES as AnyRecord).map(([k, v]) => [SAITEC_ASSETS[k] ?? k, v]));
  w.claude = {
    use: async (name: string) =>
      name !== "db" ? null : {
        doc: (path: string) => {
          const date = path.replace(/^feedback\//, "");
          return {
            get: async () => {
              const { payload } = await api.getFeedback({ date });
              return { exists: !!payload, data: () => (payload ? JSON.parse(payload) : {}) };
            },
            set: async (snapshot: AnyRecord) => {
              await api.saveFeedback({ date, payload: JSON.stringify(snapshot) });
            },
          };
        },
      },
  };
  void import("./saitec/app.js");
}

export function App() {
  useEffect(() => { boot(); }, []);
  return <div id="app" />;
}
