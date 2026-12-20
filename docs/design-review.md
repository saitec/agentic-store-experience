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
