/* The journey, in order. One screen at a time, one big thing to do on each.
     meet     first visit only: who, likes, dislikes, sizes
     film     today's film of you, with its own music
     boxes    three boxes, sorted by how the day feels
     box      one box, opened: the photo, the reasons, the pieces
     yes      the receipt, and the only button that spends money
     done     Muse is on it: sent, checking, bought
     you      change any answer, sounds, the film again */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { Sounds } from "tonette";
import { museTheme } from "./theme/muse.js";
import { inMySizes, type Box as TBox, type Edition, type Library } from "./model";
import { usePlace } from "./place";
import { day, openStore, profile } from "./store";
import { Meet } from "./screens/Meet";
import { FilmScreen } from "./screens/Film";
import { Boxes } from "./screens/Boxes";
import { Opening } from "./screens/Opening";
import { BoxScreen } from "./screens/Box";
import { Yes } from "./screens/Yes";
import { Done } from "./screens/Done";
import { You } from "./screens/You";
import { Empty } from "./screens/Empty";
import { Jolly } from "./parts/Jolly";
import { Tell } from "./parts/Tell";

export type Screen = "meet" | "film" | "boxes" | "box" | "yes" | "done" | "you";
export type Go = (to: Screen, box?: TBox) => void;

export function App({ edition, library }: { edition: Edition | null; library: Library }) {
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>("film");
  const [boxId, setBoxId] = useState("");
  const [opening, setOpening] = useState<TBox | null>(null);
  const [telling, setTelling] = useState(false);
  const d = day.use(), me = profile.use();
  const { place, ask } = usePlace(ready);

  const show = useCallback((to: Screen, box: string) => { setScreen(to); setBoxId(box); window.scrollTo(0, 0); }, []);

  useEffect(() => {
    void openStore(edition?.date ?? "").then(() => {
      const now = day.get();
      const first: Screen = !profile.get().done ? "meet" : now.order?.status === "sent" ? "done" : edition?.film && !now.opened.length ? "film" : "boxes";
      setScreen(first); setReady(true);
      try { history.replaceState({ saitec: first, box: "" }, ""); } catch { /* sandboxed host */ }
    });
    const back = (e: PopStateEvent) => { const s = e.state as { saitec?: Screen; box?: string } | null; if (s?.saitec) { setOpening(null); show(s.saitec, s.box ?? ""); } };
    addEventListener("popstate", back);
    return () => removeEventListener("popstate", back);
  }, [edition, show]);

  const go = useCallback<Go>((to, box) => {
    const id = box?.id ?? boxId;
    show(to, id);
    try { history.pushState({ saitec: to, box: id }, ""); } catch { /* sandboxed host */ }
  }, [boxId, show]);

  /* the first time a box is opened it opens like a box; after that it is just there */
  const open = useCallback((b: TBox) => {
    if (day.get().opened.includes(b.id)) return go("box", b);
    day.set({ opened: [...day.get().opened, b.id] });
    setOpening(b);
  }, [go]);

  /* the answers can also arrive from WhatsApp while the page is open */
  useEffect(() => { if (ready && me.done && screen === "meet") show(edition?.film ? "film" : "boxes", ""); }, [ready, me.done, screen, edition, show]);

  /* boxes packed for a man never reach someone who said women's, and the other way round */
  const fits = !edition || !me.who || me.who === "both" || !["man", "woman"].includes(edition.who) || edition.who === me.who;
  const box = useMemo(() => { const b = edition?.boxes.find((x) => x.id === boxId) ?? edition?.boxes[0]; return b && inMySizes(b, me.sizes); }, [edition, boxId, me.sizes]);
  const name = library.profile?.name ?? "";
  const tell = () => setTelling(true);

  let view = null;
  if (!ready) view = <main className="sa-wait" aria-busy="true"><Jolly pose="carry" /></main>;
  else if (!me.done) view = <Meet name={name} library={library} onDone={ask} />;
  else if (screen === "you") view = <You name={name} place={place} film={!!edition?.film} go={go} />;
  else if (screen === "done" && d.order && edition) view = <Done order={d.order} muse={d.muse} edition={edition} go={go} tell={tell} />;
  else if (!edition || !box || !fits) view = <Empty first={!fits} go={go} tell={tell} />;
  else if (screen === "film" && edition.film) view = <FilmScreen film={edition.film} name={name} count={edition.boxes.length} go={go} />;
  else if (screen === "box") view = <BoxScreen box={box} currency={edition.currency} order={d.order} go={go} tell={tell} />;
  else if (screen === "yes") view = <Yes box={box} edition={edition} place={place} go={go} />;
  else view = <Boxes edition={edition} name={name} place={place} open={open} go={go} tell={tell} />;

  return (
    <Theme theme={museTheme} mode="light">
      <div className="sa">
        <div className="sa-screen" key={`${screen}-${boxId}`}>{view}</div>
        {opening && <Opening box={opening} onDone={() => { const b = opening; setOpening(null); go("box", b); }} />}
        <Tell isOpen={telling} onClose={() => setTelling(false)} screen={screen} city={place.city} />
      </div>
      <Sounds />
    </Theme>
  );
}
