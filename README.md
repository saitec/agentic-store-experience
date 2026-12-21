# Agentic store experience (Saitec)

An agent assembles a personal store every day: three drops, every piece shown on the person, a reason to buy behind each one. **Muse: read `MUSE.md` first.**

Sai's daily store. Open `index.html` through any static server (`python3 -m http.server`), or publish the folder as an artifact. The engine is prebuilt; Muse never builds.

## The flow

![Saitec state machine](docs/diagrams/state-machine.svg)

Muse's daily run: ![Muse's day](docs/diagrams/muse-day.svg)

No setup. Every open plays the opening: boiling "Morning, Sai.", "Muse went shopping.", "Here's how today looks.", then the day's video full screen, then the three looks (nothing is asked: every open, the city comes from the device clock's timezone (no location prompt, no picker; an unknown zone keeps the last city), sizes from the library) → full-bleed story (the day's video first) → look page (tap a piece to cross it out) → a receipt with one "Yes, buy it", then Muse runs the checkout. Side states: an Away note on Today (your city is not where the looks were shopped: Muse is told to shop your city tomorrow, no button) and Cooking (no edition). Hash routes `#today #story/<n> #look/<n> #checkout/<n>`, `#setup` and `#elsewhere` still open Today. Browser back works everywhere. Zine look (engine v6): hand-lettered Wiggle Wiggle type that boils, paper cutouts, highlighter. Notes: `docs/design-review.md`.

## What changes when

| File | Who edits | When |
|---|---|---|
| `data/edition.js` | Muse | Every day. The whole edition. |
| `data/library.js` | Muse | Append pins, update scenes, wardrobe and gaps. Never wipe. |
| `images/`, `images/products/`, `images/pins/` | Muse | Every day, same file names: `look-N-*.webp`, `today.mp4`, `products/<slot>-<n>.webp`. All local. |
| `web/` | Sai (Claude Code) | Engine source. `cd web && npm install && npm run build` writes `app.js` + `app.css`. Only for redesigns. |
| `index.html`, `app.css`, `app.js` | Nobody by hand | The built engine, committed so Muse and the artifact need no build. |
| `web/build-stamp.json` | The build | Written by `npm run build`. `check.mjs` uses it to catch a hand-edited or stale engine. |
| `tools/new-day.mjs`, `tools/check.mjs` | Sai | Muse runs them: one starts the day's file, one checks it. |
| `tools/renders.mjs` | Sai | The render method in code: fixed lines, templates, the prompt-log check. Muse runs it to see what is left to fill. `--skill` rewrites the templates in `skills/render-prompts/SKILL.md`. |
| `SKILL.md` | Muse | Whenever Sai states a preference. Dated log entry. |

## Daily run

1. Read `SKILL.md`. Read `feedback/<date>` and run any approved checkout first (`MUSE.md`, Step 3).
2. `node tools/new-day.mjs AE` (or `IN`) writes today's `data/edition.js` with `TODO`s and fixed file names.
3. Research the three drops. Save product photos to `images/products/`.
4. Render 1 video (`images/today.mp4`) and 3 to 10 photos of Sai (`images/look-N-*.webp`), all 9:16. Every prompt starts from its template in `prompts/log/<date>.md` (written by `new-day.mjs`, method in `skills/render-prompts/SKILL.md`). Spec: `MUSE.md`, "Media for the day".
5. Save five new Pinterest pins, re-score the board.
6. `node tools/check.mjs` must print `OK`. Each problem comes with a `FIX:` line.
7. Publish the folder to the same artifact. One short chat note.

## EDITION shape

`node tools/new-day.mjs` writes this shape for you. Prices are plain numbers.

```js
window.EDITION = {
  date, market, currency, handle, note, portrait,
  calibration: { prompt, low, high },
  outfits: [{
    slot,            // "discounts" | "drops" | "gaps"  ("personal" still renders)
    name, tagline, total,
    editorial,       // required: images/look-N-editorial.webp, 1080 x 1920
    studio, realLife,// optional, same spec
    video,           // one look a day: "images/today.mp4". Plays on its card and first in its story
    scenes,          // optional { editorial, studio, realLife }: "Place, light"
    shots,           // optional, replaces the three above: [{ src, kind, scene, video }]
    why,             // optional, one line
    compare,         // optional [{ name, score, note }], best first: fills "How it ranks"
    items: [{ brand, name, price, was, size, img, url,
              onYou,   // render of Sai wearing this piece; falls back to a crop of the look
              isNew, cat, colour, why,
              reasons: ["🧵 240 gsm cotton, holds its shape"] }]   // all optional; reasons fill the "why buy" fold
  }],
  news:  [{ title, source, date, tag, url }],   // optional
  store: [{ ...item, slot }]                    // optional extra pieces (not shown in v4)
}
```

Engine v6 does not show `compare`, `news`, `store` or `calibration`. They are harmless to keep.

## Rules the check enforces

- Three outfits, each total equals the sum of its items. Prices are numbers.
- 3 to 10 photos of Sai, at least one per look, portrait, at least 720 px wide, under 2 MB. One video at most, portrait mp4 or webm, under 15 MB.
- Every path exists, uses only letters, digits, `- _ . /`, and is local. Every link is https.
- From 2026-12-20: `prompts/log/<date>.md` has a section for every photo of Sai and the video, with no `[slot]` left, every fixed line of the method, no banned word, a `Took` line, and for the video three timed beats and no dialogue. `node tools/renders.mjs` shows the same verdict per file.
- No `TODO` left, no other city's currency in the copy.
- The engine matches its build stamp (`web/build-stamp.json`): nobody edited `app.js` by hand, and `web/src` was rebuilt after a change.
- No gradients in the code.

## What the app saves

One document per edition date, on the device and in the artifact database at `feedback/<date>`: `context` (city, market, timezone, local time, sizes), `skipped` (pieces switched off), `order` (the approved checkout) and `reshop` (a market to shop next). Muse writes `order.steps` back and the checkout card follows it live. Full field list: `MUSE.md`, Step 3.
