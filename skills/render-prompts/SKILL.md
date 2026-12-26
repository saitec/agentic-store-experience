---
name: render-prompts
description: How Muse makes the day's three photos and the film with Muse Image 2 and Muse Video 2, so Sai looks like Sai, the clothes match the shop and every frame looks like a real moment. Read before every render.
---

# Photos and film

`node muse.mjs prompt photo 1` and `node muse.mjs prompt film` print the finished prompt, the references in order and the settings. Send exactly that. This file is why it is written that way, how to judge the result and what to change when it is wrong. The templates live in `tools/prompts.mjs`.

## The two models

| | Muse Image 2 | Muse Video 2 |
|---|---|---|
| For | one photo per box | one film a day, with its music |
| Size | 9:16, 2K | 9:16, 720p, 10 seconds |
| References | up to 10 images | up to 20 images, 5 videos, 5 sounds |
| Name them | "Image 1", "Image 2" | `@Image1`, `@Image2`, in the order attached |
| Takes | 2 | 1, and one more if it fails |
| Prompt enhancer | off | off |

From Meta's guides for [Muse Image](https://dev.meta.ai/docs/muse-image) and [Muse Video](https://dev.meta.ai/docs/muse-video), checked 26 Dec 2026:

- A video is 4 to 30 seconds, whole seconds. Around 10 is the sweet spot for one take. Split anything over 20.
- A video takes a start image **or** references. Use references: they carry the face and every garment.
- Say who is who the first time they appear: "Sai from @Image1".
- To change one thing in a picture, send the picture and say only what changes. The rest stays.
- Famous people, studio characters and fake endorsements are refused. Rewording does not help: change the idea.

## What every prompt does

1. **Opens with who is filming.** "A photo a friend took on a phone." Not "a realistic photo".
2. **One moment that is already happening, with a cause.** He looks left *because* a door closed. A pose has no cause.
3. **Real light.** Open shade, 5500 K, whites look white. Golden hour and neon tint the skin.
4. **Three named colours or materials.** They hold the picture together.
5. **One garment per reference**, and says what to ignore: "take only the tee, ignore the model".
6. **Counts out loud.** "Exactly three boxes in the whole clip, one blue, one lilac, one yellow, never two of the same colour, from the first frame." Without it the model drew four.
7. **Distance and framing.** "Standing 5 metres back, whole body inside the frame for the whole clip."
8. **Timed beats in the film.** Three beats, the last one without words, ending mid-step.
9. **Quotes every word that may be written**, and says "no text" otherwise. Unquoted text gets invented.

Leave out: stunning, perfect, flawless, hyperrealistic, 8K, masterpiece, cinematic, epic, vibrant. They pull the picture towards the AI look.

## The music

Muse Video 2 writes the music with the picture. The line that works: "Music is the main sound, clear and full from the first second to the last: a warm, upbeat instrumental, electric piano chords, finger snaps, round bass, about 105 bpm. No vocals." Name three instruments, a feel and a tempo. Keep footsteps and other sounds "quiet". `node muse.mjs film` evens out the loudness.

The five small stories (`doorstep`, `kitchen`, `lift`, `bench`, `stairs`) take turns so no two mornings look alike. Pick one yourself with `--story kitchen`.

## Sai's references

In Sai's own media library, never in this repository. The first two go into every render, in this order.

| Name | Shows | Use |
|---|---|---|
| `sai-real-iphone` | Real iPhone photo, sharp skin and hair (23 Dec) | **Truth for the face, skin and hair.** Always reference 1. |
| `sai-iphone-body-front` | Full body, iPhone look, a little fuller, black tee (23 Dec) | **Always reference 2** for full-length shots: it fixes head, neck and shoulder proportions |
| `sai-iphone-sheet-01-face`, `sai-iphone-sheet-02-expressions`, `sai-iphone-sheet-03-body-tee` | iPhone look, 4 photos each: face angles, expressions, body angles (23 Dec) | One extra reference when a shot shows him from the side or back |
| `sai-iphone-spin-face-360`, `sai-iphone-spin-body-360` | One full turn each, 10 s video | Reference video, on models that take one |
| `sai-iphone-jacket-front`, `sai-iphone-sheet-04-body-jacket` | Navy fleece jacket, Patagonia style, no logo, open over the black tee | Photos of Sai that are not selling an outfit. In a look, the jacket would hide the clothes |

Do not use any `sai-ref-*` or `sai-character-sheet-*` image. They are AI renders of AI renders: the skin comes out plastic, and most draw him too thin.

**His hair:** loose, messy black waves with flyaway strands, as in `sai-real-iphone`. Light patchy stubble. Round black glasses with white temples and clear lenses.

**Build and mouth.** Medium, a little fuller than slim. Mouth closed, no smile, no teeth: models get them wrong. A reaction is an eyebrow, the head or a hand.

## Reject it if

Look at it full size, next to the references and the shop's photos. One yes is enough to reject.

- It is not clearly Sai: jaw, nose, brows, curls, stubble.
- The glasses are missing, tinted or another shape.
- A garment differs from its photo: colour, print, collar, sole, or a logo that is not on it.
- Hands or limbs are wrong. Head or feet are cut.
- Skin is waxy or orange, or the neck has another colour than the face.
- He is thin, bulky, or the head is too big.
- He smiles, speaks or shows teeth.
- It looks like an advert: a pose, a smooth camera, an empty clean place.
- **Film:** not exactly three boxes, a face that changes, slow motion, text, or music that fades out halfway. Step through it, one frame every half second.

## When it fails

1. Change **one** thing: the action, the distance, or the line about what went wrong. Render once more.
2. Only a detail is wrong, like a shoe's stripe: do not render again. Edit the picture. "Image 1 is the photo to keep. Change only the stripe on the shoe to match image 2: one single straight slanted bar, like a forward slash, not a letter."
3. Wrong twice: leave it out. A missing film is fine. A wrong face is not.

## Jolly

Muse's mascot: cream fleece, smooth pale face, two bead eyes, tiny smile. The store has eight poses in `web/src/jolly/`. For a new one, start from `hi.webp`, say "Image 1 is the character to keep: same fleece, same face, same body, same light", then the new pose, on plain white, then remove the background. Never in a photo or film with Sai.

## What we learned

Newest first. Add a line when a render teaches you something.

- 26 Dec 2026: the film is made from references, not a start photo. Face, body and every garment held for ten seconds. First take drew four boxes, two of them blue. Counting them in the prompt fixed it.
- 26 Dec 2026: slanted shoe stripes drift into letters. Fix with an edit, not a new render.
- 26 Dec 2026: colour versions of one object: approve one render, then edit only its colour. They match exactly.
- 23 Dec 2026: start references from a real phone photo, never from an earlier render. Each pass smooths the skin.
- 23 Dec 2026: words do not fix a thin build. The body reference must have the right build.
- 19 Dec 2026: golden light makes the skin glossy. Open shade fixed skin, neck and proportions.
