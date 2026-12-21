# Saitec (Daily Wardrobe)

Sai's personal daily fashion routine, built as his own store. One coded artifact, refreshed daily. Never dump looks in chat. This skill is the living record of his preferences: update it every time he gives feedback, picks, skips, or buys, and date each change.

## The artifact

- Name: **Saitec** (Sai, 19 Dec 2026). Slug stays `daily-wardrobe`.
- **Engine v6, the zine** (Sai, 21 Dec 2026: "simpler, dead easy and fun, like zagre. Remove the taps to onboard. Start the experience well"). One path, diagram in `docs/diagrams/state-machine.svg`:
  1. **No onboarding.** Nothing is ever asked (Sai, 21 Dec: "auto decide where I am, don't ask"). Every open saves his context: city from the device clock's timezone (no location prompt; an unknown zone keeps the last city, else the edition's), sizes from `LIBRARY.profile`. The 📍 chip only shows the city.
  2. **The opening, on every open**, no taps: boiling text on white, "Morning, Sai." (Afternoon, Evening, Up late by his clock), "Muse went shopping.", "Here's how today looks."; then Muse's video of the day full screen; then the outfits. Skip moves on early. Without a video it shows each look's editorial photo for 1.5 s.
  3. **Today**: "Here's how today looks." boiling, his portrait taped on, then the three looks as taped paper cards, each with one big word (`discounts` "55% off." from the real discount, `drops` "Just dropped.", `gaps` "New for you.", `personal` "So you."), a paper price tag and the pieces as little clippings. Ends on "That's it." A small "play the opening again" link replays it.
  4. **Story**: the look's photos full bleed, 9:16, tap through, swipe up.
  5. **Look**: the big word, the `why` line in highlighter, the pieces as paper clippings. Tap one to cross it out (red scribbled X); the first `reasons` line shows highlighted. One action: "Buy it".
  6. **Checkout**: a torn receipt with the pieces, the total in highlighter and Muse's five steps as hand-drawn boxes. One "Yes, buy it"; a green SENT stamp; Muse runs it and writes progress back.
  Side states: an **Away note** on Today when his city is not the city the looks were shopped in (he browses; `reshop` is set to his city automatically and checkout shows "Muse shops <city> tomorrow"; back home, `reshop` clears), **Cooking** when there is no edition.
- **Components**: none from a library. `web/src/zine.tsx` holds the whole kit: `W` (hand-lettered type, `boil` on the one headline per screen), `Paper` (scissor, torn or receipt edges, tilt, tape, shadow), `Scribble` (ring, X, check, box, arrow, underline; three takes that boil), `Pill`, `Slab` (the action).
- **Look: the zine** (from the zagre method). White paper, black ink. Wiggle Wiggle Bold (SIL OFL, inlined in `app.css`) for every headline, caps; the boil is slow and soft (one cycle of its three drawings every 1.2 s, `--boil` in `web/src/theme.css`); Helvetica bold for small print; Courier bold lowercase for labels; italic Helvetica footnotes that start with `*`. Only four colours besides the photos: highlighter, butter pastel #FBF1B3, selection blue #B4D5FA, pill mint pastel #C6EDCF (pills, SENT), markup red #E11111 (crosses, struck prices). Paper is always tilted 1 to 8 degrees with a down-right shadow. No gradients, ever.
- **Crops**: cards 4:5 from the 9:16 renders, face kept in frame; story native 9:16; PDP 3:4; product clippings square, cropped from the top third.
- **Every product is shown on Sai** when an `onYou` render exists; it joins the story after the look shots.
- **Few words, said out loud**: one big word per look, a line in his voice, everything else small print. Emoji only inside `reasons`. The first reason per piece is the justification shown.

## Files (engine v6)

- `web/`: the engine's source (React + Vite + Tailwind). `cd web && npm install && npm run build` writes `app.js` and `app.css` at the repo root. Only for redesigns.
- `index.html`, `app.css`, `app.js`: the built engine. Muse never edits them.
- `data/edition.js`: **the only file rewritten daily.** `window.EDITION`.
- `data/library.js`: long-lived. `window.LIBRARY`. Append and re-rank, never wipe.
- `images/`, `images/products/`, `images/onyou/`, `images/pins/`: local images only.
- `tools/check.mjs`: must print OK before publishing.

## Sai's profile

- Men's fashion. Tops usually M, S also fits. Pants waist 30. Shoes about 9 to 9.5, system unconfirmed: state the system shown (UK 9 used 19 Dec 2026).
- Budget ₹1,000 to ₹5,000 per complete outfit, cheaper welcome. Dubai equivalent roughly AED 45 to AED 225.
- Market follows location: Asia/Dubai = UAE retailers, AED. Asia/Kolkata = India retailers, INR, Bangalore delivery.
- Style baseline and what he owns: black crew-neck tees, dark slim jeans, white sneakers, round black glasses. Keep `LIBRARY.wardrobe` current; add anything he buys.
- Colours (from his Drip style profile, recorded 19 Dec 2026): Deep Winter, neutral leaning cool, high contrast. Wear navy, white, charcoal, cobalt, clear green. Avoid peach, coral, tan. Frames: round or aviator, not oversized.
- Likeness references: saved photo path in `~/workspace/style-tryon/photo.txt`; character sheet at `~/workspace/projects/daily-wardrobe/character-sheet-v2.png` (from his Google Drive, "SAI, Character Sheet v2"). Every render uses his face.

## Daily edition: three drops

One complete outfit each, fresh daily, no repeats within 7 days unless price or stock changed materially. Slots, in this order:

1. `discounts` 💸 **Deep discounts**: heavily discounted, real sale prices verified on product pages.
2. `drops` 🔥 **Hot right now**: latest releases and trending pieces.
3. `gaps` 🧩 **New for your wardrobe** (changed 19 Dec 2026, replaces the old "Personalized" slot): things he does **not** own that will look great on him. Work from `LIBRARY.gaps`, check against `LIBRARY.wardrobe`, pick from his wear colours, never his avoid colours. Give each item a one-line `why`.

Extra single pieces that are worth seeing but not in a look go in `EDITION.store`, (kept in the data; the engine does not show them, to keep three choices).

Method: shopping skill. Meta Catalog and browser product search in parallel. Verify price, size (M/S tops, waist 30) and stock on dedicated product pages or catalog variants. Never snippet prices. Skip Amazon and retailers that do not support AI agents. Filter suspicious ultra-cheap and grey-market listings. Outfit total inside budget.

## Images, every edition

10 images of Sai per day, his face, Zara-grade. Per outfit: editorial, studio, real-life + macro. Plus one portrait.

- **Rotate the scene, the light and the conditions** (Sai, 19 Dec 2026: "different backgrounds, lightings, conditions"). Pick from `LIBRARY.scenes`, least recently used first, set `lastUsed` and `sample`. Add new scenes freely: rooftop golden hour, wet street at night, metro platform, desert road. Never repeat yesterday's scene or pose for the same slot.
- Put the scene on each outfit: `scenes: { editorial, studio, realLife }` as "Place, light". The app shows it under the photo.
- True vertical 9:16 (1152x2048), full body with headroom, subject about 70 percent of frame height. Never crop-zoom. Faces and feet never cut. Bands pure black.
- Real product photos are the truth. Download each to `images/products/` and point `img` at the local file. Blocked image: screenshot the product page and use that. Never a placeholder.
- Renders are previews, not fit promises. Every day: **1 video and 3 to 10 photos of Sai**, all 9:16 at 1080 × 1920, at the fixed names in `MUSE.md` ("Media for the day"). The video goes on the strongest look as `video: "images/today.mp4"`; it plays on that card and first in its story. Face in the top third, head to shoes in frame: the page crops each photo to 4:5, 9:16 and 3:4. Every render prompt comes from its template in `skills/render-prompts/SKILL.md` (gokayfem's realism method), filled in `prompts/log/<date>.md` first.

## Pinterest library

Sai, 19 Dec 2026: browse Pinterest for great styles and keep a library to recatalog and reprioritise.

- Each run: search Pinterest for his baseline, his wear colours and the current gap list. Save the best five to `images/pins/` and add them to `LIBRARY.pins` as `{ id, title, img, url, tags, score, savedOn, note }`.
- Re-score the whole board 0-100 each run (fit with his colours, build, and TasteLab verdicts). Keep the best 60, drop the rest.
- Use the top pins as the styling and shot references for the day's renders. A pin he would never wear is a wrong pin.

## News

0 to 4 items in `EDITION.news`: `{ title, source, date, tag, url }`. Real, dated, linked, about things he could actually wear or buy. If nothing real turned up today, leave it empty. Never invent a headline.

## TasteLab loop

Sai asked for PostHog TasteLab (github.com/PostHog/tastelab) to make output less sloppy. Two parts:

1. **In the artifact, daily.** Since engine v5 (20 Dec 2026) there are no verdict buttons. The page saves to `feedback/<date>`: `context` (city, market, timezone, local time, sizes note), `skipped` (pieces he crossed out; v5 called it switched off), `order` (pieces he approved at checkout, with prices) and `reshop` (a market he asked Muse to shop next, or "stay"). Approved = more like this. Crossed out = that piece missed. No order = say nothing about taste.
2. **Before any redesign of the engine.** On Sai's machine, add the MCP server (`claude mcp add --transport stdio tastelab -- tastelab mcp`) and open a `create_round` with structurally different options before writing code. It needs his local browser, so it cannot run in a cloud session.

Log what each day's feedback showed in the learning log, with counts.

## Rules

- Nothing added to a merchant cart or purchased without Sai's explicit per-item approval. Money needs approval every time. Since engine v5 the approval is the checkout: in v6 a receipt that names every piece and the total, and "Yes, buy it" approves exactly those pieces at those prices. If any price, size or stock moved, Muse stops and asks again.
- One short chat message per edition. No tapbacks or reactions. Fewer messages, always.
- Show previews while building so he can steer (Sai, 19 Dec 2026).

## Learning log

- 2026-12-19: Routine created. Sizes M/S tops, waist 30, budget ₹1,000-₹5,000 per outfit. Sample edition: Deep Discounts ₹4,097, Cool New Drops ₹4,497, Personalized ₹4,597, India market.
- 2026-12-19: Sai: too many looks in chat. One coded artifact daily, wardrobe-door experience, select inside the artifact.
- 2026-12-19: Sai: keep this skill file updated at all points with his preferences. Image set per outfit: product images on one side, a different natural pose daily, macro shots, studio shots, amateur iPhone real-life shots, fabric close-ups and stitching.
- 2026-12-19: Sai: the wardrobe experience must be cinematic and well put together, Stomp style. Kinetic typography, bold brand-adapted fonts, words that land like cuts, dramatic reveals. Interesting enough that he wants to open it daily. Simple to select from, cinematic to look at. Both, always.
- 2026-12-19: Sai: format is an Instagram reel feed. Vertical, mobile responsive, looks exactly like a reel feed: full-screen snap-scroll reels, right-side action rail, caption block bottom-left. Type system: Instagram Sans style (DM Sans/Inter substitute, weight 400, tight negative tracking that tightens with size, oversized letterforms as hero). Solid color panels only. No gradient anywhere, ever.
- 2026-12-19: Sai: whenever a product image is blocked, take a screenshot of it and keep using that. Never ship a placeholder tile when a screenshot can carry the real product.
- 2026-12-19: Sai: images were too zoomed in. Generate at true 9:16 reel aspect with full-body headroom, never crop-zoom. Side bands black, never purple.
- 2026-12-19: Sai: start with an Instagram-style button and experience on one side. Way more polish. Study how Instagram's UI actually looks and recreate it faithfully. Quality bar 9/10 against Instagram itself.
- 2026-12-19 (Dubai/UAE edition, Asia/Dubai): Sai in Dubai, shopped UAE in AED. Deep Discounts AED 145 (Take Two black crew AED 27 was 54 M, High Star black slim jeans AED 59 was 149 waist 30, Oaklan white sneakers AED 59 was 119 UK 9/EU 43); Cool New Drops AED 117 (Max embroidered oversized dark-blue tee AED 29 M NEW, Splash straight jeans AED 35 was 59 waist 30, Plaeto X Styli Ace white AED 53 was 138 UK 9 NEW IN); Personalized AED 130 (Max black crew AED 22 M, Max dark-blue slim stretch jeans AED 49 waist 30, Max white sneakers AED 59 UK 9). All sizes verified selectable on product pages; no picks/selections yet (0/0) to learn from. Poses: discounts mid-stride Dubai street, drops seated cafe, personal adjusting glasses office corridor. Studio+real-life+macro 9:16 renders for all three.
- 2026-12-19: Sai supplied 21st.dev references: designali-in Gallery and osiris-balonga story-viewer. Intro and stories follow those patterns: story rings open a full-screen story viewer with segmented progress, tap zones and hold-to-pause; gallery motion for the look grid/intro.
- 2026-12-19: Sai sent a screen recording of the Drip app: "Make it precisely like this." Home is a Drip-style scroll: Today's DROP hero with units-left and price-expiry countdown, Shop by category sheet, Curated for you / Sai's colours / Sai's build rows, 10 new looks, Shop the look model carousel, Best pairs to buy, Why Drip stylists card, Pick your vibe edits with serif headlines and product grids, floating bottom pill nav with section label and count badge. Reel/story viewer stays for individual looks.
- 2026-12-19: Sai: use PostHog TasteLab approach. Simplify. Micro animations. Calibrate taste with accept/maybe/reject feedback that teaches the next edition.
- 2026-12-19: Sai: 10 images of him per day, good different shots, styled like Zara. Editorial, minimal, architectural backgrounds, muted palette, confident poses, campaign quality. Spread across the three looks and intro.
- 2026-12-19: Sai: rebuild as a full store the agent assembles for him. Swipeable, mobile-first, bold, big, new fonts, simple like Apple and Instagram. Three drops are now: deep discounts, the hot stuff, things he does not own that will go great on him. Vary backgrounds, lighting and conditions. Keep a Pinterest library and re-rank it. Add news where real news exists. Kit v3: engine split from data (`data/edition.js` daily, `data/library.js` long-lived).
- 2026-12-19: Sai supplied two Drip screen recordings as broad reference (home scroll; style-profile book with Your colours wear/avoid). Profile facts taken from the second: Deep Winter, neutral leaning cool, oval face, 170 cm balanced.
- 2026-12-19: Sai: add emojis so everything is easy to read. Use TasteLab to make outputs less sloppy.
- 2026-12-19: Sai: call it Saitec, not Holydrip. Keep it visual, simple, easy layouts. Show previews now and then while building.
- 2026-12-19: Today's edition was researched before slot 3 changed, so it ships as `personal` (his baseline). From the next edition slot 3 is `gaps`. No Pinterest pins saved yet: the build session could not load Pinterest.
- 2026-12-19: Sai: cut the text by 30-50%, much easier to read. More liquid glass. More micro-animations, delight and small interactive elements.
- 2026-12-19: Sai: no unnecessary text, no eyebrow text. Keep one specific fold for the justification of why something is a good purchase, with more information inside as needed.
- 2026-12-19: Sai: the plain Deals / Hot / For you switch was too tame. The 3 drops open the page as loud selector tiles: tilted photo tiles, big wiggling emoji, the active one grows and shows its price and % off.
- 2026-12-19: Sai: make the images more immersive, as a story; the PDP-style justification comes below. Reference PDP: holydrip.club/products/subtle-the-cloud-tee-260 (Why this? ranking table, fact tiles, Size & Fit / Material / Care sections).
- 2026-12-19: Sai: the goal is every product visualised on him, via Muse. New item field `onYou`.
- 2026-12-19: Sai: code lives on GitHub as "Agentic store experience". Sai updates the engine from Claude Code; Muse pulls before each run (see MUSE.md).
- 2026-12-19: Edition run (Dubai AED): slot 3 is now gaps. White shirt (Kiabi AED 49 M) + black relaxed chinos (Next AED 94 waist 30) + white sneakers (Max AED 59 UK 9) = AED 202. Every item has onYou render and reasons. Scenes rotated to rooftop golden hour, metro platform, desert road. Pinterest returned 403 to the build session, pins still empty. No yesterday feedback round exists (store created today); taste shows categories accepted, Personalized picked, so baseline stays.
- 2026-12-19: Sai: Drip-style onboarding built around him, end to end. Arch doorway wardrobe film, red brand wall of today's brands, "Only quality makes the cut" scan (Fabric/Stitching/Fit/Durability, honest unverified labels), outfits on red pedestals, curtains part on SAITEC, built-around-you profile (sizes, market, budget, fit, taste calibration, tomorrow direction), drop price reveal, press-and-hold unlock into drops. Answers persist into feedback round + calibration and feed tomorrow's edition. Skip/Replay intro, reduced-motion path.
- 2026-12-19: Sai: GitHub is boilerplate. Pull code every day, assemble the space locally in Muse, use it. Pushing optional, never a blocker. Daily routine ~09:40 Sai local: pull, brief, yesterday feedback + onboarding answers, edition, 10 Zara images, daily VFX scrub film, press-hold unlock, publish existing space, one short message.
- 2026-12-19: Everything built today synced back to GitHub: onboarding shell in space-shell/, scripts/sync-from-github.mjs, tools/tomorrow.mjs preflight for tomorrow's run.
- 2026-12-20: Sai: rebuild as generative UI with only beautifului.dev components, Notion style, much simpler, less text. Flow: onboarding that sets context → three options → full-bleed story → PDP → checkout that Muse runs, with options in his city (Dubai or Bangalore) from his geography and time. Engine v5. Retired: orange #ff4d00, Bricolage/Geist, liquid glass, press-and-hold, the in-page 😍🤔👎 verdicts, tags and 1-5 push, the bag and the confetti Done screen. Taste signal now: what he approves at checkout, pieces he switches off, and reshop requests.
- 2026-12-20 (later): Sai asked for an 8px grid, real touch targets, motion that helps, and a run a smaller model can't break. Engine: spacing on 8px (4px only inside chips), buttons 32/40/48, answer rows 40, screen fade-up 280 ms, total pops on toggle, "Copied ✓" feedback, the day's video on its card and first in its story. Muse: `node tools/new-day.mjs AE|IN` starts the file with TODOs and fixed names; `tools/check.mjs` prints a FIX line per problem and counts 1 video + 3 to 10 photos; the page survives bad data and never goes blank.
- 2026-12-20 (later): Sai: use gokayfem's Meta Muse Video 2 realism guide to make the visuals, every day. Every photo and the video now start from a template in `skills/render-prompts/SKILL.md`. Each prompt opens with a genre line, sets a specific moment already under way, names who holds the camera, and gives the action a reason in the scene. The video is `muse-video-2`, 10 s, three beats, with no dialogue. `new-day.mjs` writes the templates into `prompts/log/<date>.md`, and `check.mjs` fails until they are filled.
- 2026-12-21: Sai: make it simpler, dead easy and fun, in the zagre style; remove the onboarding taps; start the experience well. Engine v6: no setup screen (context saved from the timezone and library on first open, 📍 chip picks the city in one tap), Today opens with a boiling "Morning, Sai." and taped portrait, looks are paper cards with one big word, pieces are crossed out by tapping, checkout is a receipt with one "Yes, buy it" and a SENT stamp. Elsewhere is now a note on Today. Retired: Notion palette, Inter and Source Serif, Beautiful UI components, switches, the "Why it's a good buy" fold.
- 2026-12-21 (later): Sai: "Auto decide where I am based on clock or location or geo and keep going, don't ask these things." No city picker, no "Shop here tomorrow" button. The timezone is read on every open; away from the edition's city, `reshop` is set without a tap.
- 2026-12-21 (later): Sai: "Always start with boiled text: Morning/Evening, Sai. Muse went shopping. Here's how today looks. Then play a video. Then show the three outfits." The store now opens that way on every open, with no taps. The video of the day is the opening, so it is expected every day. Also: the yellow and green were too contrasty, now butter #FBF1B3 and mint #C6EDCF; the boil was too rough, now one cycle every 1.2 s (was 0.45 s) with a smaller wobble.
