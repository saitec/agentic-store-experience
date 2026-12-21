/* The zine kit: hand-lettered type, paper, scribbles. Everything on screen is
   one of these three, plus photos. Look and rules: docs/design-review.md (v6). */
import type { CSSProperties, ReactNode } from "react";

/* same seed, same cut: a piece of paper never changes shape between renders */
export function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const tilt = (seed: number, max = 3) => { const r = rng(seed + 7); const v = 1 + r() * (max - 1); return seed % 2 ? v : -v; };

/* ── type ── Wiggle Wiggle Bold. `boil` cycles its three drawings of every letter. */
export function W({ as: As = "span", boil = false, className = "", style, children }: {
  as?: "span" | "h1" | "h2" | "h3" | "p" | "div"; boil?: boolean; className?: string; style?: CSSProperties; children: ReactNode;
}) {
  return <As className={`wig ${boil ? "boil" : ""} ${className}`} style={style}>{children}</As>;
}

/* ── paper ── */
type Cut = "torn" | "scissor" | "receipt" | "none";

function edge(cut: Cut, seed: number): string | undefined {
  if (cut === "none") return undefined;
  const r = rng(seed);
  const pts: string[] = [];
  const p = (x: number, y: number) => pts.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  if (cut === "scissor") {
    /* straight snips: each corner clipped off at a different angle, edges a hair off true */
    const c = () => 2 + r() * 7;
    const j = () => r() * 1.4;
    p(c(), j()); p(100 - c(), j());
    p(100 - j(), c()); p(100 - j(), 100 - c());
    p(100 - c(), 100 - j()); p(c(), 100 - j());
    p(j(), 100 - c()); p(j(), c());
    return `polygon(${pts.join(",")})`;
  }
  const rough = (n: number, depth: number) => Array.from({ length: n + 1 }, (_, i) => [i / n, r() * depth] as const);
  const torn = cut === "torn";
  rough(24, torn ? 1.6 : 0).forEach(([t, d]) => p(t * 100, d));               // top
  if (torn) rough(30, 1.8).forEach(([t, d]) => p(100 - d, t * 100));         // right
  else { p(100, 0); p(100, 100); }
  rough(24, cut === "receipt" ? 2.2 : 1.6).forEach(([t, d]) => p(100 - t * 100, 100 - d)); // bottom
  if (torn) rough(30, 1.8).forEach(([t, d]) => p(d, 100 - t * 100));        // left
  return `polygon(${pts.join(",")})`;
}

/* A piece of paper: white margin, a cut edge, a tilt, a shadow, maybe tape. */
export function Paper({ seed = 1, cut = "scissor", rot, tape = false, pad = 6, color = "#fff", className = "", inner = "", style, children }: {
  seed?: number; cut?: Cut; rot?: number; tape?: boolean; pad?: number; color?: string; className?: string; inner?: string; style?: CSSProperties; children: ReactNode;
}) {
  const angle = rot ?? tilt(seed);
  return (
    <span className={`paper block ${className}`} style={{ transform: `rotate(${angle}deg)`, ...style }}>
      <span className={`block ${inner}`} style={{ padding: pad, background: color, clipPath: edge(cut, seed) }}>{children}</span>
      {tape && <span aria-hidden className="tape" style={{ transform: `translateX(-50%) rotate(${-angle * 1.6 + (seed % 2 ? 4 : -4)}deg)` }} />}
    </span>
  );
}

/* ── scribbles ── three hand-drawn takes of every mark; they boil like the type */
type Mark = "ring" | "x" | "check" | "under" | "arrow" | "box";

function path(kind: Mark, r: () => number): string {
  const j = (n = 3) => (r() - 0.5) * n;
  switch (kind) {
    case "ring": {
      const turns = 1.15 + r() * 0.25, steps = 48, a0 = r() * Math.PI * 2;
      let d = "";
      for (let i = 0; i <= steps * turns; i++) {
        const a = a0 + (i / steps) * Math.PI * 2;
        const k = 1 + (i / (steps * turns)) * 0.08 + j(0.04);
        const x = 50 + Math.cos(a) * 46 * k, y = 50 + Math.sin(a) * 42 * k;
        d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      return d;
    }
    case "x": return `M${12 + j(6)} ${14 + j(6)} Q${50 + j(8)} ${46 + j(8)} ${88 + j(6)} ${86 + j(6)} M${86 + j(6)} ${12 + j(6)} Q${52 + j(8)} ${52 + j(8)} ${14 + j(6)} ${88 + j(6)}`;
    case "check": return `M${14 + j()} ${52 + j(6)} L${40 + j(4)} ${80 + j(4)} Q${60 + j(6)} ${40 + j(6)} ${90 + j(4)} ${12 + j(4)}`;
    case "under": return `M2 ${50 + j(10)} Q25 ${40 + j(14)} 50 ${52 + j(10)} T98 ${46 + j(10)}`;
    case "arrow": return `M8 ${60 + j(8)} Q45 ${20 + j(10)} 88 ${44 + j(6)} M${70 + j(4)} ${30 + j(4)} L88 ${44 + j(6)} L${72 + j(4)} ${60 + j(4)}`;
    case "box": return `M${8 + j()} ${10 + j()} L${92 + j()} ${8 + j()} L${90 + j()} ${92 + j()} L${10 + j()} ${90 + j()} Z`;
  }
}

export function Scribble({ kind, seed = 1, color = "#000", width = 3, draw = false, className = "" }: {
  kind: Mark; seed?: number; color?: string; width?: number; draw?: boolean; className?: string;
}) {
  const r = rng(seed * 31 + kind.length);
  const takes = [path(kind, r), path(kind, r), path(kind, r)];
  return (
    <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className={`scribble pointer-events-none ${className}`}>
      {takes.map((d, i) => (
        <path key={i} d={d} pathLength={1} className={`take t${i} ${draw ? "draw" : ""}`} fill="none" stroke={color}
          strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}

/* green callback pill with a black outline, tilted */
export function Pill({ children, className = "", rot = -3, tone = "green" }: { children: ReactNode; className?: string; rot?: number; tone?: "green" | "yellow" | "white" | "black" }) {
  const bg = { green: "bg-callback text-black", yellow: "bg-hl text-black", white: "bg-white text-black", black: "bg-black text-white" }[tone];
  return <span className={`wig inline-block rounded-full border-2 border-black px-3 py-0.5 leading-[1.2] ${bg} ${className}`} style={{ transform: `rotate(${rot}deg)` }}>{children}</span>;
}

/* the big action: black ink on a tilted slab, hand-lettered */
export function Slab({ children, onClick, disabled, tone = "black", className = "", rot = -1.5, label, size = "h-14 px-6 text-[26px]" }: {
  children: ReactNode; onClick?: () => void; disabled?: boolean; tone?: "black" | "yellow" | "white" | "green"; className?: string; rot?: number; label?: string;
  /* height, padding and type size in one place, so a caller's size never fights a default */
  size?: string;
}) {
  const bg = { black: "bg-black text-white", yellow: "bg-hl text-black", white: "bg-white text-black", green: "bg-callback text-black" }[tone];
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={label}
      className={`slab wig border-2 border-black leading-none whitespace-nowrap ${bg} ${size} ${className}`}
      style={{ ["--r" as string]: `${rot}deg` }}>
      {children}
    </button>
  );
}
