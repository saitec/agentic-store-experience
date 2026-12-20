import { Component, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import "./theme.css";
import App from "./App";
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
    return (
      <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center gap-4 px-4">
        <span className="text-[48px]" aria-hidden>🧵</span>
        <h1 className="font-serif text-[40px] leading-[1.1] tracking-[-0.02em]">A loose thread</h1>
        <p className="text-[16px] text-ink-2">Something in today's looks didn't load. Muse will fix it on the next run.</p>
        <div><button type="button" className="h-10 rounded-full bg-accent px-4 text-[14px] font-medium text-white transition-colors hover:bg-accent-ink"
          onClick={() => { location.hash = "#today"; location.reload(); }}>Try again</button></div>
      </main>
    );
  }
}

const w = window as unknown as { EDITION?: RawEdition; LIBRARY?: RawLibrary };
const e = w.EDITION && typeof w.EDITION === "object" ? w.EDITION : null;
try { if (e) initDay(String(e.date || "today")); } catch (err) { console.error(err); }

let el = document.getElementById("app");
if (!el) { el = document.createElement("div"); el.id = "app"; document.body.appendChild(el); }
createRoot(el).render(<Safe><App e={e} lib={w.LIBRARY ?? {}} /></Safe>);
