# Saitec against ui-ux-pro-max (24 Dec 2026)

The rules come from [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill): `SKILL.md`, `references/quick-reference.md` (about 140 rules in 10 groups) and the pre-delivery checklist in `references/pro-rules.md`. Rule names below are the skill's own (`touch-target-size`, `focus-states` and so on). Every "before" number was measured in Chromium at 375 × 812, not read from the code.

## What the skill's search suggested, and what we kept

`search.py "personal fashion e-commerce mobile playful editorial" --design-system` suggested Brutalism, emerald `#059669` with orange `#EA580C`, Playfair Display with Inter, and "no smooth transitions". None of that was used: Sai chose ShopOS paper and Meta's blues, and the brand rules win over a generic palette. The skill agrees on its own terms: `style-match` and `consistency` say to keep one style across every screen, and its anti-patterns ("flat design without depth", "text-heavy pages") are already avoided by the torn paper, prints and one big line per screen. What applies is the rules: contrast, targets, focus, motion and forms.

## Screen by screen

| Screen | Rule | Before | After |
|---|---|---|---|
| Every screen | `horizontal-scroll` / no-scroll promise | The bare page scrolled 16 px (the browser's 8 px body margin) | No margin; 0 px of scroll on Today, a look, the receipt and Tell |
| Every screen | `safe-area-awareness` | `viewport-fit=cover` with no insets: on a notched phone the bar could sit under the notch | The bar, the film's progress line and Skip, the footers and the Tell sheet keep clear of `env(safe-area-inset-*)` |
| Every screen | `tap-delay`, `hover-vs-tap` | Hover lifts also fired on touch (a lifted card stuck after a tap) | `touch-action: manipulation`; hover lifts only where there is a mouse (`@media (hover: hover)`) |
| Every screen | `color-semantic` | 20 raw hex colours inside component rules | Semantic tokens (`--slip`, `--on-slip`, `--btn`, `--on-btn`, `--print`, `--stamp`, …) with a 4 px spacing scale, three word sizes, motion and elevation tokens; dark mode swaps tokens, not rules |
| Bar | `touch-target-size` (44 px) | Wordmark 34 px tall, Lights off 40, Tell Muse 38, the way back 40 | All 44 px |
| Opening | `keyboard-nav`, `escape-routes` | Only a tap moved on; no key did | Escape skips the opening, the right arrow moves on a beat |
| Today | `readable-font-size` (16 px) | The old price was 14.4 px, the footer 15 px | 16 px; the old price is read aloud as "was 322", not just shown struck through (`color-not-only`) |
| Today | `stagger-sequence`, `press-feedback` | Cards appeared all at once; no press response on touch | Cards drop in 70 ms apart on a spring; a pressed card sinks to 98% |
| Today | `number-tabular` | Prices in proportional figures | Tabular figures on every price and total |
| A look | **bug** | Swiping the photos never worked: `.print .swipe { display: block }` outranked the row, so the 3 photos stacked and only the first showed (scroll width 276 of 276 px) | The row is back (827 of 276 px, 3 photos) |
| A look | `swipe-clarity`, `gesture-alternative` | 9 px dots, hidden from screen readers, not tappable | 44 px dot buttons ("Photo 2 of 3", `aria-current`) that scroll to their photo; photos 2 and 3 load lazily |
| A look | `touch-target-size` | The leave-out box 32 px; piece links 19 px tall | Box 44 px (the 30 px square drawn inside it), links 44 px tall; the tick pops in |
| A look | `no-emoji-icons` | Muse's `why` lines showed 💸 and 👟 | The page drops emoji from every `why`; Muse is told to write words only |
| A look | `contextual-live-badge-updates` | The total changed silently | The total is a polite live region; it bumps when a piece goes out or back |
| A look | `stagger-sequence` | Rows appeared at once | Pieces settle in 50 ms apart |
| Receipt | `success-feedback` | "Sent to Muse." only | A blue SENT (or PAID) rubber stamp lands beside the status; the status is a `role="status"` |
| Receipt | `error-feedback` | "Copy for Muse" failed silently where the clipboard is blocked | Says "Can't copy here" |
| Tell Muse | `input-labels` | The box had only a placeholder and an `aria-label` | A visible label: "What should change? Muse reads it on its next run." |
| Tell Muse | `submit-not-pre-disabled`, `error-placement` | Send was greyed out until something was typed | Send stays live; an empty send says "Write a line first, or tap Talk." under the box, linked with `aria-describedby` and `aria-invalid` |
| Tell Muse | `dialog-focus` | Focus could Tab out to the page behind; closing lost focus | Tab stays inside, Escape closes, focus goes back to the button that opened it |
| Tell Muse | `form-autosave` | Closing by mistake lost the note | The draft is kept for the session until it is sent |
| Tell Muse | `modal-motion` | Faded in | Rises from the bottom on a phone; pops from the bar's corner on a laptop; overlay fades out faster than the sheet comes in |
| Tell Muse, dark | `state-clarity` | On the pale card, "Send it" turned pale and looked weaker than "Talk" | Pale cards keep the daytime buttons in the dark |
| Moving between screens | `navigation-direction`, `focus-on-route-change` | Every screen faded the same way; focus stayed on the old link | Going deeper slides in from the right, going back from the left; focus lands on the new screen's headline |
| Everywhere | `reduced-motion` | Covered | Still covered, including every new animation |

## Measured after

- Tap targets under 44 px: 0 on Today, a look, the receipt and Tell (was 3, 9, 3 and 4).
- Words under 16 px: 0 (was 8 places).
- Emoji on the page: 0 (was 3 lines).
- Vertical scroll at 375 × 812: 0 px on every screen (was 16 px).
- `tools/readable.mjs`: 1,120 elements at 4.5:1 or better, lights on and off, in a dark host and on the bare page.
- Keyboard walk (Playwright): Escape skips the opening; focus lands on "55% off."; a dot moves to photo 2; Tell opens on its text box, Tab cycles Talk → Send it → Close → the box, Escape returns focus to Tell Muse and keeps the draft.

## Not done, on purpose or not yet

- A phone held sideways (844 × 390) still scrolls: each screen is built one phone tall in portrait. It reads and works; it just scrolls (`orientation-support` asks for readable and operable, which it is).
- No haptics: the web gives `navigator.vibrate` on Android only, and none on iPhone.
- Not checked on a real phone, in Safari, or inside Muse's space.
