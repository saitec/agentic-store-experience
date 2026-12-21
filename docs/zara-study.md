# Zara men's New In: what it actually does (21 Dec 2026)

Looked at on 21 Dec 2026 in a normal Chrome window on Sai's Mac (Zara blocks cloud machines):

- the UAE store's men's New In page, phone size: zara.com/ae/en/man-new-in-l711.html;
- the same page in India's store, desktop size: zara.com/in/en/man-new-in-l711.html;
- four UAE product pages: compact zip cardigan, regular fit wool effect jacket, straight-leg jeans, faux suede overshirt.

Only notes live here. Zara's photos stay on Zara: never copy them into this repo or use one as a render reference.

## The photos

**One set for every product.**

- Background: a warm off-white plaster wall, with a pale grey concrete floor showing in full-length shots.
- Distance: the model stands a step in front of the wall.
- Light: one large soft light from the side, a little high, so his shadow falls soft-edged on the wall beside him.
- No props in the set, no colour in the light, no location.

**The same sequence for every product.** Each product page has 5 or 6 photos, all 2:3 (720×1080 to 835×1252):

1. Full length, front, standing still against the wall, feet on the floor, eyes to camera, neutral face.
2. Knee up, front, one hand in a pocket, eyes to camera.
3. Back view, same framing as 2.
4. Side profile, full length. Or he leans on the wall or looks down at something he is holding.
5. Close crop on the fabric: collar, zip, rib knit. Often arms crossed, face turned away or in profile.
6. Sometimes the garment alone, flat on white with a soft shadow.

For bottoms, photos 2, 3 and 5 crop waist-down instead.

**Styling.**

- A full outfit, in two or three muted colours: chocolate, charcoal, oyster-white, navy, taupe grey.
- One small accent: a patterned knit held over the arm, a blue shirt collar under a dark knit, a pink tee under a black jacket.
- Hands are always busy: in a pocket, holding the knit or a tote, arms crossed.

**The campaign images at the top of New In.**

- They use the same wall, but with harder side light and a sharp shadow.
- The model leans on the wall, sits on the floor, or walks with a scarf blurring.
- Tight crops on a face and collar sit next to full-length shots.
- Movement comes from one moving thing (the scarf), not from the pose.

## The catalogue

- **Names:** caps, plain and functional, with the fit first. Examples: "REGULAR FIT WOOL EFFECT JACKET", "COTTON-LYOCELL BAGGY FIT JEANS", "WAFFLE-KNIT HENLEY T-SHIRT". Collaborations name the partner: "AARON LEVINE X ZARA STRAIGHT-LEG JEANS".
- **Colours:** named, not described: CHOCOLATE, TAUPE GREY, OYSTER-WHITE, GREY MARL, INTENSE RED, DARK MINK.
- **Descriptions:** 2 to 4 factual sentences on fit, collar, sleeve, pockets and fastening. Example: "Regular fit cardigan. High neck and long sleeve. Ribbed trims. Two-way front zip fastening."
- **Model height:** given above the description ("Model height: 188 cm"). Composition comes after it ("70% polyester, 18% acrylic, 12% viscose").
- **Prices** are written "279.00 AED".
  - The UAE New In page showed 54 items (a few products appear twice), from AED 75 (a t-shirt) to AED 1,149 (a leather travel bag).
  - 44 of the 54 were AED 179 to 349, and the middle price was AED 249.
  - One Zara jacket costs more than Sai's whole-look budget (AED 225). So Zara is the reference for the photos, rarely the shop.
- **The phone grid:** 2 across. Each tile shows a photo, the name, the price, colour swatches and a "+" to add.
  - The page opens on two tabs, COLLECTION and EDITORIAL, then a few full-width campaign images, then the grid.
- **Product page:**
  - One big photo, then the name, the price and ADD.
  - Below that, "COMPLETE YOUR LOOK": 5 pieces from the same shoot.
  - Then measurements, composition, store stock and returns, each behind a click.
- **Country:** Zara saw a UAE connection on the India store and asked, in a box over the page, whether to switch store. Saitec doesn't ask: it reads the phone and says where it shopped.

## What Saitec takes from this

1. **The studio photo is Zara's photo 1.** Same wall, floor and side light, full length, eyes to camera allowed, neutral face. The template in `tools/renders.mjs` now says so.
2. **Close crops are a shot type, not a mistake.** The `onYou` crops (`skills/render-prompts/SKILL.md`, section 7) play the role of Zara's photo 5.
3. **Two or three muted colours plus one accent** in every look's styling and in every editorial palette line.
4. **Something in his hands:** a folded knit, a tote, a phone. Never empty hanging hands.
5. **Movement from one thing.** A scarf, a door, a passing scooter, never a pose. This is the same idea as the realism guide's "let the location finish the thought".

## What Saitec does not take

- **2:3 photos.** Saitec stays 9:16 because it fills a phone screen.
- **The empty set for every shot.** The editorial and real-life photos stay in real places in Sai's city. Only the studio photo uses Zara's wall.
- **Eyes to camera in every front shot.** Only the studio photo and the portrait allow it.
- **Zara's product names in Saitec's piece cards.** A piece keeps the retailer's real product name.
