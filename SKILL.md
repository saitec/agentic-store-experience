# Saitec (Daily Wardrobe)

Sai's personal daily fashion routine, built as his own store. One coded artifact, refreshed daily. Never dump looks in chat. This skill is the living record of his preferences: update it every time he gives feedback, picks, skips, or buys, and date each change.

## The artifact

- Name: **Saitec** (Sai, 19 Dec 2026: "Don't call it holydrip. Just call it Saitec so that the whole store is built around me."). Slug stays `daily-wardrobe`.
- It is a store assembled for one person. Four tabs: **Today** (the 3 drops), **Store** (every piece, searchable), **You** (sizes, colours, missing pieces, shot library, pins), **Bag** (shortlist + TasteLab round).
- Today opens with **three loud drop tiles** (tilted photo tiles, wiggling emoji; the active one grows and shows price and % off).
- Each drop is then **an immersive story on top, a product page underneath** (Sai, 19 Dec 2026; PDP reference: holydrip.club product pages).
  - Story: full-width 9:16 photo of Sai, never cropped, story bars that fill and advance on their own, tap right/left for next/previous, hold to pause, swipe sideways for the next drop.
  - Product page: a glass buy card that overlaps the photo (name, 😍 🤔 👎, big price, Add all), a row of fact tiles, the pieces, then folds: "💡 Why it's a good buy" (open), "🏆 How it ranks" (only when `compare` is supplied), "🏷️ Price breakdown".
- **Every product is shown on Sai** (Sai, 19 Dec 2026: "all the products should be visualized on the person is the goal via muse"). For each item render him wearing that piece and set `onYou` to the image path (9:16 or 3:4, the piece clearly visible). Until an item has its own render the engine crops the look's studio shot to the piece (top, legs or feet). The shop photo stays in the corner; tapping it swaps the two.
- `compare` on an outfit is optional: `[{ name, score, note }]`, best first, the way the reference PDP ranks itself against Uniqlo, Zara and others. Only real, sourced comparisons. Never invent a score.
- Look: white / #f4f4f2, ink #0b0b0c, one accent orange #ff4d00. Bold and big. Fonts: Bricolage Grotesque 800 for display, Geist for text (Sai asked for new fonts on 19 Dec 2026; DM Sans and Playfair are retired). Apple and Instagram are the bar: simple, visual, easy layouts.
- Emoji are part of the language (Sai, 19 Dec 2026): one emoji per label so a screen reads at a glance. 💸 Deals, 🔥 Hot, 🧩 New for you, 👕 👖 👟 categories, 😍 🤔 👎 verdicts. One per label, never a row of them.
- **Few words** (Sai, 19 Dec 2026: cut text 30-50%, "no unnecessary text, eyebrow text and all that"). No eyebrow labels, no subtitles that restate the heading, no instructions. A label is an emoji plus one to three words. If a sentence is needed, it goes in a fold.
- **The "why buy" fold.** Every product sheet has one closed fold, "💡 Why it's a good buy". All justification lives there and nowhere else. Write 2-4 `reasons` per item (short lines, lead with an emoji: price history, fabric, reviews, how it fits his build). The engine adds what it can prove: the cut, the size check, colour fit against his palette, a warning if he owns something close, and the look it completes. Each look sheet has the same fold, "💡 Why this look".
- **Liquid glass** on every floating surface: top bar, tab bar, chips over photos, sheets, toast, search, filters. Glass = translucent solid fill + backdrop blur + bright top edge. The look card's rail is dark glass over a blurred copy of the photo.
- **Micro-interactions everywhere small**: numbers count up, emoji burst from verdicts, a dot flies to the bag, neighbours shrink while swiping, the colour ring around his portrait changes with each swatch, rows unfold. Short, springy, never in the way. Respect reduced motion.
- Solid colours only. No gradients anywhere, ever (glass is built without them). Letterbox bands are pure black.
- Chat gets one short note when a new edition lands. Nothing else.

## Files (kit v3)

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
- Likeness references: saved photo path in `~/workspace/style-tryon/photo.txt`; character sheet at `~/workspace/projects/daily-wardrobe/character-sheet-v2.png` (from his Google Drive, "SAI, Character Sheet v2"). Every render uses his face. His avatar set also lives in the Sloosh library (names start `sai-`); `skills/render-prompts/SKILL.md` lists each one and its use. The real photo beats the drawn sheets when they disagree.

## Daily edition: three drops

One complete outfit each, fresh daily, no repeats within 7 days unless price or stock changed materially. Slots, in this order:

1. `discounts` 💸 **Deep discounts**: heavily discounted, real sale prices verified on product pages.
2. `drops` 🔥 **Hot right now**: latest releases and trending pieces.
3. `gaps` 🧩 **New for your wardrobe** (changed 19 Dec 2026, replaces the old "Personalized" slot): things he does **not** own that will look great on him. Work from `LIBRARY.gaps`, check against `LIBRARY.wardrobe`, pick from his wear colours, never his avoid colours. Give each item a one-line `why`.

Extra single pieces that are worth seeing but not in a look go in `EDITION.store`, so the Store tab feels like a full shop.

Method: shopping skill. Meta Catalog and browser product search in parallel. Verify price, size (M/S tops, waist 30) and stock on dedicated product pages or catalog variants. Never snippet prices. Skip Amazon and retailers that do not support AI agents. Filter suspicious ultra-cheap and grey-market listings. Outfit total inside budget.

## Images, every edition

10 images of Sai per day, his face, Zara-grade. Per outfit: editorial, studio, real-life + macro. Plus one portrait.

**Before writing any render prompt, read `skills/render-prompts/SKILL.md`.** It holds the reference order for his avatar set, the model choices, the prompt shape, the banned words, the video rules and the checks every render must pass (Sai, 19 Dec 2026: renders "need to look far more realistic, mapped against my avatars"). Save the prompts that shipped to `prompts/log/YYYY-MM-DD.md`.

- **Rotate the scene, the light and the conditions** (Sai, 19 Dec 2026: "different backgrounds, lightings, conditions"). Pick from `LIBRARY.scenes`, least recently used first, set `lastUsed` and `sample`. Add new scenes freely: rooftop golden hour, wet street at night, metro platform, desert road. Never repeat yesterday's scene or pose for the same slot.
- Put the scene on each outfit: `scenes: { editorial, studio, realLife }` as "Place, light". The app shows it under the photo.
- True vertical 9:16 (1152x2048), full body with headroom, subject about 70 percent of frame height. Never crop-zoom. Faces and feet never cut. Bands pure black.
- Real product photos are the truth. Download each to `images/products/` and point `img` at the local file. Blocked image: screenshot the product page and use that. Never a placeholder.
- Renders are previews, not fit promises. One short video of the strongest outfit when generation works: set `video` on that outfit and it plays first.

## The opening film (splash)

Sai, 19 Dec 2026: "Start every day with a splash screen, then go into the experience", "a video like this for every space and every day", "it zooms into my personal wardrobe to give some possibilities from there". References: Petal Pour Hero and Stone House Scroll Hero on 21st.dev.

- Every edition has one opening film: `splash: { video, poster, title }`. 9:16, 6 to 8 seconds, no sound, under 6 MB.
- The story is always the same shape: start wide on his own wardrobe (the pieces in `LIBRARY.wardrobe`, on a rail or shelf), push in, and arrive on him wearing today's strongest look. One continuous move. No cuts.
- The reader scrubs it by scrolling, so encode it to seek smoothly: `ffmpeg -i in.mp4 -an -vf scale=720:1280 -g 2 -crf 26 -movflags +faststart images/splash.mp4`.
- `title` is two or three words, under 22 characters. `poster` is the first frame as webp.
- Each drop also gets its own 5 second clip (`video` on the outfit), from that drop's approved still.
- How to prompt both: `skills/render-prompts/SKILL.md`, section 8. No film that fails the checks ships; the store falls back to the three looks on its own.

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
- 2026-12-19: Sai: renders must look far more realistic and match his avatars. New skill file `skills/render-prompts/SKILL.md`, written from the Sloosh guides and model list. Prompts are logged per day in `prompts/log/`.
- 2026-12-19: Sai: every day opens on a splash film that zooms into his wardrobe and lands on today's look; every drop gets a clip too. New field `splash`. Engine falls back to a tap-through story of the three looks when there is no film.
