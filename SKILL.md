# Saitec (Daily Wardrobe)

Sai's personal daily fashion routine, built as his own store. One coded artifact, refreshed daily. Never dump looks in chat. This skill is the living record of his preferences: update it every time he gives feedback, picks, skips, or buys, and date each change.

## The artifact

- Name: **Saitec** (Sai, 19 Dec 2026: "Don't call it holydrip. Just call it Saitec so that the whole store is built around me."). Slug stays `daily-wardrobe`.
- It is a store assembled for one person, built as **one state machine** (Sai, 19 Dec 2026: refactor to the owl-listener designer skills, "ridiculously simple, delightful", 9/10 on delight, simplicity and ease). Diagram: `docs/diagrams/state-machine.svg`. Review: `docs/design-review.md`.
  1. **Onboarding**, first run only: three screens (hi + portrait, the three drops as a fanned deck, sizes + "you decide"). Skippable.
  2. **Hold**, once per edition: today's photo (or `splash.video`) full screen, press and hold anywhere for 0.7 s while a ring fills. Letting go early springs back. Enter or Space opens at once.
  3. **Three cards**: the home. Three big photo cards dealt in, swipe between them, one line of "why" underneath. Only the deal card gets the orange badge.
  4. **Look page (PDP)**: story photos on top (tap sides, hold to pause), then the look's line, price, the pieces with + buttons, one fold "Why it's a good buy", 😍 🤔 👎, next drop. One primary action at the bottom: Add the look.
  5. **Bag**: pieces with a Shop ↗ link each (opens the retailer; Saitec never buys), total, "How was today?", Send to Muse.
  6. **Done**: confetti, a summary, see you tomorrow.
  Plus **Cooking** when `data/edition.js` is missing. Every photo has a fallback chain and an emoji under it, so nothing is ever blank.
- **Every product is shown on Sai** (Sai, 19 Dec 2026: "all the products should be visualized on the person is the goal via muse"). For each item render him wearing that piece and set `onYou` to the image path (9:16 or 3:4, the piece clearly visible). Until an item has its own render the engine crops the look's studio shot to the piece (top, legs or feet). The shop photo stays in the corner; tapping it swaps the two.
- `compare` on an outfit is optional: `[{ name, score, note }]`, best first, the way the reference PDP ranks itself against Uniqlo, Zara and others. Only real, sourced comparisons. Never invent a score.
- Look: white / #f4f4f2, ink #0b0b0c, one accent orange #ff4d00. Bold and big. Fonts: Bricolage Grotesque 800 for display, Geist for text (Sai asked for new fonts on 19 Dec 2026; DM Sans and Playfair are retired). Apple and Instagram are the bar: simple, visual, easy layouts.
- Emoji are part of the language (Sai, 19 Dec 2026): one emoji per label so a screen reads at a glance. 💸 Deals, 🔥 Hot, 🧩 New for you, 👕 👖 👟 categories, 😍 🤔 👎 verdicts. One per label, never a row of them.
- **Few words** (Sai, 19 Dec 2026: cut text 30-50%, "no unnecessary text, eyebrow text and all that"). No eyebrow labels, no subtitles that restate the heading, no instructions. A label is an emoji plus one to three words. If a sentence is needed, it goes in a fold.
- **The "why buy" fold.** Every product sheet has one closed fold, "💡 Why it's a good buy". All justification lives there and nowhere else. Write 2-4 `reasons` per item (short lines, lead with an emoji: price history, fabric, reviews, how it fits his build). The engine adds what it can prove: the cut, the size check, colour fit against his palette, a warning if he owns something close, and the look it completes. Each look sheet has the same fold, "💡 Why this look".
- **Liquid glass** on every floating surface: the bar over photos, card captions, the bottom action bar, chips over photos. Glass = translucent solid fill + backdrop blur + bright top edge. The look card's rail is dark glass over a blurred copy of the photo.
- **Micro-interactions everywhere small**: numbers count up, emoji burst from verdicts, a dot flies to the bag, neighbours shrink while swiping, the colour ring around his portrait changes with each swatch, rows unfold. Short, springy, never in the way. Respect reduced motion.
- Solid colours only. No gradients anywhere, ever (glass is built without them). Letterbox bands are pure black.
- Chat gets one short note when a new edition lands. Nothing else.
- Optional `splash: { video, poster }` on the edition: a silent 9:16 clip (under 6 MB, local path) that plays behind the Hold screen. See `skills/render-prompts/SKILL.md` for how to make it.

## Files (engine v4)

- `index.html`, `app.css`, `app.js`: the engine. Do not edit day to day.
- `data/edition.js`: **the only file rewritten daily.** `window.EDITION`.
- `data/library.js`: long-lived. `window.LIBRARY` = profile, wardrobe, gaps, scenes, pins. Append and re-rank, never wipe.
- `images/`: today's renders. `images/products/`: product photos, saved locally (remote images do not load inside the artifact). `images/pins/`: saved Pinterest references.
- `tools/check.mjs`: run `node tools/check.mjs` before publishing. It must pass.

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

Extra single pieces that are worth seeing but not in a look go in `EDITION.store`, (kept in the data; engine v4 does not show them, to keep three choices).

Method: shopping skill. Meta Catalog and browser product search in parallel. Verify price, size (M/S tops, waist 30) and stock on dedicated product pages or catalog variants. Never snippet prices. Skip Amazon and retailers that do not support AI agents. Filter suspicious ultra-cheap and grey-market listings. Outfit total inside budget.

## Images, every edition

10 images of Sai per day, his face, Zara-grade. Per outfit: editorial, studio, real-life + macro. Plus one portrait.

- **Rotate the scene, the light and the conditions** (Sai, 19 Dec 2026: "different backgrounds, lightings, conditions"). Pick from `LIBRARY.scenes`, least recently used first, set `lastUsed` and `sample`. Add new scenes freely: rooftop golden hour, wet street at night, metro platform, desert road. Never repeat yesterday's scene or pose for the same slot.
- Put the scene on each outfit: `scenes: { editorial, studio, realLife }` as "Place, light". The app shows it under the photo.
- True vertical 9:16 (1152x2048), full body with headroom, subject about 70 percent of frame height. Never crop-zoom. Faces and feet never cut. Bands pure black.
- Real product photos are the truth. Download each to `images/products/` and point `img` at the local file. Blocked image: screenshot the product page and use that. Never a placeholder.
- Renders are previews, not fit promises. One short video of the strongest outfit when generation works: set `video` on that outfit and it plays first.

## Pinterest library

Sai, 19 Dec 2026: browse Pinterest for great styles and keep a library to recatalog and reprioritise.

- Each run: search Pinterest for his baseline, his wear colours and the current gap list. Save the best five to `images/pins/` and add them to `LIBRARY.pins` as `{ id, title, img, url, tags, score, savedOn, note }`.
- Re-score the whole board 0-100 each run (fit with his colours, build, and TasteLab verdicts). Keep the best 60, drop the rest.
- Use the top pins as the styling and shot references for the day's renders. A pin he would never wear is a wrong pin.

## News

0 to 4 items in `EDITION.news`: `{ title, source, date, tag, url }`. Real, dated, linked, about things he could actually wear or buy. If nothing real turned up today, leave it empty. Never invent a headline.

## TasteLab loop

Sai asked for PostHog TasteLab (github.com/PostHog/tastelab) to make output less sloppy. Two parts:

1. **In the artifact, daily.** Every look takes a verdict: 😍 accept, 🤔 maybe, 👎 reject. Maybe and reject open "What's off?" with TasteLab quick tags (`ai-slop` shown as "Looks fake", `too-generic`, `too-busy`, `off-brand` shown as "Not me", `wrong-tone`, plus `too-pricey`) and a note. The 1-5 spectrum sets how far tomorrow pushes. The Bag tab ends with a direction: `on_track`, `refine`, `rethink`, then Submit. The payload is TasteLab-shaped: `{ round_id, direction, items: [{ id, verdict, tags, notes }], questions: [{ id: "push", spectrum_value }], bag }`. It is saved in the artifact's database at `feedback/<date>` and copied to the clipboard.
2. **Before any redesign of the engine.** On Sai's machine, add the MCP server (`claude mcp add --transport stdio tastelab -- tastelab mcp`) and open a `create_round` with structurally different options before writing code. It needs his local browser, so it cannot run in a cloud session.

How to read a round: `rethink`, or mostly maybe/reject, means change the direction, not the details. `ai-slop` on a look means the render was the problem: new scene, new pose, check the face. `off-brand` means the clothes were wrong: move back toward baseline. `too-generic` means push further. Log every submitted round in the learning log.

## Rules

- Nothing added to a merchant cart or purchased without Sai's explicit per-item approval. Money needs approval every time.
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
