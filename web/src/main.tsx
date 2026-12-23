import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./saitec.css";
import App, { Empty } from "./App";
import { initDay } from "./store";
import type { RawEdition, RawLibrary } from "./model";

/* If today's data breaks a screen, Sai sees a calm page, never a blank one.
   The details go to the console for Muse (node tools/check.mjs finds them first). */
class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(err: unknown) { console.error("Saitec could not draw this screen:", err); }
  render() {
    if (!this.state.broken) return this.props.children;
    return <Empty title="A loose thread." line="Something in today's looks didn't load. Muse fixes it on the next run."
      onRetry={() => { location.hash = "#today"; location.reload(); }} />;
  }
}

const w = window as unknown as { EDITION?: RawEdition; LIBRARY?: RawLibrary };
const e = w.EDITION && typeof w.EDITION === "object" ? w.EDITION : null;
try { if (e) initDay(String(e.date || "today")); } catch (err) { console.error(err); }

let el = document.getElementById("app");
if (!el) { el = document.createElement("div"); el.id = "app"; document.body.appendChild(el); }
/* the ShopOS tokens live on #app itself, so a host page's own variables never reach the store */
el.dataset.theme ||= "light";
createRoot(el).render(<Safe><App e={e} lib={w.LIBRARY ?? {}} /></Safe>);
