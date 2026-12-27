/* Everything Muse knows about them, and the way to change it. */
import { Button } from "@astryxdesign/core/Button";
import { SoundSettings } from "tonette";
import type { Place } from "../model";
import type { Go } from "../App";
import { profile, type Who } from "../store";
import { DISLIKES, LIKES, WHO } from "../themes.js";
import { Jolly } from "../parts/Jolly";
import { Bar } from "../parts/Bar";
import { Chips, OneOf } from "../parts/Chips";
import { Replay } from "../parts/icons";
import { chipsFor, Sizes } from "../parts/Sizes";

export function You({ name, place, film, go }: { name: string; place: Place; film: boolean; go: Go }) {
  const me = profile.use();
  const labels = Object.values(WHO);
  return (
    <main className="you">
      <Bar back={() => go("boxes")} />
      <div className="yes__top"><div><h1 className="h0">{name || "You"}</h1><p className="lead">I use this every time. Change anything.</p></div><Jolly pose="you" /></div>
      <section><h2 className="h2">You wear</h2><OneOf label="You wear" options={labels} value={me.who ? WHO[me.who] : ""} onChange={(v) => profile.set({ who: (Object.keys(WHO) as Who[])[labels.indexOf(v)] })} /></section>
      <section><h2 className="h2">You like</h2><Chips label="Likes" on="like" options={chipsFor(LIKES, me.who)} value={me.likes} onChange={(likes) => profile.set({ likes, dislikes: me.dislikes.filter((x) => !likes.includes(x)) })} /></section>
      <section><h2 className="h2">Never send</h2><Chips label="Never send" on="drop" options={chipsFor(DISLIKES, me.who)} value={me.dislikes} onChange={(dislikes) => profile.set({ dislikes, likes: me.likes.filter((x) => !dislikes.includes(x)) })} /></section>
      <section><h2 className="h2">Your sizes</h2><Sizes value={me.sizes} onChange={(sizes) => profile.set({ sizes })} /></section>
      <section><h2 className="h2">Where you are</h2><p className="lead">{place.city}, from your phone's {place.how === "gps" ? "location" : "clock"}.</p></section>
      <section><h2 className="h2">Sounds</h2><SoundSettings className="you__sound" /></section>
      {film && <Button label="Watch today's film again" size="lg" variant="secondary" width="100%" icon={<Replay />} onClick={() => go("film")} />}
    </main>
  );
}
