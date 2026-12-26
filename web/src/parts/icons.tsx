/* One small set, one stroke. */
import type { ReactNode } from "react";
const I = ({ children, size = 24 }: { children: ReactNode; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
export const Back = () => <I><path d="M15 5l-7 7 7 7" /></I>;
export const Talk = () => <I><path d="M12 20c5 0 9-3.4 9-8s-4-8-9-8-9 3.4-9 8c0 1.9.7 3.6 1.9 5L4 20.5l4-1.3c1.2.5 2.6.8 4 .8z" /></I>;
export const Person = () => <I><circle cx="12" cy="8" r="4" /><path d="M4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5" /></I>;
export const SoundOn = () => <I><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4.2 4.2 0 010 6M18.2 6.5a8 8 0 010 11" /></I>;
export const SoundOff = () => <I><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM16 9.8l4.4 4.4M20.4 9.8L16 14.2" /></I>;
export const Replay = () => <I><path d="M4.5 12a7.5 7.5 0 102.3-5.4M4.5 4v4h4" /></I>;
export const Check = () => <I size={20}><path d="M5 12.5l4.5 4.5L19 7.5" /></I>;
export const Mic = () => <I><rect x="9" y="3.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v2.5" /></I>;
export const Out = () => <I size={18}><path d="M8 16L16.5 7.5M9 7.5h7.5V15" /></I>;
export const WhatsApp = () => <I><path d="M7.9 19.4L3.5 20.5l1.1-4.3a8.5 8.5 0 1 1 3.3 3.2z" /><path d="M9 8.5c-.6 2.8 3 6.8 6.2 6.5l.8-1.7-2-1.1-.9.9c-1-.4-1.9-1.3-2.3-2.3l.9-.9-1-2z" /></I>;
const REASON: Record<string, ReactNode> = {
  price: <path d="M12.5 3.5H20v7.5l-9 9-7.5-7.5 9-9zM16 8h.01" />,
  place: <path d="M12 21s7-6 7-11.5a7 7 0 10-14 0C5 15 12 21 12 21zM12 11.8a2.3 2.3 0 100-4.6 2.3 2.3 0 000 4.6z" />,
  mood: <path d="M12 21a9 9 0 100-18 9 9 0 000 18zM8.5 14c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2M9 9.5h.01M15 9.5h.01" />,
  memory: <path d="M6 4h12v17l-6-4-6 4V4z" />,
  weather: <path d="M12 16a4 4 0 100-8 4 4 0 000 8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" />,
  you: <path d="M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20c1-3.6 4-5.5 7.5-5.5s6.5 1.9 7.5 5.5" />,
};
export const Why = ({ from }: { from: string }) => <I size={22}>{REASON[from] ?? REASON.you}</I>;
