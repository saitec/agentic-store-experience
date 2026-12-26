/* Where they are, decided for them: the phone's position once it is shared,
   else its clock. Never a question, never a form. */
import { useCallback, useEffect, useState } from "react";
import { timeZone, type Place } from "./model";
import { fromPosition, fromZone } from "./places.js";
import { day } from "./store";

export function usePlace(ready: boolean) {
  const [place, setPlace] = useState<Place>(() => fromZone(timeZone()) as Place);
  const ask = useCallback(() => {
    navigator.geolocation?.getCurrentPosition(
      (p) => setPlace(fromPosition(p.coords.latitude, p.coords.longitude, timeZone()) as Place),
      () => { /* the clock's answer stands */ },
      { maximumAge: 3_600_000, timeout: 8000 },
    );
  }, []);
  useEffect(() => {
    if (!ready) return;
    /* only when it is shared already: a permission box is never the first thing they see */
    navigator.permissions?.query({ name: "geolocation" }).then((s) => { if (s.state === "granted") ask(); }).catch(() => { /* old browser */ });
  }, [ready, ask]);
  useEffect(() => {
    const was = day.get().context;
    if (ready && (was?.city !== place.city || was?.how !== place.how)) day.set({ context: { ...place, at: Date.now() } });
  }, [ready, place]);
  return { place, ask };
}
