# Saitec: who Sai is

Sai's taste, sizes and rules for his daily store. Muse reads it every run; the procedure is `MUSE.md`. When Sai states a preference, add a dated line to the log at the bottom. The log is newest last; a newer line wins.

## Sai

- Build: medium, 172 cm and 60 kg (5'7" to 5'8"). Drawn a little fuller than slim, never thin.
- No smile and no teeth in any photo or video. Mouth closed.
- Men's fashion. Tops M (S also fits). Waist 30. Shoes UK 9 (9 to 9.5; say the size system you used).
- Budget per complete look: about AED 225 at most (₹5,000 in India); every country's ceiling is `budget` in `web/src/places.js`. Cheaper is welcome.
- City follows his phone: shop the country he opened the store in, in its currency, from retailers that deliver to his city (`feedback.context`). Dubai: UAE retailers in AED. Bangalore: Indian retailers in INR.
- His notes (`feedback.notes`, left by shaking his phone) beat everything here for the day they are about.
- Owns: black crew-neck tees, dark slim jeans, white sneakers, round black glasses. `LIBRARY.wardrobe` is the list; add what he buys.
- Colours (Drip style profile, 19 Dec): Deep Winter, neutral leaning cool, high contrast. Wear navy, white, charcoal, cobalt, clear green. Avoid peach, coral, tan. Frames round or aviator, never oversized.
- Face: every render uses his face (`skills/render-prompts/SKILL.md`, "Sai's avatar set").

## The three looks, every day

One complete outfit each, no repeat within 7 days unless the price or stock changed a lot.

1. `discounts`: heavily discounted. Real sale prices from the product page.
2. `drops`: just released or trending.
3. `gaps`: something he does **not** own that suits him. Start from `LIBRARY.gaps`, check `LIBRARY.wardrobe`, only his wear colours.

Shopping: Meta Catalog and browser product search in parallel. Verify price, size and stock on the product page itself, never from a search snippet. Skip Amazon and retailers that block agents. Skip suspiciously cheap or grey-market listings.

## The photos

Zara-grade realism of Sai in the real outfit: different places, light and conditions every day (rotate `LIBRARY.scenes`, least recently used first, set `lastUsed`). Never the same place or pose two days running for the same slot. The method is `skills/render-prompts/SKILL.md`. What Zara's men's New In actually looks like (21 Dec 2026) is in `docs/zara-study.md`.

Optional, when Pinterest loads: save the best five pins for his colours and gaps to `images/pins/` and `LIBRARY.pins`, keep the best 60, and use the top ones as pose and framing references.

## Rules

- Nothing is bought without his "Yes, buy it" on that exact order. If anything moved, stop and ask.
- One short message per day. No reactions, no extra messages.
- What he crosses out (`skipped`) missed; what he buys hit. Note both in the log with counts.

## Log

Older history (19 to 21 Dec, including retired designs): `docs/history.md`.

- 2026-12-25: Sai: simple again. The store opens straight on the three looks: no greeting screens, shopping animation or film, no paper textures, no 3D. Big photos, flat colour, one line per look. Do not render a daily film any more.
- 2026-12-24: Checked against the ui-ux-pro-max rules (docs/ui-ux-audit.md): every tap target is 44 px, no words under 16 px, no emoji on the page (the page drops any that Muse writes in a `why`; write words only), photos swipe again and their dots tap, Tell Muse keeps a draft and says when it's empty.
- 2026-12-23 (night): Everything of Sai must feel shot on an iPhone, with real skin. New references made from his own iPhone photo (`skills/render-prompts/SKILL.md`, section 3).
- 2026-12-23 (evening): Sai: "Keep me a tad bit fatter", a more subtle smile, and a Patagonia-style navy jacket. New body reference, new sheets. The jacket stays out of the looks, where it would hide the clothes.
- 2026-12-23: Sai: "Keep me not this thin, I'm a little bit more medium sized." 172 cm, 60 kg. No smiling in the videos: the teeth come out wrong. Both are now fixed lines the check enforces.
- 2026-12-23: The film must look like a clip off a friend's phone, never an ad. It starts from the real-life photo (`skills/render-prompts/SKILL.md`, "The film").
- 2026-12-23: Every photo crops towards Sai's face (data/faces.js), never cutting his head. The papers are Meta's blues: Meta blue #0064E0, sky, periwinkle, navy, on cool paper.
- 2026-12-23: Saitec wears the ShopOS design system (2027 Paper, from the ShopOS warehouse): flat paper colours per screen, Wiggle Wiggle lines that fill the width and boil, Brightons, torn edges, photos printed on paper, black slip buttons, the hen in a trolley as Muse. Every word 4.5:1 or better in light and dark.
- 2026-12-21: The store opens on its own every time: "Morning, Sai.", "Muse went shopping.", "Here's how today looks.", then the day's video, then the three looks. Nothing is ever asked; the city comes from his phone's timezone. Marks are pastel (butter #FBF1B3, mint #C6EDCF), the type boils softly.
- 2026-12-21: Simpler for Muse and for Sai: a card opens its look directly (no separate story screen), the look's photos swipe, the edition has one `photos` list per look and one `why` per piece, the video sits at the top of the edition, and Muse answers an order with `muse.status`.
