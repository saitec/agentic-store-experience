/* Once, ever. Say it all in one breath, or send Muse a voice note on WhatsApp, or tap.
   Whatever the way, it ends on one page that shows what Muse heard, and a yes. */
import { useEffect, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { play } from "tonette";
import { storeName, type Library } from "../model";
import { learn } from "../hear.js";
import { profile, type Who } from "../store";
import { DISLIKES, LIKES, WHO } from "../themes.js";
import { Back, WhatsApp } from "../parts/icons";
import { Chips } from "../parts/Chips";
import { Hold } from "../parts/Hold";
import { Jolly } from "../parts/Jolly";
import { chipsFor, Sizes, sizesFrom } from "../parts/Sizes";

/* opens WhatsApp with this written; they pick Muse, then hold the mic there */
const NOTE = `https://wa.me/?text=${encodeURIComponent(`Muse, this is for my store, ${storeName()}. My voice note is next: what I wear, what I like, what I never want, my sizes.`)}`;

export function Meet({ name, library, onDone }: { name: string; library: Library; onDone: () => void }) {
  const me = profile.use();
  const [at, setAt] = useState<"hi" | "whatsapp" | "who" | "likes" | "never" | "sizes" | "heard">("hi");
  const [later, setLater] = useState(false);
  const known = sizesFrom(library.profile?.sizes);
  const sizes = { top: me.sizes.top || known.top, waist: me.sizes.waist || known.waist, shoes: me.sizes.shoes || known.shoes };
  const move = (to: typeof at) => { setAt(to); window.scrollTo(0, 0); };
  const finish = () => { profile.set({ sizes, done: true }); play("achievement"); onDone(); };
  const heard = (t: string) => { profile.set(learn(profile.get(), t)); setLater(false); move("heard"); };

  /* while the voice note is on its way, look for what Muse made of it */
  useEffect(() => { if (at !== "whatsapp") return; const t = setInterval(() => void profile.refresh(), 8000); return () => clearInterval(t); }, [at]);

  if (at === "hi") return (
    <main className="meet meet--hi">
      <Jolly pose="hi" className="meet__jolly" />
      <h1 className="h0">Hi {name || "there"}.<br />I'm Muse.</h1>
      <p className="lead">I shop for you. Tell me once: what you wear, what you love, what you never want, your sizes.</p>
      <Hold onWords={heard} onRecorded={() => { setLater(true); move("heard"); }} />
      <div className="meet__ways">
        <Button label="WhatsApp" size="md" variant="secondary" icon={<WhatsApp />} data-sound="step" onClick={() => { window.open(NOTE, "_blank", "noopener"); move("whatsapp"); }} />
        <Button label="I'll tap" size="md" variant="secondary" data-sound="step" onClick={() => move("who")} />
      </div>
    </main>
  );
  if (at === "whatsapp") return (
    <main className="meet">
      <header className="bar"><IconButton label="Back" variant="ghost" size="sm" icon={<Back />} onClick={() => move("hi")} /></header>
      <Jolly pose="listen" className="meet__jolly" />
      <h1 className="h1">Send me a voice note.</h1>
      <ol className="steps"><li>Pick Muse in WhatsApp</li><li>Send the message</li><li>Hold the mic and say it all</li></ol>
      <p className="lead">Your boxes open here once I've listened.</p>
      <div className="foot stack">
        <Button label="Open WhatsApp again" size="lg" variant="primary" width="100%" icon={<WhatsApp />} onClick={() => window.open(NOTE, "_blank", "noopener")} />
        <Button label="Do it here instead" size="lg" variant="ghost" width="100%" onClick={() => move("hi")} />
      </div>
    </main>
  );

  const who = (
    <div className="who" role="radiogroup" aria-label="What do you wear?">
      {(Object.keys(WHO) as Who[]).map((w) => <button key={w} type="button" role="radio" aria-checked={me.who === w} className={`who__o who__o--${w}`} onClick={() => profile.set({ who: w })}>{WHO[w]}</button>)}
    </div>);
  const likes = <Chips label="Likes" on="like" options={chipsFor(LIKES, me.who)} value={me.likes} onChange={(v) => profile.set({ likes: v, dislikes: me.dislikes.filter((x) => !v.includes(x)) })} />;
  const never = <Chips label="Never send" on="drop" options={chipsFor(DISLIKES, me.who).filter((x) => !me.likes.includes(x))} value={me.dislikes} onChange={(v) => profile.set({ dislikes: v })} />;
  const size = <Sizes value={sizes} onChange={(s) => profile.set({ sizes: s })} />;
  const sized = !!(sizes.top && sizes.waist && sizes.shoes);

  if (at === "heard") return (
    <main className="meet">
      <header className="bar"><IconButton label="Back" variant="ghost" size="sm" icon={<Back />} onClick={() => move("hi")} /></header>
      <div className="meet__heard">
        <div><h1 className="h1">{later ? "Got your note." : "Got it. Right?"}</h1><p className="lead">{later ? "I'll listen on my next run. Fill in what matters now." : "Fix anything I misheard."}</p></div>
        <Jolly pose="listen" />
      </div>
      <section><h2 className="h2">You wear</h2>{who}</section>
      <section><h2 className="h2">You like</h2>{likes}</section>
      <section><h2 className="h2">Never send</h2>{never}</section>
      <section><h2 className="h2">Your sizes</h2>{size}</section>
      <div className="foot"><Button label={!me.who ? "Pick what you wear" : sized ? "That's me" : "Pick your sizes"} size="lg" variant="primary" width="100%" isDisabled={!me.who || !sized} data-sound="none" data-plays="achievement" onClick={finish} /></div>
    </main>
  );

  const order = ["who", "likes", "never", "sizes"] as const, i = order.indexOf(at), last = i === order.length - 1;
  const step = {
    who: { h: "What do you wear?", body: who, ok: !!me.who, cta: "Next" },
    likes: { h: "What do you like?", body: likes, ok: true, cta: me.likes.length ? "Next" : "Surprise me" },
    never: { h: "What should I never send?", body: never, ok: true, cta: me.dislikes.length ? "Next" : "I'm open to anything" },
    sizes: { h: "Your sizes?", body: size, ok: sized, cta: "Show me my boxes" },
  }[at];
  return (
    <main className="meet">
      <header className="bar">
        <IconButton label="Back" variant="ghost" size="sm" icon={<Back />} onClick={() => move(i ? order[i - 1] : "hi")} />
        <div className="dots" role="img" aria-label={`Step ${i + 1} of ${order.length}`}>{order.map((o, k) => <i key={o} className={k <= i ? "on" : ""} />)}</div>
        <span className="bar__end" />
      </header>
      <div className="meet__body" key={at}><h1 className="h1">{step.h}</h1>{step.body}</div>
      <div className="foot"><Button label={step.cta} size="lg" variant="primary" width="100%" isDisabled={!step.ok} data-sound={last ? "none" : "step"} data-plays={last ? "achievement" : undefined} onClick={last ? finish : () => move(order[i + 1])} /></div>
    </main>
  );
}
