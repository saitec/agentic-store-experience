# Saitec

**A personal store that an agent builds for one person, every morning.** Muse shops three looks in your city, renders you wearing them, and opens the day with a greeting and a short film. You say yes once, and Muse buys it.

![Every screen at real size](docs/screens.jpg)

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 📱  HOW TO USE IT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

1. **Open the store.** Nothing to set up. It works out where you are: from your phone's position if the browser shares it (San Francisco, Dubai, Bangalore, London…), else from its clock ("the West Coast"). Sizes come from the library.
2. **Watch the opening.** "Morning, Sai." boils softly on white, then "Muse went shopping." and "Here's how today looks." Then Muse shops in a little browser, picking today's real pieces: **Best deals.** **Best fits.** **Best drops.** **Made for you.** Then the day's film. Tap to hurry it, or Skip.
3. **Pick a look.** All three on one screen, no scrolling: one big word each ("55% off.", "Just dropped.", "New for you."), the price, the pieces as clippings.
4. **Make it yours.** Swipe the photos. Tap a piece to cross it out; the total drops.
5. **Say yes.** "Buy it", then the receipt, then "Yes, buy it". Muse rechecks every price, pays, and writes back how it went. If anything moved, nothing is bought and Muse asks again.

6. **Shake your phone to tell Muse anything** ("less black", "these jeans run small"). A note sheet opens; type or talk. Muse reads it on its next run and changes the store. No shake on a laptop: tap **Tell Muse**.

Tap **Saitec** at the top to play the opening again. Opened somewhere the looks weren't shopped (Dubai's looks, opened in San Francisco), you can browse, and checkout turns into "Muse shops San Francisco tomorrow". Somewhere Muse can't shop yet, it says so.

To run it on your own machine: `python3 -m http.server` in this folder, then open `http://localhost:8000` at phone width.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🧭  THE STATE MACHINE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

![One path, nothing asked](docs/flow.jpg)

```
open ─▶ greeting ─▶ shopping ─▶ film ─▶ TODAY ─▶ look ─▶ receipt ─▶ sent ─▶ checking ─▶ bought
         (3.6 s)     (8 s)      (10 s)    ▲        │        │                    └──────▶ stopped (Sai asked again)
            skip / tap ───────────────────┘        └── back ┘
anywhere:     shake ─▶ Tell Muse ─▶ note saved ─▶ Muse reads it next run
side states:  away (shopped elsewhere: browse, Muse shops here tomorrow, or "can't shop here yet")  ·  cooking (no edition yet)
where:        phone position (if shared) ─▶ nearest city   else   clock ─▶ city or region   (web/src/places.js)
routes:       #today  #look/<n>  #checkout/<n>   (back and reload work everywhere)
```

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 📐  ASPECT RATIOS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

| Where | Ratio | What |
|---|---|---|
| Opening film | 9:16 | `images/today.mp4`, 720 × 1280, 10 s, muted, full screen |
| A look | 9:16 | every photo whole, head to shoes, swipe between them |
| Today's looks | 4:5 | three on one screen: rows on a phone, columns on a laptop. The top of the cover photo, face first; the shoes ride along as a clipping |
| Muse shopping | 4:5 tiles | the shops' product photos in a mock browser, the three picks flying into "For Sai" |
| Clippings | 1:1 | the shops' own product photos |

![One render, every crop](docs/crops.jpg)

Muse renders each photo once at 9:16 (1080 × 1920) with Sai head to shoes and his face in the top third. Every crop then keeps him.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🤖  HOW MUSE RUNS IT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

![Muse's morning](docs/day.jpg)

Muse (Meta's agent) runs the day from three files and two commands:

| Read | For |
|---|---|
| [`MUSE.md`](MUSE.md) | the whole procedure, the data shape, what the store saves |
| [`SKILL.md`](SKILL.md) | who Sai is: sizes, colours, budget, what he owns |
| [`skills/render-prompts/SKILL.md`](skills/render-prompts/SKILL.md) | how every photo and the film are prompted, checked and rejected |

| Run | Does |
|---|---|
| `node tools/new-day.mjs AE --tz Asia/Dubai` (any country in `web/src/places.js`) | writes today's `data/edition.js` with `TODO`s and fixed file names, and `prompts/log/<date>.md` with a template per photo |
| `node tools/check.mjs` | lists every problem with its `FIX:`, then what is left to render, until it says `OK` |

The daily prompt to paste into Muse: [`MUSE_PROMPT.md`](MUSE_PROMPT.md).

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🧱  HOW IT'S PUT TOGETHER
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

```
 GitHub (this repo) ──pull──▶ Muse's workspace ──push──▶ GitHub
                                    │
                                    └──sync──▶ Saitec space ──▶ Sai's phone
                                                    ▲                 │
                                                    └─ feedback/<date> ◀┘  (where he was, what he crossed out, his yes)
```

| Path | What | Who changes it |
|---|---|---|
| `data/edition.js` | today: date, currency, the film, three looks with photos and pieces | Muse, every day |
| `data/library.js` | Sai's profile, wardrobe, gaps, scenes, pins | Muse adds, never wipes |
| `data/faces.js` | where Sai's face is in each photo, so every crop keeps it | `tools/faces.py`, every day |
| `images/` | the film, photos of Sai, product photos, at fixed names | Muse, every day |
| `prompts/log/` | the exact prompt behind every photo and film | Muse, every day |
| `index.html`, `app.js`, `app.css` | the built engine (React, Vite, plain CSS), so nobody needs to build | the build |
| `web/` | the engine's source: `App.tsx` (screens), `model.ts` (reads the edition), `store.ts` (feedback), `ui.tsx` (the headline that fills its width, paper buttons, printed photos, the hen), `saitec.css` (the ShopOS tokens and every screen), `Shop.tsx` (Muse shopping), `places.js` (countries, cities, budgets; Muse's tools read it too) | Sai, from Claude Code |
| `tools/` | `new-day.mjs`, `check.mjs`, `renders.mjs` (the prompt templates), `stamp.mjs` (proves the engine was built, not hand-edited), `faces.py` (where Sai's face is in each photo, for the crops), `readable.mjs` (every word readable, 4.5:1 or better, and on screen inside a dark host, at 390, 360 and 320 px and desktop, lights on and off) | Sai |
| `space-shell/` | the host shell for Muse's space: mounts the engine, two feedback actions | Sai |
| `scripts/sync-from-github.mjs` | copies the store into the space; refuses while the check fails | Sai |
| `docs/` | these pictures (`sheet.html` is their source), [`history.md`](docs/history.md) (every dated preference since 19 Dec), [`design-review.md`](docs/design-review.md), [`ui-ux-audit.md`](docs/ui-ux-audit.md) (the UI checked against ui-ux-pro-max, 24 Dec), [`zara-study.md`](docs/zara-study.md) (what Zara's men's New In really does, 21 Dec) | Sai |

The look is the ShopOS design system, 2027 Paper (the ShopOS Design System folder in the ShopOS warehouse, and [saitec/shopos-wild](https://github.com/saitec/shopos-wild)), in Meta's blues because the store lives inside Muse: every screen one flat paper colour (a Meta blue `#0064E0` opening, sky for Muse shopping, a card wall of blue, sky and periwinkle looks, a navy receipt printed as a label), Wiggle Wiggle capitals sized to fill the width and boiling through their three drawings, Brightons for everything else, scanned torn edges, photos printed on white paper, black paper-slip buttons, and Muse as the ShopOS hen in a shopping trolley. Light and dark ("Lights off") both use the system's own palettes. No gradients, glows, blur or rounded corners. Fonts, textures and the hen are inlined in `app.css` and `app.js`.

Every photo of Sai is cropped towards his face, whatever shape it is shown in: `tools/faces.py` finds the face in each photo (OpenCV's YuNet detector) and writes `data/faces.js`; the page moves the crop only as far as it takes to keep his face in a safe band of the frame, so his head is never cut and as much of the outfit as fits stays.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🌍  IF MUSE BECAME THE STOREFRONT FOR THE WHOLE INTERNET
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

Today Saitec is one person, one agent, two cities. The same shape stretches to everyone, because the engine already renders any edition it is given. The store stops being a place you visit and becomes a page an agent writes for you each morning.

```
   every shop's catalog                  one agent per person                one page per person
 ┌──────────────────────┐   shops   ┌─────────────────────────┐  writes  ┌──────────────────────┐
 │ catalogs, feeds,     │ ────────▶ │ Muse                    │ ───────▶ │ saitec.app/<you>     │
 │ live price + stock   │           │ · knows your sizes,     │          │ opening + film       │
 └──────────────────────┘           │   colours, wardrobe     │          │ three looks on you   │
             ▲                      │ · renders you, with     │          │ one yes              │
             │ agent orders         │   your consent          │          └──────────┬───────────┘
             │ (recheck, pay,       │ · rechecks, pays        │◀─────────────────────┘
             │  deliver)            └─────────────────────────┘   what you crossed out, bought,
             └──────────────────────────────┘                      where you are: tomorrow's brief
```

| Today (Saitec) | At internet scale |
|---|---|
| `data/edition.js` for Sai | `editions/<person>/<date>.js`, one per person per day |
| `data/library.js` | a profile each person owns: sizes, colours, wardrobe, an avatar they consented to |
| 15 countries in `web/src/places.js`, found from the phone | any city: the shops that deliver there, in its currency |
| shake the phone, leave a note | every person tells their agent what to change, in their own words |
| `tools/check.mjs` before anything ships | the same gate per page: real prices, real stock, real faces, or it does not publish |
| Sai's "Yes, buy it" on a receipt | the same, per order, per amount. The agent never holds a standing right to spend |
| `feedback/<date>` | each person's taste, learned from what they cross out and buy, not from what they look at |

What would have to be true first, roughly in order of difficulty:

1. **Shops let agents in.** Many block automated checkout today (`SKILL.md` already skips them). This needs agent-friendly checkout or catalog feeds with live stock.
2. **Likeness is opt-in and owned by the person.** Their face, their avatar, revocable, never reused.
3. **Price truth.** Every price is rechecked at the moment of paying, as Muse does now, and a moved price means asking again.
4. **Money stays human.** One yes per order, with the amount on the receipt. No standing permission.
5. **Picks you can trust.** If a shop pays for placement, the page says so.
6. **Cost per person per day.** A film and up to ten renders a day is fine for one person, and real money for millions. The likely answer is fewer, better renders and reusing a person's approved shots.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🛠️  HOW TO IMPROVE IT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

**Change the store (Sai, from Claude Code):**

```bash
cd web && npm install && npm run build   # writes app.js, app.css and the build stamp
cd .. && node tools/check.mjs            # must end with OK
node tools/readable.mjs                  # must end with OK: contrast and edges, as Muse's space shows it
python3 -m http.server                   # look at it at 390 × 844 before pushing
```

Push to `main`: Muse pulls it the next morning. A change to the data shape means changing `web/src/model.ts`, `tools/new-day.mjs`, `tools/check.mjs` and the shape in `MUSE.md` together.

**Change what Muse does:** edit `MUSE.md` (procedure), `SKILL.md` (taste), or the templates in `tools/renders.mjs` (prompts). Keep each fact in one file. Muse follows the newest line of the `SKILL.md` log.

**Rules that hold the store together:**

- One path, one screen at a time, nothing asked.
- Fewer words: one big word per look, small print for everything else.
- Every photo shows Sai; every price was checked on the product page today.
- Nothing is bought without "Yes, buy it" on that exact receipt.
- No gradients, no placeholders, no cropped heads or feet.

**Ideas worth trying next:** a look of the week Sai can save; "more like this" learned from what he bought; a "complete your look" row on each piece, the way Zara's product pages do it. Zara's men's New In was studied for real on 21 Dec (`docs/zara-study.md`), and the studio photo now uses its set.

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
 🔗  LINKS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
```

- Muse's runbook: [`MUSE.md`](MUSE.md) · daily prompt: [`MUSE_PROMPT.md`](MUSE_PROMPT.md)
- Sai's taste: [`SKILL.md`](SKILL.md) · render method: [`skills/render-prompts/SKILL.md`](skills/render-prompts/SKILL.md)
- How it got here: [`docs/history.md`](docs/history.md) · design notes: [`docs/design-review.md`](docs/design-review.md)
- Render method sources: gokayfem's "Meta Muse Video 2 Prompt Guide for Realism" (x.com/gokayfem, 17 Dec 2026) and @billelxyz's "AI Realism using Muse 2" (x.com/billelxyz, 19 Dec 2026), which drives the film
- Design: the ShopOS design system (2027 Paper). Wiggle Wiggle and Brightons fonts, the cotton texture, the torn edge and strip scans and the hen cutout come from it. Its own notes say the two fonts' web licences and the torn-edge pack's licence are not yet confirmed: clear them before a public launch.
- Face detection: [YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet) from the OpenCV Zoo (`tools/yunet.onnx`), MIT licence
