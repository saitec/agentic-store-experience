/* The parts every screen uses: a headline that fills its width, a button, a photo, the hen.
   The look itself is in saitec.css. */
import { useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { faceOf } from "@/model";
import hen from "./hen.webp";

/** A Wiggle line that fills the width it is given, as ShopOS measures its headlines.
    Its width in ems is measured once the font is in; CSS then sizes it: min(width / em, cap). */
export function Fit({ children, cap }: { children: string; cap?: string }) {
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
    <span ref={out} className={`fit${em ? "" : " fit--wait"}`} style={style}>
      <span ref={inn} className="fit__in">{children}</span>
    </span>
  );
}

type BtnProps = { label: string; pale?: boolean; className?: string; disabled?: boolean; onClick?: (ev: MouseEvent<HTMLButtonElement>) => void };
/** The main action is dark, the second one pale. */
export function Btn({ label, pale, className, ...rest }: BtnProps) {
  return <button type="button" className={["btn", pale && "pale", className].filter(Boolean).join(" ")} {...rest}>{label}</button>;
}

/* Where to crop a photo shown with object-fit: cover. Start from the centred crop and move
   it only as far as it takes to bring Sai's face inside a safe band of the frame (14% to 60%
   down, 30% to 70% across): his head is never cut, and as much of the outfit as fits stays. */
export function aim([fx, fy]: [number, number], frame: { w: number; h: number }, photo: { w: number; h: number }) {
  const s = Math.max(frame.w / photo.w, frame.h / photo.h);
  const at = (face: number, size: number, box: number, lo: number, hi: number) => {
    if (size - box < 1) return 50;
    const point = (face / 100) * size, now = (point - (size - box) / 2) / box;
    const want = Math.min(hi, Math.max(lo, now));
    return Math.min(100, Math.max(0, ((point - want * box) / (size - box)) * 100));
  };
  return `${at(fx, photo.w * s, frame.w, .3, .7).toFixed(1)}% ${at(fy, photo.h * s, frame.h, .14, .6).toFixed(1)}%`;
}

/** A picture that tries each source in turn, cropped towards Sai's face; with none left it is a plain colour. */
export function Pic({ srcs, alt, lazy }: { srcs: string[]; alt: string; lazy?: boolean }) {
  const list = srcs.filter(Boolean);
  const [n, setN] = useState(0);
  const ref = useRef<HTMLImageElement>(null);
  const src = list[n];
  const face = src ? faceOf(src) : undefined;
  const fx = face?.[0], fy = face?.[1];
  useLayoutEffect(() => {
    const img = ref.current;
    if (!img || fx === undefined || fy === undefined) return;
    const go = () => {
      if (img.clientWidth && img.naturalWidth)
        img.style.objectPosition = aim([fx, fy], { w: img.clientWidth, h: img.clientHeight }, { w: img.naturalWidth, h: img.naturalHeight });
    };
    go();
    img.addEventListener("load", go);
    const watch = new ResizeObserver(go);
    watch.observe(img);
    return () => { watch.disconnect(); img.removeEventListener("load", go); };
  }, [src, fx, fy]);
  if (!src) return <span className="pic pic--none" role={alt ? "img" : undefined} aria-label={alt || undefined} />;
  return <img ref={ref} className="pic" src={src} alt={alt} draggable={false} loading={lazy ? "lazy" : undefined} decoding="async" onError={() => setN(n + 1)} />;
}

/** Muse, as the ShopOS cast has it: a hen in a shopping trolley, cut from paper. */
export const Hen = ({ className }: { className?: string }) => (
  <img className={`hen${className ? ` ${className}` : ""}`} src={hen} alt="" draggable={false} width={492} height={560} />
);
