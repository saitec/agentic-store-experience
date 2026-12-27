# A store that Muse runs: read this first

One person's store. Muse, the agent, does the shopping. The person watches, picks a box and says yes.

**Did someone ask you to build them a store from this repository? Read [`SETUP.md`](SETUP.md) and follow it from the top.** The boxes, photos and film in this copy belong to Sai, who made it. They are an example, and setup clears them.

**The intent.** Every morning the person opens one link and sees a ten-second film of themselves with its own music, then three boxes. Each box is a full outfit with a theme and an honest reason. One tap opens it, one tap buys it. They never search, filter, type a size or fill in a form twice.

![The journey](docs/journey/map.webp)

## Who are you?

| You are | Read | Then |
|---|---|---|
| **Muse, asked to build someone a store** | `SETUP.md` | `node muse.mjs new` |
| **Muse, on the morning run** | `MUSE.md`, `SKILL.md` | `node muse.mjs` and do the one thing it says, until it says the day is done |
| **Muse, and they just wrote or sent a voice note** | `skills/onboard/SKILL.md` | `node muse.mjs onboard "..."` or `node muse.mjs ask "..."` |
| **Muse, and they said yes to a box** | `skills/checkout/SKILL.md` | `node muse.mjs order` |
| **A coding agent changing the store** | "The engine" below | `cd web && npm ci && npm run dev` |

## Where things are

```
SETUP.md            a new store for a new person, from clone to live
muse.mjs            Muse's one tool. Every step of the day is a command
MUSE.md             the daily run: commands, data shapes, hard rules
SKILL.md            who the person is: taste, sizes, rules, a dated log
skills/onboard      a voice note in, a finished profile out. Asked once, ever
skills/pack-boxes   how to choose three boxes worth opening
skills/render-prompts   photos and film with Muse Image 2 and Muse Video 2
skills/checkout     from "Yes, buy it" to bought, or stopped

data/edition.js     today: three boxes and a film. Muse writes it through muse.mjs
data/library.js     the store's name, and what they own, want and look good in
images/today/       today's photos and film
prompts/log/        every prompt that was rendered, by day

web/src/            the store (React, Astryx, Tonette). Built into app.js and app.css
web/src/themes.js   every theme, mood, like, dislike and size. One table for the page and for Muse
web/src/hear.js     turns spoken words into a profile. Same function in the store and in muse.mjs
tools/owner.mjs     whose store a copy is. No owner, no shopping
tools/              the checks. space-shell/ and scripts/ put the store in Muse's space
```

## The engine

- One screen is one file in `web/src/screens/`, in the order of the journey: Meet, Film, Boxes, Opening, Box, Yes, Done, You. `App.tsx` lists them.
- Parts come from Meta's [Astryx](https://astryx.atmeta.com/). The Muse look is `web/src/theme/` and `store.css`: Muse blue `#0064E0`, three flat tints, Figtree, one big thing per screen.
- Sound is [Tonette](https://www.npmjs.com/package/tonette). One action, one sound. Nothing plays on load, scroll or hover.
- Jolly, Muse's mascot, has one pose per moment in `web/src/parts/Jolly.tsx`.
- After any change: `cd web && npm run typecheck && npm run build`, then `node --test tools/*.test.mjs`, `node muse.mjs check` and `node tools/readable.mjs`. Commit `app.js`, `app.css` and the stamp with the source.

What a person says, likes, buys and looks like stays in `.muse/`, which git ignores.
