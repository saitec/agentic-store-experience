/* Saitec. Data first (data/edition.js, data/library.js), then one tree into #app. */
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { storeName, toEdition, type Library } from "./model";
import "@astryxdesign/core/astryx.css";
import "./theme/muse.css";
import "./store.css";

const w = window as unknown as { EDITION?: Record<string, unknown>; LIBRARY?: Library };
document.title = storeName();
createRoot(document.getElementById("app")!).render(<App edition={toEdition(w.EDITION)} library={w.LIBRARY ?? {}} />);
