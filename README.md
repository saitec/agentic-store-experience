# Agentic store experience (Saitec)

An agent assembles a personal store every day: three drops, every piece shown on the person, a reason to buy behind each one. **Muse: read `MUSE.md` first.**

Sai's daily store. Open `index.html` in a browser, or publish the folder as an artifact. No build step.

## What changes when

| File | Who edits | When |
|---|---|---|
| `data/edition.js` | Muse | Every day. The whole edition. |
| `data/library.js` | Muse | Append pins, update scenes, wardrobe and gaps. Never wipe. |
| `images/`, `images/products/`, `images/pins/` | Muse | Every day. All images local. |
| `index.html`, `app.css`, `app.js` | Nobody, day to day | Only for redesigns. Run a TasteLab round first. |
| `SKILL.md` | Muse | Whenever Sai states a preference. Dated log entry. |

## Daily run

1. Read `SKILL.md`. Read yesterday's submitted round (artifact database, `feedback/<date>`, or what Sai pasted).
2. Research the three drops. Save product photos to `images/products/`.
3. Pick scenes from `LIBRARY.scenes`, render the 10 images, update `lastUsed` and `sample`.
4. Save five new Pinterest pins, re-score the board.
5. Write `data/edition.js`.
6. `node tools/check.mjs` must print `OK`.
7. Publish the folder to the same artifact. One short chat note.

## The opening

The store opens once a day on a full-screen splash, then zooms into the drops. With `EDITION.splash.video` it is a film the reader scrubs by scrolling or dragging (it plays itself if they do nothing). Without one, the three looks pour into each other like a story; tap to jump, swipe up to enter. "Replay today's opening" sits at the bottom of Today. `?splash` in the address forces it.

## EDITION shape

Same as kit v2. New fields are all optional.

```js
window.EDITION = {
  date, market, currency, handle, note, portrait,
  splash,          // optional { video, poster, title }: the opening film. Without it the three looks open the day.
  calibration: { prompt, low, high },
  outfits: [{
    slot,            // "discounts" | "drops" | "gaps"  ("personal" still renders)
    name, tagline, total,
    studio, realLife, editorial,
    video,           // optional, mp4/webm, plays first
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
  store: [{ ...item, slot }]                    // optional extra pieces
}
```

## Rules the check enforces

- Three outfits, each total equals the sum of its items.
- Every image path exists on disk. No remote image URLs.
- Every link is https.
- No gradients in the code.

## What the app saves

Bag, verdicts, tags, notes, the 1-5 push and the direction are saved per edition date, on the device and in the artifact database (`feedback/<date>`). Submit also copies the round as JSON.
