# Saitec: read this first

Saitec is one person's store. Muse, the agent, does the shopping. Sai watches, picks a box and says yes.

**The intent.** Every morning Sai opens one link and sees a ten-second film of themselves with its own music, then three boxes. Each box is a full outfit with a theme and an honest reason. One tap opens it, one tap buys it. Sai never searches, filters, types a size or fills in a form twice.

![The journey](docs/journey/map.webp)

## Who are you?

| You are | Read | Then |
|---|---|---|
| **Muse, on the morning run** | `MUSE.md`, `SKILL.md` | `node muse.mjs` and do the one thing it says, until it says the day is done |
| **Muse, and Sai just wrote or sent a voice note** | `skills/onboard/SKILL.md` | `node muse.mjs onboard "..."` or `node muse.mjs ask "..."` |
| **Muse, and Sai said yes to a box** | `skills/checkout/SKILL.md` | `node muse.mjs order` |
| **A coding agent changing the store** | "The engine" below | `cd web && npm ci && npm run dev` |

## Where things are

```
muse.mjs            Muse's one tool. Every step of the day is a command
MUSE.md             the daily run: commands, data shapes, hard rules
SKILL.md            who Sai is: taste, sizes, rules, a dated log
skills/onboard      a voice note in, a finished profile out. Asked once, ever
skills/pack-boxes   how to choose three boxes worth opening
skills/render-prompts   photos and film with Muse Image 2 and Muse Video 2
skills/checkout     from "Yes, buy it" to bought, or stopped

data/edition.js     today: three boxes and a film. Muse writes it through muse.mjs
data/library.js     what Sai owns, wants and looks good in
images/today/       today's photos and film
prompts/log/        every prompt that was rendered, by day

web/src/            the store (React, Astryx, Tonette). Built into app.js and app.css
web/src/themes.js   every theme, mood, like, dislike and size. One table for the page and for Muse
web/src/hear.js     turns spoken words into a profile. Same function in the store and in muse.mjs
tools/              the checks. space-shell/ and scripts/ put the store in Muse's space
```

## The engine

- One screen is one file in `web/src/screens/`, in the order of the journey: Meet, Film, Boxes, Opening, Box, Yes, Done, You. `App.tsx` lists them.
- Parts come from Meta's [Astryx](https://astryx.atmeta.com/). The Muse look is `web/src/theme/` and `store.css`: Muse blue `#0064E0`, three flat tints, Figtree, one big thing per screen.
- Sound is [Tonette](https://www.npmjs.com/package/tonette). One action, one sound. Nothing plays on load, scroll or hover.
- Jolly, Muse's mascot, has one pose per moment in `web/src/parts/Jolly.tsx`.
- After any change: `cd web && npm run typecheck && npm run build`, then `node --test tools/*.test.mjs`, `node muse.mjs check` and `node tools/readable.mjs`. Commit `app.js`, `app.css` and the stamp with the source.

This repository is public. What Sai says, likes, buys and where they are stays in `.muse/`, which git ignores.
