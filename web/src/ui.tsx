/* The parts every screen uses, in the ShopOS design system (2027 Paper): a headline that fills
   its width, a paper button, a printed photo, the hen. The look itself is in saitec.css. */
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import hen from "./img/hen.webp";

/** A Wiggle line that fills the width it is given, as ShopOS measures its headlines.
    Its width in ems is measured once the font is in; CSS then sizes it: min(width / em, cap).
    strip puts the line on a torn paper strip, the one way a line gets stressed. */
export function Fit({ children, strip, boil, cap }: { children: string; strip?: boolean; boil?: boolean; cap?: string }) {
  const out = useRef<HTMLSpanElement>(null);
  const inn = useRef<HTMLSpanElement>(null);
  const [em, setEm] = useState(0);
  useLayoutEffect(() => {
    let live = true;
    const measure = () => {
      const o = out.current, i = inn.current;
      if (!live || !o || !i) return;
      o.style.fontSize = "100px";
      const w = i.getBoundingClientRect().width / 100;
      o.style.fontSize = "";
      if (w > 0) setEm(w);
    };
    measure();
    document.fonts?.ready.then(measure, () => {});
    return () => { live = false; };
  }, [children]);
  const style = { "--em": em ? em.toFixed(3) : "6", ...(cap ? { "--cap": cap } : {}) } as CSSProperties;
  return (
    <span ref={out} className={`fit${boil ? " boil" : ""}${em ? "" : " fit--wait"}`} style={style}>
      <span ref={inn} className={strip ? "fit__in strip" : "fit__in"}>{children}</span>
    </span>
  );
}

type BtnProps = { label: string; pale?: boolean; small?: boolean; className?: string; disabled?: boolean; onClick?: (ev: MouseEvent<HTMLButtonElement>) => void };
/** A button is a black paper slip with cream words; the second one is a pale slip. */
export function Btn({ label, pale, small, className, ...rest }: BtnProps) {
  return <button type="button" className={["btn", pale && "pale", small && "small", className].filter(Boolean).join(" ")} {...rest}>{label}</button>;
}

/** A picture that tries each source in turn; with none left it is a plain coloured paper. */
export function Pic({ srcs, alt }: { srcs: string[]; alt: string }) {
  const list = srcs.filter(Boolean);
  const [n, setN] = useState(0);
  if (n >= list.length) return <span className="pic pic--none" role={alt ? "img" : undefined} aria-label={alt || undefined} />;
  return <img className="pic" src={list[n]} alt={alt} draggable={false} onError={() => setN(n + 1)} />;
}

/** A photo printed on white paper: a thin border, turned a little, a small shadow. */
export function Print({ src, alt, tilt = 0, className, children }: { src?: string; alt: string; tilt?: number; className?: string; children?: ReactNode }) {
  return (
    <span className={`print${className ? ` ${className}` : ""}`} style={{ rotate: `${tilt}deg` }}>
      <Pic srcs={src ? [src] : []} alt={alt} />
      {children}
    </span>
  );
}

/** Muse, as the ShopOS cast has it: a hen in a shopping trolley, cut from paper. */
export const Hen = ({ className }: { className?: string }) => (
  <img className={`hen${className ? ` ${className}` : ""}`} src={hen} alt="" draggable={false} width={492} height={560} />
);
