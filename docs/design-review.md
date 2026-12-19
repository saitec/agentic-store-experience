# Saitec v4: design review

Refactor of the whole experience to the [owl-listener designer skills](https://github.com/owl-listener/designer-skills), 19 Dec 2026. Goal from Sai: onboarding, then press and hold, then three beautiful cards, tap one for the product page, and on from there. Ridiculously simple and delightful, 9 out of 10 on delight, simplicity and ease.

![State machine](diagrams/state-machine.svg)

## What changed from v3

| v3 | v4 |
|---|---|
| Four tabs: Today, Store, You, Bag | No tabs. One path, one screen at a time |
| Splash film, then a scroll home with news, filters, palette | Hold screen, then three cards |
| Several buttons per look | One primary action per screen, at the bottom |
| Feedback spread over the bag page | 😍 🤔 👎 on each look, "How was today?" in the bag |
| Ended on the bag (an admin screen) | Ends on Done: confetti and a summary |
| Missing photo = empty box | Fallback chain, then the emoji on ink |

## Skills applied

| Skill | Where |
|---|---|
| state-machine, map-states | Six states plus Cooking, no dead ends, every state has a back or a forward. Hash routes, so browser back works |
| onboarding-design | Three screens, skippable, orient not educate. The aha (the deck) is screen 2. Shown once |
| gesture-patterns, micro-interaction-spec | Hold 0.7 s, whole screen is the target, ring shows progress, early release springs back with a hint, Enter or Space opens at once |
| interfaces-that-feel | Felt state "opening a sealed envelope": the photo pushes in and darkens as you hold, then a white flash and the cards are dealt |
| hicks-law, von-restorff-effect | Three choices only. The orange badge sits on the deal card and nowhere else |
| fitts-law | 44 px minimum targets, primary action full width in the thumb zone |
| serial-position-effect, peak-end-rule | Deals first, "New for you" last. The peak is the deal-in, the end is Done |
| feedback-patterns | Every tap answers: haptic, pop, bag count bump, toast. Undo instead of "Are you sure?" |
| animation-principles, doherty-threshold | Ease-out in, ease-in out, 30-110 ms stagger, all under 700 ms, nothing blocks input. Reduced motion keeps the states and drops the travel |
| loading-states, error-handling-ux | Never blank: emoji under every photo, broken story frames are skipped, Cooking when the edition is missing |
| ux-writing | Verbs on buttons ("Add the look", "Send to Muse"), one line per screen, no eyebrows |
| typography-scale, spacing-system, visual-hierarchy | Five sizes (13, 16, 22, 34, 60), 8 px spacing, one primary per view |

## Heuristic pass (Nielsen, severity 0-4)

| Heuristic | Finding | Severity |
|---|---|---|
| Visibility of status | Ring progress, bag count, story bars, toasts | 0 |
| User control | Skip, back, Escape, undo on every remove | 0 |
| Consistency | Same bar, same bottom action on every screen | 0 |
| Error prevention | Nothing is bought; Shop links open the retailer | 0 |
| Recognition over recall | Emoji plus a word on every choice | 0 |
| Flexibility | Keyboard: arrows on cards and stories, Enter to open | 0 |
| Minimal design | v3 pages (store, filters, news, palette) removed | 0 |
| Error recovery | Missing images fall back; check.mjs flags them | 1 (today's slot 3 has no renders yet) |
| Help | Not needed beyond onboarding | 0 |

## Score

| | Score | Why not 10 |
|---|---|---|
| Simplicity | 9 | Three cards, one action per screen. The bag still has two jobs (shop links and the day's rating) |
| Ease | 9 | Works one-handed, keyboard and reduced motion tested at 320, 390, 430 and 1280 wide |
| Delight | 9 with full renders, 8 today | The hold, the deal-in and the confetti land. Today's "New for you" card shows an emoji instead of Sai because its renders are missing |

Not yet checked: a real phone (haptics, safe areas, Safari backdrop blur), and a real `splash.video` behind the Hold screen.
