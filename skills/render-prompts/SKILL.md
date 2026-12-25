---
name: render-prompts
description: How Muse writes every image and video prompt for Saitec, every day, so Sai looks like Sai and each frame looks like a real moment. Built on gokayfem's Meta Muse Video 2 realism guide. tools/check.mjs fails the edition when a prompt breaks it. Read before every render.
---

# Render prompts (Sloosh)

**Since 25 Dec 2026 the store plays no video: render photos only.** The film sections below are kept for the day Sai wants one back.

Every photo of the day starts from a template in this file. No exceptions, no prompts written from memory. `tools/check.mjs` reads `prompts/log/<date>.md` and fails the edition while any prompt is missing a fixed line, leaves a `[slot]` empty or uses a banned word.

Sources:

- Sai, 19 Dec 2026: renders must look far more realistic, mapped against his avatars. The face, body and skin lines below come from that day's tests, and he approved them.
- Sai, 20 Dec 2026: use gokayfem's "Meta Muse Video 2 Prompt Guide for Realism" (x.com/gokayfem, 17 Dec 2026) to make the visuals, every day. The method below adapts that guide to Saitec.
- Sai, 23 Dec 2026: use @billelxyz's "AI Realism using Muse 2" (X, 19 Dec 2026) so every film looks real. Section 2, "The film", adapts it. The general version for any product is the `muse-video-2` skill in Sloosh's video pack.

Models move. Before the first render of a run, call Sloosh `find` with kind `models` and args `{"type":"image"}`, then `{"type":"video"}`. Trust what it returns over this file.

## 1. Every day, in this order

1. `node tools/new-day.mjs AE` (or `IN`) writes `data/edition.js` and `prompts/log/<date>.md`. The log has one section per file the edition uses, and each section already holds the right template. Added a file later? `node tools/new-day.mjs --log` adds its section.
2. Fill every `[slot]` in the log with real details of today's look, place and time. Delete the brackets too.
3. Run `node tools/check.mjs`. Under "Renders" each file shows one word:
   - `FILL`: something is still wrong in its prompt, and the line under it says what to fix.
   - `RENDER`: the prompt is ready.
   - `done`: nothing is left.
4. Render each `RENDER` file from **exactly** the text in its block: same words, same reference order. If you change a word for a re-roll, change it in the log too.
5. Pick the take and fill its `- Took:` line.
6. `node tools/check.mjs` must end with `OK`.

## 2. The method: seven rules from the guide

The guide's point: a model makes a real-looking frame when the prompt describes a **specific moment that is already happening**, filmed by **someone who is there**. A prompt that asks for "realism" does not. Each rule below is one of the guide's seven examples.

| Rule (guide example) | In a photo | In the video |
|---|---|---|
| **Name the genre in the first line** (every example) | Editorial: a frame from a feature film, with a three-colour palette. Studio: a tailor's fit photo, on Zara's set (off-white wall, side light). Real life: a friend's phone photo. | A clip a friend took for his own camera roll, already under way. |
| **Be specific** (rugby interview: "grass stuck to his wet hair") | One exact place, city, clock time and month. Two live details of that place. | The same place and time as the start image. |
| **Three concrete colours or materials** (rugby: "leaf green plastic fencing and a scarlet sports bib") | The editorial palette, the real-life materials line. | The colours or materials line. |
| **Let the camera be late** (reporter and pigeon) | "Framing a fraction late, as if the shutter came just after he moved." | "The framing catches up with him a moment late." The middle beat follows him a fraction late. |
| **Give a squint a reason** (the Western) | Every action has a cause in the scene: "…, because a scooter has just passed." | His small reaction in beat 2 is caused by the place. |
| **Let the location finish the thought** (apricot orchard) | The place is alive: a shutter going up, a waiter passing. | The place does something in beat 2: a scooter, a door, the wind. |
| **Save the last seconds for the reaction** (rally crash) | none | Beat 3 is wordless: an involuntary reaction and a gesture that reaches the friend filming. It stops mid-gesture (changed 23 Dec: a settled ending looked like an ad). |
| **Name who holds the camera** (accidental selfie) | A friend on a phone, a tailor, a film camera at 5 m: always say who and where. | "A friend is filming… on a phone, vertical, at chest height." |

Two changes from the guide, because the store plays the video **muted** on his phone:

- **No dialogue.** He does not speak and nobody quotes a line. The check fails a video prompt that has a quoted line. Talking also moves the mouth and jaw, and that is where his face drifts first.
- **10 seconds, three beats**, not 30 seconds and five beats.

We keep the guide's live sound line anyway ("Live synchronous location sound: …, no music"). The model writes the sound with the picture, and naming real sounds makes the motion physical. The sound is stripped when the file is encoded.

### The film: a clip off a friend's phone

A film can have the right face and the right clothes and still look like an ad. These six rules are for that.

1. **Nobody performs.** He is not showing an outfit. He is getting on with his day and a friend happens to film.
2. **The camera is a person who makes mistakes.** "Shaky" does nothing. The template names exact ones: a zoom that goes too far and comes back, framing that arrives late, focus that hunts once for a reason. Keep the focus hunt after the first three seconds, so the outfit reads at once.
3. **Worn, not new.** Two worn details he already has in the start image: a crease, dust, a loose curl. Never invent wear on a piece he might buy: the garment must match its product photo.
4. **The place is untidy and alive.** Three ordinary objects, one thing that moves by itself, then "Leave the background alive."
5. **Real sounds.** Named, even though the store strips them. They make the movement physical.
6. **Stop in the middle.** The last gesture reaches the person filming and the phone shakes. No final pose.

**Start from the real-life photo.** The film copies the look of its first frame. The editorial photo is prompted as a film still and the studio one as a fit photo, so both give a polished film. The real-life photo is already a phone photo.

**Details come from the start image.** On Sloosh, `muse-video-2` takes a start image or reference images, never both. A collar, a print or a sole that cannot be seen in the start image will be made up. So check the garments in the real-life photo at full size first, and re-roll the photo, not the film, if one is wrong.

### Fixed lines

The check looks for these word for word, so keep them as they stand in the log:

- **First sentence:** the opener for that kind of file.
- **Every photo:** the face line, the build line, the "Do not enlarge the head. Do not lengthen the neck." line, the closed-mouth line, the skin-cast line, the texture line and the closing line.
- **The video:** the two camera-mistake sentences, the start-image line, the face line, the build line, the closed-mouth line, the texture line, "Leave the background alive.", "No voiceover, no music." and the closing line.

### His build and his mouth

- **Medium, not thin.** Sai is 172 cm and 60 kg (5'7" to 5'8"). Draw him a little fuller than slim: soft waist, slightly rounded stomach. Models thin him out, and a thin reference makes it worse. Reference 2 sets the body, so it must be the medium-build one in section 3.
- **Mouth closed, always.** No smile, no laugh, no teeth, in photos and in the film. Models invent his teeth and get them wrong. Show a reaction with his eyebrows, his head or his hands. The check fails a prompt that asks for a smile.

### Banned words

They pull every model toward the AI look, and the check fails on them: stunning, beautiful, perfect, flawless, hyperrealistic, ultra-realistic, photorealistic, 8K, masterpiece, cinematic, epic, dramatic, vibrant, stylish, refined, luxurious, award-winning, glowing.

"Beautifully photographed" and "Hyperreal" inside the fixed editorial line are allowed. The check matches whole words only.

## 3. Sai's avatar set

All are in the Sloosh library. Find them by name (`find` assets, name `sai-`). Never hot-link them into the repo.

| Name | Shows | Use |
|---|---|---|
| `sai-real-iphone` | Real iPhone photo, sharp skin and hair (23 Dec) | **Truth for the face, skin and hair.** Always reference 1. |
| `sai-iphone-body-front` | Full body, iPhone look, a little fuller, black tee (23 Dec) | **Always reference 2** for full-length shots: it fixes head, neck and shoulder proportions |
| `sai-iphone-sheet-01-face`, `sai-iphone-sheet-02-expressions`, `sai-iphone-sheet-03-body-tee` | iPhone look, 4 photos each: face angles, expressions, body angles (23 Dec) | One extra reference when a shot shows him from the side or back |
| `sai-iphone-spin-face-360`, `sai-iphone-spin-body-360` | One full turn each, 10 s video | Reference video, on models that take one |
| `sai-iphone-jacket-front`, `sai-iphone-sheet-04-body-jacket` | Navy fleece jacket, Patagonia style, no logo, open over the black tee | Photos of Sai that are not selling an outfit. In a look, the jacket would hide the clothes |

Do not use any `sai-ref-*` or `sai-character-sheet-*` image. They are AI renders of AI renders: the skin comes out plastic, and most draw him too thin.

**His hair:** loose, messy black waves with flyaway strands, as in `sai-real-iphone`. Light patchy stubble. Round black glasses with white temples and clear lenses.

**When a render fails:**

- `real_person_reference`: the photo is still being verified. Wait a minute and retry.
- `real_people_likeness`: that model refuses real faces. Switch model (section 5). Do not reword the face.

## 4. Reference stack

The order of `uploadedAssets` is the numbering: the first image sent is image 1. Keep this order every time, so the template's "image 1", "image 2" and "image 3" stay right.

| Slot | Image | Role |
|---|---|---|
| 1 | `sai-real-iphone` | face |
| 2 | `sai-iphone-body-front` | body |
| 3 onward | one product photo per garment, top to bottom: top, layer, bottom, shoes, extra | clothes |
| last, optional | one Pinterest pin | pose and framing only |

Rules:

- **One garment per image.** Shop photos show the garment on a model with other clothes. Say which piece to take and what to ignore ("take only the tee, ignore the model and everything else in that photo"). Without that line, the model copies the whole outfit.
- **Pins.** A pin that shows a person always gets "pose and framing only, ignore the person".
- **Limit.** Stay under the model's `maxReferenceImages`: 10 for `muse-image-2`.

The video takes **one** image: the approved real-life photo of the strongest look, as its start image. Its face and clothes come from that frame. Extra references make the face drift.

## 5. Models and settings

| Job | Model | Settings |
|---|---|---|
| Look photos (editorial, studio, real life) | `muse-image-2` | `aspectRatio` 9:16, `resolution` 2K, 2 takes |
| Second opinion when the face drifts | `gemini-nano-banana-3` (14 refs), then `kling-image-4.0` | 9:16, 2K |
| Swap one garment on an approved photo (`onYou`) | `seedream-5.5`, or the **Virtual Try-On** Space | 9:16, 2K |
| **The video** | `muse-video-2`: the model the guide was written for | 9:16, 720p, 10 s, start image = the look's approved real-life photo, `enhancePrompt` false, 1 take |
| Video, if `muse-video-2` refuses or fails twice | `kling-4.5-preview-draft`, start frame `@image_1`, then its final within one hour | 9:16, 10 s. Same prompt, with "the start image" written as `@image_1` |

Always:

- **`enhancePrompt: false`.** The enhancer rewrites silently and adds banned words. You send the template as filled.
- **`cameraControls`** where the model takes them:

  | Shot | `camera` | `lens` | `aperture` |
  |---|---|---|---|
  | Editorial | `"modern"` | `"clean-sharp"` | `"f-4-moderate"` |
  | Studio | `"modern"` | `"clean-sharp"` | `"f-11-deep-focus"` |
  | Real life | `"modern"` | `"clean-sharp"` | `"f-4-moderate"` |

  Leave the `35mm-film` and vintage lenses alone: they warm the skin, which Sai rejected on 19 Dec.

- **Project.** Outputs go to the store's Sloosh project (`projectId`). If none exists, ask Sai once before creating one.
- **Credits.** Stay inside the daily limit Sai set. If a quote asks for confirmation, ask him. Never raise the limit.

## 6. The templates

Fill the `[slots]` in the day's log. Never delete or reword a sentence that has no brackets.

The four templates (editorial, studio, real life, the video) live in `tools/renders.mjs`. `new-day.mjs` copies the right one into `prompts/log/<date>.md` for every file of the day, so the log in front of you is the template. Each fixed line is checked word for word.

### How to fill the slots well

- **Place and time.** Take them from `LIBRARY.scenes` and today's market. Dubai: Al Fahidi lanes, Alserkal Avenue, the metro, a Satwa cafeteria, Kite Beach in the morning. Bangalore: Church Street, a Basavanagudi darshini, Cubbon Park, an Indiranagar side road.
- **Light.** Keep the default open shade. Golden hour or neon only when Sai asks: both tint his skin and neck.
- **Actions.** Ordinary and already under way: walking, paying, reading a menu board, checking a sleeve, waiting to cross. Hands always busy or in pockets.
- **The video.** Make it a moment that could follow the real-life photo by a second, in the same place. Since 21 Dec it is the store's opening: it plays full screen right after "Here's how today looks.", before any card. So the first beat must show Sai head to shoes in the outfit, face clear, within the first second; save the subtle movement for beats two and three.
- **Ten words beat forty.** A slot wants one concrete detail, not a list of adjectives.

### What Zara does that we borrow

From Zara men's New In, seen for real on 21 Dec 2026 (notes and limits in `docs/zara-study.md`):

- **Studio = Zara's front photo.** A warm off-white plaster wall, a pale grey concrete floor and one soft light from the side. His shadow falls on the wall. He is full length, standing still, with a neutral face, and may look at the camera. The template already says this.
- **Two or three muted colours and one accent.** For example: chocolate, oyster-white and navy, plus one blue collar or one patterned knit. Use the same in the editorial palette slot.
- **Something in his hands.** A folded knit over the forearm, a tote, a phone. Never empty hands hanging down.
- **Movement from one thing.** A scarf, a door, a passing scooter. Never from a pose.
- **Close crops are a shot.** Zara's collar and zip crops are what `onYou` does (section 7).

## 7. onYou and portrait

`onYou` is one photo per product. Edit; do not regenerate.

1. Take today's approved **studio** shot of the outfit that has the product.
2. Reframe by category:
   - tops: chest to hip;
   - bottoms: waist to ankle;
   - shoes: knee to floor, low angle;
   - extras: where the piece is worn.
3. Use this prompt: "Image 1 is the photo to keep. Change only the framing: crop to [region], camera at [height]. Keep his face, body, every garment and the light exactly as they are. The [product] must match image 2: colour, shape, print, sole."
4. A product that is not in any of today's looks goes through the Virtual Try-On Space: the studio shot as the person photo, the product photo as the garment.

These edits are not checked against the method: they change framing only.

The **portrait** (chest up, eyes to camera, the only shot besides the studio one where they are) is re-shot only when Sai asks. Use the real-life template with "chest up, 1 metre away" in place of the full-body framing.

## 8. Checks before a render is used

Look at every render at full size, next to `sai-real-iphone` and the product photos. Reject it on any one of these:

- **Face.** It is not clearly him: jaw, nose, brows, curl, stubble.
- **Glasses.** Missing, the wrong shape, or tinted.
- **Hands.** The wrong finger count, or fused fingers.
- **Garments.**
  - A garment differs from its product photo: colour, print, collar, sole.
  - A logo or text that is not on the product.
- **Framing.** Head or feet are cut, or the image is not 9:16.
- **Skin and colour.**
  - The skin looks waxy, or there is a glow around him.
  - There is a warm, orange or yellow cast on his skin, or the neck is a different colour from the face. Whites in the frame must look white.
- **Build.** He looks thin: narrow chest, stick arms, sleeves or jeans hanging off him, hollow cheeks. Or he looks bulky.
- **Mouth.** Any smile, open mouth or teeth.
- **Proportions.** The head is too large or too tall for the body, the neck is long or thin, or the shoulders are not clearly wider than the head. Compare against `sai-iphone-body-front`.
- **Too staged.** The frame looks posed: a model stance, eyes to camera (outside the studio shot and the portrait) or an empty set (outside the studio shot). That is the failure the method is for. Re-roll with a more specific action and reason.
- **Video only.**
  - The face changes between the first and last frame.
  - A limb bends wrong.
  - He speaks, smiles, or his teeth show in any frame. Step through beat 3 frame by frame.
  - Text or a camera interface appears.
  - The motion is in slow motion.
  - It looks like an ad: a smooth camera, a clean empty place, a walk towards the lens, a pose at the end. Change the action first, then the start photo.

**On a reject:**

1. Change one slot (the action, the distance or the place detail) in the log, then re-roll once.
2. Two rejects on the same shot: try the second-opinion model.
3. Still wrong: leave it out. A missing shot is better than a wrong face.
4. A video that fails twice: ship without a video. Delete the `video` line at the top of `data/edition.js` (MUSE.md, section 3).

## 9. The log

`prompts/log/<date>.md` is written by `new-day.mjs` and filled by you. Each section records:

- the file;
- the model and settings;
- the references, in order;
- the take that shipped;
- the exact prompt.

When Sai tags a look `ai-slop`:

1. Open that day's log first.
2. Find what was different.
3. Add a dated line to the learning log below.

## Learning log

- 2026-12-19: First live test, asked for by Sai. `muse-image-2`, 9:16, 2K, two takes, 0.3 credits.
  - Result: curls, glasses, stubble and all three garments followed their references.
  - Weak points: golden light too glossy, skin a little smooth.
  - Sai: "Merge and use this." Prompt in `prompts/log/2026-12-19.md`.
- 2026-12-19: Sai flagged three problems: warm tint on skin and neck, neck-to-body proportions off, and an "egghead". The second test fixed all three with:
  - the full-body reference in slot 2;
  - explicit head, neck and shoulder lines;
  - the hair height capped;
  - one even skin tone;
  - open-shade daylight at 5500 K;
  - a 50 mm lens;
  - no lighting sheet.

  These lines are now fixed in every template.
- 2026-12-20: Sai asked for gokayfem's Meta Muse Video 2 realism guide (17 Dec 2026) to drive every image and video. What changed:
  - Each prompt now opens with a genre line, names who holds the camera, gives each action a reason, names three colours or materials, and has the framing land a fraction late.
  - The video is `muse-video-2`, 10 s, three timed beats with no dialogue (the store is muted), live sound, and a wordless settle at the end.
  - The templates live in `tools/renders.mjs`. `new-day.mjs` writes them into the day's log, and `check.mjs` enforces them.
  - Not yet proven on a live render: the first run should compare one editorial shot and the video against the 19 Dec method and note the result here.
- 2026-12-21: the video of the day now opens the store (boiling greeting, then the video, then the looks). First beat: Sai and the whole outfit readable in the first second.
- 2026-12-21 (later): the templates are no longer printed here; the day's log carries them (one copy, checked word for word).
- 2026-12-21 (evening): Sai asked for Zara inspiration, studied from his own Mac's browser (`docs/zara-study.md`). The studio template moved from light grey paper to Zara's set: an off-white plaster wall, a concrete floor and a soft side light, with eyes to camera allowed. "What Zara does that we borrow" is added to section 6. Not yet proven on a live render: compare the next studio shot with the 19 Dec one and note the result here.
- 2026-12-23: Sai asked for @billelxyz's Muse 2 realism method on every film. What changed:
  - The film starts from the strongest look's real-life photo, not the editorial one.
  - New fixed lines: the zoom that goes too far, the late framing and "Leave the background alive." New slots: the focus hunt and its cause, two worn details, three untidy things and one that moves.
  - Beat 3 now ends mid-gesture with the phone shaking. It used to settle.
  - Kept from before: one start image, no dialogue, 10 seconds, his face within 45 degrees.
  - Not yet proven on a live render: compare the first film with this method against the last one and note the result here.
- 2026-12-23 (later): Sai: he is drawn too thin, and smiles show bad teeth.
  - Cause: `sai-ref-11-fullbody` was thin, and every full-length photo copied its body. Replaced by `sai-ref-12-fullbody-medium`, made with Nano Banana 3.
  - Words alone did not work: eight edits that asked for a medium build came back thin. The body had to be reshaped in the reference image first.
  - New fixed lines for build and mouth. The check now fails a prompt that asks for a smile, a laugh or teeth.
  - Not yet proven on a live store render: compare the next full-length photo with the new reference and note the result here.
- 2026-12-23 (later still): Sai sent a real photo of his smile. It is now on the character sheet (`v4`) and saved as `sai-ref-smile-real`. The daily photos and film still keep his mouth closed: a film starts from one image and has to invent whatever the start image does not show.
- 2026-12-23 (evening): Sai: "Keep me a tad bit fatter", and a more subtle smile. Reference 2 is now `sai-ref-13-fullbody-fuller`, the sheet is `v5`, the smile reference is `sai-ref-smile-soft`, and the fixed build line says a little fuller than slim. He also asked for a Patagonia jacket: it has its own sheet, kept out of the looks because it would cover the clothes. Not yet proven on a live store render.
- 2026-12-23 (night): Sai: "The skin realism is still not there." Cause: every reference was an AI edit of an AI sheet, and each pass smoothed the skin. He sent a sharp iPhone photo, and the whole set was reshot from it as phone photos: `sai-real-iphone`, `sai-iphone-body-front`, four sheets of 4 photos, and two 360 spins. Start a new reference from the real photo, never from an earlier render. Not yet proven on a live store render.
