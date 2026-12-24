# Saitec: design notes

## 24 Dec: checked against ui-ux-pro-max

Sai: "Map the entire UI UX against this skill file. Make improvements on every single part of the user interface so that we are having something stunning." The skill (nextlevelbuilder/ui-ux-pro-max-skill) gives about 140 rules in 10 groups, plus a design-system search. The screen-by-screen map, with what was measured and what changed, is in [`ui-ux-audit.md`](ui-ux-audit.md). In short: 44 px targets everywhere (9 were smaller), no words under 16 px (8 places were 14 to 15 px), the emoji Muse writes in a piece's `why` are dropped by the page, and swiping a look's photos works again: a CSS rule had stacked them so only the first ever showed. Kept on purpose, against the skill's search: its suggested emerald and orange palette, Playfair and Inter, and "Brutalism, no transitions". Sai chose ShopOS paper and Meta's blues; the skill's own rules (contrast, targets, motion, focus) are the part that applies.

## 23 Dec, later: Meta's blues, and crops that keep his face

Sai: "Whenever the images are in the wrong aspect ratio, you're not cropping it to my face. Whenever they get recropped, they should always go towards my face." And: Muse is the core experience, so stick to Meta's base colours, more blues.

- **Face.** `tools/faces.py` runs OpenCV's YuNet face detector on every photo and writes `data/faces.js`: the middle of the face in percent, and the file's size. It found a face in all 15 photos with a person in them (9 of Sai, 6 shop photos with a model). The page (`Pic` in `web/src/ui.tsx`) starts from the centred crop and moves it only as far as it takes to bring the face inside 14% to 60% down and 30% to 70% across the frame, again whenever the frame changes size. Before: two of the three Today cards on a laptop cut his head off. After: all three show his face, and a look's 4:5 photo still keeps his shoes. The space shell rewrites the face map's keys with the image paths; `check.mjs` warns when a photo of Sai has no face point or changed since.
- **Blues.** Meta blue `#0064E0` (Meta's published primary; Muse's own app palette is not published) for the opening, the empty page and the first look, with white words (5.4:1). Sky `#A8D1FF`, periwinkle `#C5CBFF`, a pale mist for the card wall, navy `#0B2A5B` for the receipt, cool paper `#F5F8FC`, Meta's ink `#1C2B33` for words and buttons. Dark: deep blues with pale blue-white words. Tags on the shopping beat are blue slips. ShopOS still gives the paper, type, rips, slips and labels.
- **Two bugs the test caught.** A base rule (`#app :where(a)`) outranked a card's own colour, so the blue card's words were ink on blue (2.7:1); it now weighs nothing. The bar on a blue page looked white on blue but sat outside the page; the bar and the page now sit on one sheet of the page's colour.
- **Checked.** `readable.mjs`, both hosts, lights on and off: 1,024 elements pass. Screens at 390 and 1100 to 1440 wide, light and dark, with and without the face points.

## 23 Dec: the ShopOS design system

Sai: "Go through the GitHub repository as well as the ShopOS warehouse. Refactor this whole thing using that." Then: "Use the Sloosh MCP, go to my warehouse, and retrieve the ShopOS design system."

The ShopOS warehouse holds the ShopOS Design System folder (2027 Paper 1.0: AGENTS.md, DESIGN.md, the brand rules, the check before you show it, seven guides, tokens.css, fonts, paper scans, cutouts); `saitec/shopos-wild` holds the same files and the ShopOS site. Saitec now follows it:

- **One flat paper per screen, neighbours differ.** Opening yellow, Muse shopping sky, the film black, Today paper torn into a beige card wall (lilac, green, pink looks), each look on its own card's colour, the receipt orange. Dark uses the system's dark palette; slips and labels stay pale with black words.
- **Type.** Wiggle Wiggle capitals, each line measured in the browser once the font is in and sized to fill its width (`Fit` in `web/src/ui.tsx`, the system's `--em` rule, done live so names and cities fit too). Boiling is the font's own three drawings (`ss01`, `ss02`), not a filter. Everything else is Brightons, never under 15 px.
- **Parts from the system.** Paper-slip buttons (black, or pale for the second), slips for asides, a torn strip under the stressed word ("SHOPPING."), scanned torn edges between papers, photos printed on white paper, a printed label for the pieces and the receipt, the highlighter for the step under way. Muse is the system's hen in a shopping trolley. Tell Muse is a postbox: one box, one button.
- **Dropped.** The Sloosh look (Outfit, yellow keycaps, agent cards, icons, emoji in headings), Tailwind, the stageshow kit, the SVG boil filter. The ShopOS rules ask for no icons on buttons and no emoji in Wiggle.
- **Checked.** `tools/readable.mjs` now runs lights on and off and asks 4.5:1 (3:1 only for letters 24 px and up): 1,024 elements on 56 screens pass inside the dark host. Screens looked at at 390, 360, 320 and 1440 wide, light and dark, plus the opening with motion on (no console errors).
- **Weight.** `app.css` is 283 KB (201 KB gzip): the two fonts, the cotton texture (re-encoded from 149 KB to 45 KB), one rip and one strip. `app.js` 291 KB with the hen.
- **Open.** The ShopOS notes say the Wiggle Wiggle and Brightons web licences and the torn-edge pack licence are not confirmed yet. The live tear shader and the scroll-driven motion of the ShopOS site are not used: every Saitec screen is one phone tall and does not scroll.

## 21 Dec, night: readable in Muse's space

Sai, with two screenshots from Muse: "The way the text loads in Muse is still not good. Look at all the contrast issues when Muse is pulling the code."

- **Why the text went pale.** In Muse the store runs inside Muse's own space app. Its theme set pale text (about #e6edf7) on the wrapper around `#app`, and the shell paints the page white. Nearly all the store's text took its colour from that wrapper: 59 of 61 text elements measured 1.2:1. Borders stayed black because they name their colour.
- **Fix 1: the store owns its colours.** `#app` sets its own colour variables, text colour, background, font and `color-scheme: light only` (`web/src/theme.css`), so nothing an ancestor sets reaches it.
- **Fix 2: no CSS layers.** Tailwind puts every class in a cascade layer, and any plain host rule (`button { color: inherit }`) beats every layered rule. That turned "Buy it" black on black. The build now unwraps the layers in `app.css` (`web/vite.config.ts`). Layer order is kept by file order, and 15 of 16 screenshots matched pixel for pixel. The 16th differed only in a 50 px thumbnail that loads at its own pace.
- **Fix 3: nothing past the edge.** On a 390 px phone the ↗ buttons ended at 411 px, and "UNIFORM." lost its M. The page clips sideways overflow, so the old 0 px overflow measure never saw it.
  - The phone grids now have a column the width of the screen.
  - Muse's headline words size to fit their column, in pure CSS: the longest word × 0.6 em per letter. Real words measure 0.48 to 0.56 em per letter.
- **The test.** `tools/readable.mjs` loads the store inside a stand-in dark host. It opens every screen at 390, 360 and 320 px and on desktop, and fails on text under 3:1 or any letter or button past the edge.
  - The old build: fails (pale text in the dark host; 39 elements cut off even on the bare page).
  - Now: 644 elements, all pass.

## 21 Dec, evening: one screen each, Muse shopping, shake to tell, anywhere

Sai: "Remove that 'that's it' part. The whole website can be seen without scrolling. The opening with a slight boiled text. Show a mock UI (stageshow) of Muse going shopping: the best deals, the best fits, the best drops, tailor-made for you. Shake your phone to record feedback. Check the location wherever I open it from: San Francisco, Dubai."

- **Nothing scrolls.** Today, a look and the receipt are each exactly one phone screen (390 × 844 and 375 × 667 measured: scroll height = window height, 0 px sideways). Today is three rows on a phone, three columns on a laptop. "That's it. New looks tomorrow." is gone; the footnote is one line.
- **The boil.** The greeting never boiled: its stick-in animation, set inline, replaced the boil class on the same element. The stick-in now sits on a wrapper. All three lines boil, softly (two drawings, 1.6 s, offset per line).
- **Muse shopping** (`web/src/Shop.tsx`, on a trimmed copy of the stageshow kit in `web/src/kit/`): a small browser of today's real pieces. The cursor picks the deepest markdown (old price struck), a piece in his size (size ticked), the newest drop (NEW), and each flies into "For Sai". Headlines: Best deals. Best fits. Best drops. Made for you. About 8 s; reduced motion shows the last frame.
- **Tell Muse.** Shake the phone (two jolts in 0.8 s) or tap "Tell Muse" in the bar: a note sheet, type or talk (the browser's speech recognition where there is one). Saved as `notes` in `feedback/<date>`; MUSE.md step 2 has Muse read them first.
- **Anywhere.** `web/src/places.js` holds 15 countries (currency, budget) and 25 cities. The clock gives a city or a region ("the West Coast"); if the browser shares the phone's position, the nearest city within 120 km ("San Francisco"). Muse's tools read the same table: `new-day.mjs US --tz America/Los_Angeles`, and the check's currencies and budgets.

## 21 Dec, later: simpler for Sai, and for Muse

Sai: "Remove any unnecessary eyebrow text, poor user flows, make it optimized for mobile, and make it so Muse can get it right every time."

Measured at 390 × 844, same data, before → after (Playwright, `walk.js`):

| | Before | After |
|---|---|---|
| Where the first look starts on Today | 501 px down | 88 px down |
| Taps from Today to an approved order | 4 (card, See the pieces, Buy it, Yes) | 3 (card, Buy it, Yes) |
| Words on Today / a look / the receipt | 98 / 125 / 79 | 73 / 96 / 64 |
| Sideways scroll at 320 px, console errors | none | none |

- **Today** starts on the cards. The opening already said "Here's how today looks.", so the repeated headline, the taped portrait, "Three looks. All on you." and the "Look 1" pills are gone. The footnote moved to the bottom. Tapping "Saitec" replays the opening.
- **No story screen.** A card opens its look; the look's photos swipe (native scroll-snap) at the full 9:16, so head and shoes stay in. The opening is the one full-screen moment.
- **A look** lost its eyebrow ("look 1 of 3 · name") and "The pieces" heading; one small line says "tap a piece to leave it out".
- **The receipt** shows three honest boxes (recheck, pay, deliver) driven by Muse's reply (`muse.status`), instead of five steps that ticked themselves locally before Muse did anything.
- **For Muse:** one shape (`looks`, `photos`, `pieces`, one `why`, the film at the top), no `total` to get wrong, one command that reports everything left (`check.mjs`), instructions cut from about 75 KB to about 30 KB with the retired designs moved to `docs/history.md`, and the space shell in the repo is now the real host shell instead of the old onboarding.

## 21 Dec: v6, the zine

Sai, 21 Dec 2026: "Make the UX UI simpler, dead easy and fun, like zagre. Remove the taps to onboard. Start the experience well."

![State machine](diagrams/state-machine.svg)

## What changed from v5

| v5 | v6 |
|---|---|
| Setup on the first visit: Muse reading context, then two questions | No setup. The first open saves city (timezone), market and sizes (library) without a tap. It reads the timezone again on every open (travel follows him). No picker, no location prompt |
| "Three looks for today" in a serif, then cards on accent fills | The opening: "Morning, Sai." boiling, his portrait taped on and jiggling, "Muse went shopping*", "Three looks. All on you." in highlighter, a footnote with where and when prices were checked |
| Card: emoji label, name, price chips | Card: taped paper, one big word in subtitle bars ("55% off.", "Just dropped.", "So you."), a paper price tag with the old price struck in red, the pieces as clippings hanging off the edge |
| A switch per piece, a "Why it's a good buy" fold | Tap a piece to cross it out: a red X scribbles over it and its price is struck. The first reason shows in highlighter, no fold |
| TaskRowsPlan checklist, "Approve and send" | A torn receipt: pieces, total in highlighter, Muse's five steps as hand-drawn boxes that tick themselves. One "Yes, buy it", then a green SENT stamp slaps down |
| Elsewhere screen with a question | A yellow torn note on Today: "You're in Bangalore." and "Muse shops Bangalore tomorrow". No button: `reshop` is saved by itself |
| Notion palette, Inter, Source Serif, Beautiful UI components | White and black, Wiggle Wiggle Bold (OFL, inlined in app.css), Helvetica and Courier for small print, four mark colours. The kit is `web/src/zine.tsx`, about 150 lines |

v5 asked two setup questions before the first look. v6 shows the looks on open; from there an order is four taps: a card, See the pieces, Buy it, Yes, buy it.

## The opening (added 21 Dec, later)

Sai: "Always start with boiled text. Then play a video. Then show the three outfits." Every fresh open, no taps: white screen, "Morning, Sai." boiling, "Muse went shopping.", "Here's how today looks." in highlighter, each line sticking down 0.75 s apart (3.6 s); then the day's video full screen with a story bar, ending into Today; then the cards stick down. Skip or a tap moves on early. No video, or "reduce motion": each look's editorial photo for 1.5 s. Going back to Today does not replay it; "play the opening again" does. Tested with no video and with a 4 s test mp4: both end on the three cards, no console errors.

Same day: the highlighter is butter #FBF1B3 and the pill mint #C6EDCF (the neon pair was too contrasty), and the boil runs at one cycle every 1.2 s instead of 0.45 s, with half the portrait wobble.

## The kit (`web/src/zine.tsx`)

- `W`: Wiggle Wiggle Bold caps. `boil` cycles the font's three drawings of every letter (`ss01`, `ss02`) seven times a second. One boiling headline per screen; everything else still.
- `Paper`: white margin, a cut edge (`scissor` snipped corners, `torn` ragged all round, `receipt` torn top and bottom), a tilt, a down-right shadow, optional tape. The edge is a seeded clip-path, so it is the same on every render and works on whatever photo Muse ships: nothing is pre-cut.
- `Scribble`: ring, X, check, box, arrow, underline. Three hand-drawn takes that boil like the type; `draw` strokes it in.
- `Pill` (green callback pill), `Slab` (the one action: tilted black slab with a hard shadow that presses flat).

Motion, all off under "reduce motion": cards and pieces stick down (drop, overshoot, settle) in a stagger; the portrait jiggles; totals pop; the X and ticks draw themselves; the SENT stamp slaps.

## Checked

- 390 x 844, timezone Asia/Dubai, fresh storage: opens on Today with no tap; `context` saved as Dubai, AE, sizes M · 30 · UK 9. Card → story → look → cross out the jeans (total AED 145 → 86) → Buy it → Yes, buy it → SENT; `order` saved with 2 pieces and AED 86; reload keeps it. No console errors, no horizontal overflow.
- Timezone Asia/Kolkata: the same device opened in Dubai, then Bangalore, then Dubai: context follows each time with no tap; in Bangalore Today shows the note and `reshop: "IN"` is saved by itself, `#checkout/1` shows the look page with "Muse shops Bangalore tomorrow"; back in Dubai `reshop` clears and "Buy it" returns. `#setup` opens Today.
- 1280 x 800: three cards in a row, look page two columns.
- `node tools/check.mjs` prints OK (the warnings are about the edition's data).

Not checked: a real iPhone (Safari may not animate the letter boil; the type then just sits still), the live artifact database.

---

# Saitec v5: design notes

Sai, 20 Dec 2026: simpler, less text, Notion style, generative UI built only from [Beautiful UI](https://www.beautifului.dev) components. Onboarding sets the context, three options, full-bleed story, PDP, then Muse runs the checkout in his city.

![State machine](diagrams/state-machine.svg)

## What changed from v4

| v4 | v5 |
|---|---|
| Three intro screens, then a press-and-hold gate every day | One setup on the first visit: Muse shows what it read (city, time, edition, sizes), two questions |
| Orange, black, liquid glass, Bricolage | Notion: warm paper, white hairline cards, one blue action, Inter and a serif |
| 😍 🤔 👎, six tags, a 1-5 slider, a bag, confetti | A switch per piece and one approved checkout. That is the taste signal |
| Bag with Shop ↗ links; the store never bought | Checkout plan Muse runs after one approval of the exact pieces and total |
| Same store wherever Sai is | Timezone picks the city; a mismatch offers "Shop Bangalore tomorrow" and turns checkout off |
| 687 + 330 hand-written lines | 735 hand-written lines; the UI itself is the library's |

## Which component does what

| Screen | Beautiful UI component |
|---|---|
| Setup, Elsewhere | ThinkingState (Muse reading context), ApprovalCard (the questions) |
| Today | Button; photo cards on Notion accent fills |
| Story | Button |
| Look | Switch, ValuePill, EntityChip, ContextCards (the "why" fold), Button |
| Checkout | TaskRowsPlan (approve, then watch Muse run it) |

The library has no image card, carousel or story viewer, so the photo frames are plain `img` with crops set per surface: cards 4:5, story 9:16, PDP 3:4, products 1:1 contained.

Local changes to the library, all marked "Saitec:" in the source: TaskRowsPlan takes steps and labels as props, parks on steps Muse owns, and follows `order.steps` from the database; ApprovalCard hands back typed answers; the processing shimmer pulses opacity instead of sweeping a gradient. Also: spacing classes snapped to the 8px grid, Button sizes 32/40/48 (`xs`/`sm` 32, `md` 40, new `lg` 48), ApprovalCard answer rows 40 tall and its close button optional, the Switch gets an invisible 40px hit area.

## Spacing, targets, motion

Measured in the browser, not read from the code: every padding, margin and gap on every screen at 390 × 844.

| | Before | After |
|---|---|---|
| Spacing off the 4px grid | 2, 5, 6, 9, 10, 14, 26 px on several screens | none |
| Spacing off the 8px grid | many 12 / 20 / 28 px | only the 4px half step inside the city chip |
| Card padding | **0**: the library's helper classes were lost with its stylesheet | 16 px, footers 8/16 |
| Smallest tap target | 14 px (close), 18 px (question arrows), 24 px (answers) | 32 px; answers 40; main actions 48 |

Motion, all off under "reduce motion": each screen fades up 8 px in 280 ms; buttons press to 96%; cards press to 98% and zoom their photo 3% on hover; the total pops when a piece is switched; links fade to blue; "Copy order" answers "Copied ✓"; story bars fill in real time and follow the video's length.

## Daily run safety

- `tools/new-day.mjs AE|IN` writes the day's file with fixed names and TODOs. `tools/check.mjs` fails until every TODO is real, and prints a `FIX:` line for each problem. Tested against a planted price string, two videos, a landscape photo, a filename with a space, a TODO, another city's currency, wrong totals, a hand-edited `app.js` and a syntax error: each is caught with its fix.
- The page reads Muse's file forgivingly: `"27"` and `"AED 27"` become 27, a look with no pieces is dropped, no valid look shows "Still cooking", and a screen that still breaks shows "A loose thread", never a blank page. Tested in the browser with four broken files: no page errors.
- One video a day (`images/today.mp4`) plays on its card and first in its story, then hands over to the photos. Tested with mp4 and webm.

## Checked

- Full walk at 390 x 844 and 1280 x 800, timezone Asia/Dubai: setup → today → story → look → switch a piece off → checkout → approve → reload. No console errors, no horizontal overflow, order saved with the right pieces and total.
- Timezone Asia/Kolkata: setup → Elsewhere → "Show me Dubai anyway" → checkout replaced by "Ask Muse to shop Bangalore", `#checkout` blocked, `reshop: "IN"` saved.

Not checked: the video on iPhone Safari (autoplay muted inline should work), a real phone (Safari safe areas, swipe feel), the database inside the live artifact with Muse writing `order.steps`, Muse actually buying.
