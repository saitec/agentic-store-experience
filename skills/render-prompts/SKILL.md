---
name: render-prompts
description: How Muse writes every image and video prompt for Saitec, every day, so Sai looks like Sai and each frame looks like a real moment. Built on gokayfem's Meta Muse Video 2 realism guide. tools/check.mjs fails the edition when a prompt breaks it. Read before every render.
---

# Render prompts (Sloosh)

Every photo and the video of the day start from a template in this file. No exceptions, no prompts written from memory. `tools/check.mjs` reads `prompts/log/<date>.md` and fails the edition while any prompt is missing a fixed line, leaves a `[slot]` empty or uses a banned word.

Sources:

- Sai, 19 Dec 2026: renders must look far more realistic, mapped against his avatars. The face, body and skin lines below come from that day's tests, and he approved them.
- Sai, 20 Dec 2026: use gokayfem's "Meta Muse Video 2 Prompt Guide for Realism" (x.com/gokayfem, 17 Dec 2026) to make the visuals, every day. The method below adapts that guide to Saitec.

Models move. Before the first render of a run, call Sloosh `find` with kind `models` and args `{"type":"image"}`, then `{"type":"video"}`. Trust what it returns over this file.

## 1. Every day, in this order

1. `node tools/new-day.mjs AE` (or `IN`) writes `data/edition.js` and `prompts/log/<date>.md`. The log has one section per file the edition uses, and each section already holds the right template.
2. Fill every `[slot]` in the log with real details of today's look, place and time. Delete the brackets too.
3. Run `node tools/renders.mjs`. Each file shows one word:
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
| **Name the genre in the first line** (every example) | Editorial: a frame from a feature film, with a three-colour palette. Studio: a tailor's fit photo. Real life: a friend's phone photo. | Found footage of an unscripted moment, already under way. |
| **Be specific** (rugby interview: "grass stuck to his wet hair") | One exact place, city, clock time and month. Two live details of that place. | The same place and time as the start image. |
| **Three concrete colours or materials** (rugby: "leaf green plastic fencing and a scarlet sports bib") | The editorial palette, the real-life materials line. | The colours or materials line. |
| **Let the camera be late** (reporter and pigeon) | "Framing a fraction late, as if the shutter came just after he moved." | "Camera lags a little behind the action." The middle beat follows him a fraction late. |
| **Give a squint a reason** (the Western) | Every action has a cause in the scene: "…, because a scooter has just passed." | His small reaction in beat 2 is caused by the place. |
| **Let the location finish the thought** (apricot orchard) | The place is alive: a shutter going up, a waiter passing. | The place does something in beat 2: a scooter, a door, the wind. |
| **Save the last seconds for the reaction** (rally crash) | none | Beat 3 is wordless: a small private reaction, then he settles near where he started. The clip loops on the card, so a settled ending loops cleanly. |
| **Name who holds the camera** (accidental selfie) | A friend on a phone, a tailor, a film camera at 5 m: always say who and where. | "A friend is filming… on a phone, vertical, at chest height." |

Two changes from the guide, because the store plays the video **muted** on his phone:

- **No dialogue.** He does not speak and nobody quotes a line. The check fails a video prompt that has a quoted line. Talking also moves the mouth and jaw, and that is where his face drifts first.
- **10 seconds, three beats**, not 30 seconds and five beats.

We keep the guide's live sound line anyway ("Live synchronous location sound: …, no music"). The model writes the sound with the picture, and naming real sounds makes the motion physical. The sound is stripped when the file is encoded.

### Fixed lines

The check looks for these word for word, so copy them as they stand in the templates (section 6):

- **First sentence:** the opener for that kind of file.
- **Every photo:** the face line, the "Do not enlarge the head. Do not lengthen the neck." line, the skin-cast line, the texture line and the closing line.
- **The video:** the start-image line, the face line, the texture line, "No voiceover, no music." and the closing line.

### Banned words

They pull every model toward the AI look, and the check fails on them: stunning, beautiful, perfect, flawless, hyperrealistic, ultra-realistic, photorealistic, 8K, masterpiece, cinematic, epic, dramatic, vibrant, stylish, refined, luxurious, award-winning, glowing.

"Beautifully photographed" and "Hyperreal" inside the fixed editorial line are allowed. The check matches whole words only.

## 3. Sai's avatar set

All are in the Sloosh library. Find them by name (`find` assets, name `sai-`). Never hot-link them into the repo.

| Name | Shows | Use |
|---|---|---|
| `sai-real-face-crop` | Real photo, close | **Truth for the face.** Always reference 1. |
| `sai-ref-11-fullbody` | Full body, black tee | **Always reference 2** for full-length shots: it fixes head, neck and shoulder proportions |
| `sai-ref-front`, `sai-ref-threequarter`, `sai-ref-side` | Front, angled, profile | Reference 2 only for half-body shots |
| `sai-ref-02-head` | Head turnaround, 10 angles | Portrait |
| `sai-ref-06-lighting` | Face in four lights | Only when Sai asks for golden, low-key or blue light. It tints the skin |
| `sai-character-sheet-primary-light` | 5 body angles + 6 heads | Fallback when slots are short |

**Known drift.** The sheets draw his hair shorter and spikier than it is. In the real photo he has:

- loose dark curls with height on top;
- light stubble;
- round black acetate glasses with clear lenses.

When the sheets and the real photo disagree, the real photo wins.

**When a render fails:**

- `real_person_reference`: the photo is still being verified. Wait a minute and retry.
- `real_people_likeness`: that model refuses real faces. Switch model (section 5). Do not reword the face.

## 4. Reference stack

The order of `uploadedAssets` is the numbering: the first image sent is image 1. Keep this order every time, so the template's "image 1", "image 2" and "image 3" stay right.

| Slot | Image | Role |
|---|---|---|
| 1 | `sai-real-face-crop` | face |
| 2 | `sai-ref-11-fullbody` | body |
| 3 onward | one product photo per garment, top to bottom: top, layer, bottom, shoes, extra | clothes |
| last, optional | one Pinterest pin | pose and framing only |

Rules:

- **One garment per image.** Shop photos show the garment on a model with other clothes. Say which piece to take and what to ignore ("take only the tee, ignore the model and everything else in that photo"). Without that line, the model copies the whole outfit.
- **Pins.** A pin that shows a person always gets "pose and framing only, ignore the person".
- **Limit.** Stay under the model's `maxReferenceImages`: 10 for `muse-image-2`.

The video takes **one** image: the approved editorial photo, as its start image. Its face and clothes come from that frame. Extra references make the face drift.

## 5. Models and settings

| Job | Model | Settings |
|---|---|---|
| Look photos (editorial, studio, real life) | `muse-image-2` | `aspectRatio` 9:16, `resolution` 2K, 2 takes |
| Second opinion when the face drifts | `gemini-nano-banana-3` (14 refs), then `kling-image-4.0` | 9:16, 2K |
| Swap one garment on an approved photo (`onYou`) | `seedream-5.5`, or the **Virtual Try-On** Space | 9:16, 2K |
| **The video** | `muse-video-2`: the model the guide was written for | 9:16, 720p, 10 s, start image = the look's approved editorial photo, 1 take |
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

`node tools/new-day.mjs` puts these in the day's log for you. Fill the `[slots]`. Never delete or reword a sentence that has no brackets.

<!-- templates:start (generated by node tools/renders.mjs --skill; edit tools/renders.mjs, not this block) -->

### Editorial (`look-N-editorial.webp`)

```text
A frame from a beautifully photographed live-action feature film, caught between two actions. Hyperreal, tactile production design, natural skin and expressive eyes. Colour palette: [three colours from the place and the clothes, e.g. sand plaster, black cotton, faded teal].

The man in image 1, full body. His face, skin tone, light stubble and round black glasses with clear lenses are exactly image 1. His hair is the dark curls of image 1, kept close to the head: no more than 4 cm of height on top and no wider than his ears.

His body is exactly image 2: same height, slim build, shoulder width and neck. The head is the same size relative to the shoulders as in image 2, about one seventh of his total height. The neck is short and as thick as in image 2. Shoulders are clearly wider than the head. Do not enlarge the head. Do not lengthen the neck.

Skin colour is one even medium-brown tone, taken from the shaded areas of image 1. Face, neck, arms and hands are the same colour. No orange, yellow or red cast on the skin.

He wears [each garment in order, one sentence each: "the black crew-neck tee from image 3: take only the tee, ignore the model and everything else in that photo"]. Each matches its photo exactly: colour, neckline, print, stitching, sole. [Fit in his size, e.g. Medium tee on a slim build, shoulder seam on the shoulder, hem at the hip.] No logo that is not in the product photos.

[One action with weight, already under way, e.g. He is mid-stride down the lane, left hand in his pocket], because [a cause in the scene, e.g. a scooter has just passed and he glances after it]. He looks off camera.

[A specific place, city, clock time and month, e.g. A narrow lane in Al Fahidi, Dubai, 11 am in December], in open shade. [Two true details of that place that are alive, e.g. a shopkeeper rolling up a shutter, a cat asleep on a step]. People far behind him, out of focus, never looking at the camera.

Soft, even daylight from the open sky. No direct sun on him, no golden light, no warm glow. Soft contact shadow under both shoes.

Photographed from 5 metres at chest height with a 50 mm lens, camera level, no wide-angle distortion. Full body, head and both feet inside the frame with headroom, he fills about 70% of the frame height, his face in the top third. Framing a fraction late, as if the shutter came just after he moved.

Honest unretouched face, flyaway curls, fabric with wear and real creases. No pose, no model stance, no theatrical expression.

Ordinary exposure, daylight white balance, white things read as white. No text, captions, logos or watermark that are not on the product. No beauty filter, no skin smoothing, no rim glow.
```

### Studio (`look-N-studio.webp`)

```text
A plain fit photograph taken in a small daylight studio, the kind a tailor takes to check how a garment sits.

The man in image 1, full body. His face, skin tone, light stubble and round black glasses with clear lenses are exactly image 1. His hair is the dark curls of image 1, kept close to the head: no more than 4 cm of height on top and no wider than his ears.

His body is exactly image 2: same height, slim build, shoulder width and neck. The head is the same size relative to the shoulders as in image 2, about one seventh of his total height. The neck is short and as thick as in image 2. Shoulders are clearly wider than the head. Do not enlarge the head. Do not lengthen the neck.

Skin colour is one even medium-brown tone, taken from the shaded areas of image 1. Face, neck, arms and hands are the same colour. No orange, yellow or red cast on the skin.

He wears [each garment in order, one sentence each: "the black crew-neck tee from image 3: take only the tee, ignore the model and everything else in that photo"]. Each matches its photo exactly: colour, neckline, print, stitching, sole. [Fit in his size, e.g. Medium tee on a slim build, shoulder seam on the shoulder, hem at the hip.] No logo that is not in the product photos.

He stands relaxed, weight on one leg, arms loose, [one small real action, e.g. checking the cuff of his left sleeve], because [a reason, e.g. the tailor just asked how the sleeve sits].

Light grey seamless paper. One large soft window light from camera left, a soft shadow on the floor beside him. No coloured light, no warm glow.

Photographed from 4 metres, straight on, at chest height with a 50 mm lens, camera level, no wide-angle distortion. Full body, head and both feet inside the frame with headroom, he fills about 70% of the frame height, his face in the top third.

Honest unretouched face, flyaway curls, fabric with wear and real creases. No pose, no model stance, no theatrical expression.

Ordinary exposure, daylight white balance, white things read as white. No text, captions, logos or watermark that are not on the product. No beauty filter, no skin smoothing, no rim glow.
```

### Real life (`look-N-reallife.webp`)

```text
An unguarded moment of real life, photographed on a phone by a friend who was there. Candid observational photo with the specificity and immediacy of a superb fly-on-the-wall documentary.

The man in image 1, full body. His face, skin tone, light stubble and round black glasses with clear lenses are exactly image 1. His hair is the dark curls of image 1, kept close to the head: no more than 4 cm of height on top and no wider than his ears.

His body is exactly image 2: same height, slim build, shoulder width and neck. The head is the same size relative to the shoulders as in image 2, about one seventh of his total height. The neck is short and as thick as in image 2. Shoulders are clearly wider than the head. Do not enlarge the head. Do not lengthen the neck.

Skin colour is one even medium-brown tone, taken from the shaded areas of image 1. Face, neck, arms and hands are the same colour. No orange, yellow or red cast on the skin.

He wears [each garment in order, one sentence each: "the black crew-neck tee from image 3: take only the tee, ignore the model and everything else in that photo"]. Each matches its photo exactly: colour, neckline, print, stitching, sole. [Fit in his size, e.g. Medium tee on a slim build, shoulder seam on the shoulder, hem at the hip.] No logo that is not in the product photos.

[He is in the middle of an ordinary task, e.g. paying for a karak tea at a counter window], because [the reason he is there, e.g. it is the only place open on his walk home]. He has not noticed the camera yet.

[A specific place, city, clock time and month, e.g. A cafeteria on 2nd of December Street, Dubai, 4 pm in December]. [Three concrete colours or materials there, e.g. steel counter, red plastic stool, sun-faded menu board]. [One thing the place is doing, e.g. a waiter carrying a tray past behind him].

Whatever light the place has, [e.g. open shade from the street and the counter's tube light], with no warm cast on his skin.

Photographed on a phone by a friend [2 to 3] metres away at chest height, slightly off level, [a little foreground, e.g. the edge of a café table] in the frame. Full body, head and both feet inside the frame with headroom, he fills about 70% of the frame height, his face in the top third. Framing a fraction late, as if the shutter came just after he moved.

Honest unretouched face, flyaway curls, fabric with wear and real creases. No pose, no model stance, no theatrical expression.

Ordinary exposure, daylight white balance, white things read as white. No text, captions, logos or watermark that are not on the product. No beauty filter, no skin smoothing, no rim glow.
```

### The video (`today.mp4`)

```text
Found footage of a wonderfully specific, unscripted moment, already unfolding as the clip starts. A friend is filming the man in the start image on a phone, vertical, at chest height, [2 to 3] metres away, in [the place, city, clock time and month of the start image]. Handheld phone video, one lazy sideways reframe.

The clip opens exactly on the start image: same man, same clothes, same place, same light. His face stays the face in the start image the whole time, turned no more than 45 degrees from the camera.

[Three concrete colours or materials in the scene, e.g. Pale plaster, a black cotton tee and a faded teal shutter]. Real skin, clothing lived in. Ordinary available light. He keeps doing his task the whole time and does not speak. Capture involuntary micro expressions and tiny shifts of attention, without a staged reaction or any posing. One unbroken real-time shot at normal speed. Camera lags a little behind the action.

Live synchronous location sound: [three sounds of that place, e.g. a shutter rolling up, sandals on stone, a distant scooter]. No voiceover, no music.

0-3s: [He is already doing one task, e.g. walking toward the camera, reading something on his phone].
3-7s: [The place does something and he reacts in a small way, e.g. a scooter passes close, he steps aside and glances after it]. The camera follows a fraction late.
7-10s: [A small private reaction, then he settles close to how he stood at the start, e.g. he half smiles, pockets the phone and looks down the lane]. No words.

He carries on with what he is doing as recording stops. Natural motion, ordinary exposure, no slow motion, titles, subtitles, logos or camera interface.
```

<!-- templates:end -->

### How to fill the slots well

- **Place and time.** Take them from `LIBRARY.scenes` and today's market. Dubai: Al Fahidi lanes, Alserkal Avenue, the metro, a Satwa cafeteria, Kite Beach in the morning. Bangalore: Church Street, a Basavanagudi darshini, Cubbon Park, an Indiranagar side road.
- **Light.** Keep the default open shade. Golden hour or neon only when Sai asks: both tint his skin and neck.
- **Actions.** Ordinary and already under way: walking, paying, reading a menu board, checking a sleeve, waiting to cross. Hands always busy or in pockets.
- **The video.** Make it a moment that could follow the editorial photo by a second, in the same place. Since 21 Dec it is the store's opening: it plays full screen right after "Here's how today looks.", before any card. So the first beat must show Sai head to shoes in the outfit, face clear, within the first second; save the subtle movement for beats two and three.
- **Ten words beat forty.** A slot wants one concrete detail, not a list of adjectives.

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

The **portrait** (chest up, eyes to camera, the only shot where they are) is re-shot only when Sai asks. Use the real-life template with "chest up, 1 metre away" in place of the full-body framing.

## 8. Checks before a render is used

Look at every render at full size, next to `sai-real-face-crop` and the product photos. Reject it on any one of these:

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
- **Proportions.** The head is too large or too tall for the body, the neck is long or thin, or the shoulders are not clearly wider than the head. Compare against `sai-ref-11-fullbody`.
- **Too staged.** The frame looks posed: a model stance, eyes to camera (outside the portrait) or an empty set. That is the failure the method is for. Re-roll with a more specific action and reason.
- **Video only.**
  - The face changes between the first and last frame.
  - A limb bends wrong.
  - He speaks.
  - Text or a camera interface appears.
  - The motion is in slow motion.

**On a reject:**

1. Change one slot (the action, the distance or the place detail) in the log, then re-roll once.
2. Two rejects on the same shot: try the second-opinion model.
3. Still wrong: leave it out. A missing shot is better than a wrong face.
4. A video that fails twice: ship without a video (MUSE.md, "If generation fails"). Delete the look's `video` line in `data/edition.js`.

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
