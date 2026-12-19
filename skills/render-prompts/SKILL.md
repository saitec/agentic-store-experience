---
name: render-prompts
description: How Muse writes image and video prompts for Saitec renders in Sloosh, so Sai looks like Sai and the photo looks like a photo. Read before every render.
---

# Render prompts (Sloosh)

Sai, 19 Dec 2026: renders "need to look far more realistic, mapped against my avatars". This file is the rule for every prompt. Written from the Sloosh guides, model list and prompt enhancer as they stood that day. Models move: call `list_models` before the first render of a run and trust it over this file.

## 1. The three things that make a render fail

1. **Wrong face.** Fix with references, not adjectives.
2. **Wrong clothes.** Fix by attaching the product photo and naming what must match.
3. **AI look.** Fix by describing a real photograph (place, light, lens, flaw), never by asking for "realism".

## 2. Sai's avatar set

All in the Sloosh library. Find them by name (`find` assets, name `sai-`). Never hot-link them into the repo.

| Name | Shows | Use |
|---|---|---|
| `sai-real-face-crop` | Real photo, close | **Truth for the face.** Always reference 1. |
| `sai-ref-front` | Full body, front, white tee | Build and proportions |
| `sai-ref-threequarter` | Three-quarter | Any angled pose |
| `sai-ref-side` | Profile | Side or walking-past shots |
| `sai-ref-11-fullbody` | Full body, black tee | Head-to-toe shots |
| `sai-ref-02-head` | Head turnaround, 10 angles | Portrait, macro, looking away |
| `sai-ref-06-lighting` | Face in daylight, low key, golden, blue edge | Match the scene's light |
| `sai-character-sheet-primary-light` | 5 body angles + 6 heads | One-image fallback when slots are short |

**Known drift:** the sheets draw his hair shorter and spikier than it is. The real photo shows loose dark curls with height on top, light stubble, round black acetate glasses with clear lenses. When the sheet and the real photo disagree, the real photo wins. Say so in the prompt.

If a render fails with `real_person_reference`, the photo is still being verified: wait a minute and retry. If it fails with `real_people_likeness`, that model refuses real faces: switch model (Kling for video), do not reword the face.

## 3. Reference stack

`uploadedAssets` order is the numbering. The first image sent is image 1. Keep this order every time so prompts stay reusable.

| Slot | Image | Role |
|---|---|---|
| 1 | `sai-real-face-crop` | face |
| 2 | `sai-ref-11-fullbody` for any full-length shot (it fixes head, neck and shoulder proportions); three-quarter or side only for half-body shots | body |
| 3 | `sai-ref-06-lighting` only when Sai asked for low key, golden or blue light. Leave it out otherwise: it tints the skin | light on his face |
| next | one product photo per garment, top to bottom: top, layer, bottom, shoes, extra | clothes |
| last | one Pinterest pin, for pose and framing only | pose |

Rules: one garment per image. Shop photos usually show the garment on a model with other clothes: say which piece to take and what to ignore ("take only the tee, ignore the model and the shorts"). Without that line the model copies the whole outfit. Product photo on a plain background where the shop has one. Never send a pin that shows another person's face without saying "pose and framing only, ignore the person". Stay under the model's `maxReferenceImages`.

## 4. Models and settings

| Job | Model | Settings |
|---|---|---|
| Look photos, portrait, macro | `muse-image-2` (10 refs, proven 19 Dec 2026) or `gemini-nano-banana-3` (14 refs) | `aspectRatio` 9:16, `resolution` 2K |
| Swap one garment on an approved photo (`onYou`) | `seedream-5.5` (keeps what you did not ask to change), or the **Virtual Try-On** Space (person photo + garment photo) | 9:16, 2K |
| Second opinion when the face drifts | `kling-image-4.0` or `gpt-image-2.6-sunburst` | 9:16, 2K |
| Video from an approved still | `kling-4.5-preview-draft` (480p), then final within **one hour** | 9:16, 5 s |
| Video when Kling is busy | `seedance-2.5-draft`, final within 14 days | 9:16, 5 s |

Always:

- `enhancePrompt: false`. Sloosh's enhancer rewrites silently and adds "stylish", "refined", "editorial". You write the whole prompt. `enhance_prompt` (free) is allowed as a second pair of eyes; take its structure, strip its adjectives.
- `generationCount: 2` for look photos, pick the better one. Never four quotes for four takes.
- `cameraControls` instead of camera words in the prompt where the model takes them: `camera: "modern"`, `lens: "clean-sharp"`, `aperture: "f-4-moderate"` for full body, `"f-1-4-wide-open"` for portrait and macro, `"f-11-deep-focus"` for studio.
- Outputs go to the Sloosh project for this store (`projectId`). If none exists, ask Sai once before creating one.
- Credits: stay inside the daily limit Sai set. If a quote asks for confirmation, ask him. Never raise the limit.

## 5. How to write an image prompt

Six short blocks, in this order. Plain sentences. 120 to 220 words.

1. **Who.** Three short paragraphs, always all three (Sai, 19 Dec 2026: no "egghead", neck and body in proportion, no warm tint on the skin).
   - **Face:** "The man in image 1. His face, skin tone, light stubble and round black glasses with clear lenses are exactly image 1. His hair is the dark curls of image 1, kept close to the head: no more than 4 cm of height on top and no wider than his ears."
   - **Body:** "His body is exactly image 2: same height, slim build, shoulder width and neck. The head is the same size relative to the shoulders as in image 2, about one seventh of his total height. The neck is short and as thick as in image 2. Shoulders are clearly wider than the head. Do not enlarge the head. Do not lengthen the neck."
   - **Skin:** "Skin colour is one even medium-brown tone, taken from the shaded areas of image 1. Face, neck, arms and hands are the same colour. No orange, yellow or red cast on the skin." 
2. **Wearing.** One line per garment: "The tee is exactly image 4: colour, neckline, sleeve length, print and its position." Then the fit in his size: "Medium on a slim build: shoulder seam on the shoulder, hem at the hip." Name what must **not** appear: "No logo that is not in the product photo."
3. **Doing.** One action with weight in it: mid-stride, leaning on a rail, pulling a chair, hand on a bag strap. Hands always busy or in pockets. Eyes off camera unless it is the portrait.
4. **Where and when.** A specific place and clock time from `LIBRARY.scenes`: "Al Fahidi lane, Dubai, 5:40 pm, December." Two or three true details of that place. People in the background, out of focus, never looking at camera.
5. **Light.** Default is neutral daylight: open shade or overcast, "no direct sun on him, no golden light, no warm glow". Golden hour, neon and coloured light only when Sai asks, because they tint his skin and neck. When there is a sun, one source, with direction: "Low sun from camera left, hard edge on his right cheek, long shadow falling right. Shade side stays dark." Feet cast a contact shadow.
6. **Camera and finish.** Distance and height: "Shot from 4 m at chest height, full body with headroom, subject about 70% of frame height." Then two honest flaws: "Slight motion blur in the back foot. Creases at the elbow and behind the knee." Name the lens: "50 mm lens, camera level, no wide-angle distortion" (a wide lens swells the head). Fix the colour: "Daylight white balance, about 5500 K: white things read as neutral white, not cream." End: "Unretouched skin with visible pores."

### Words that are banned

They pull every model toward the AI look: stunning, beautiful, perfect, flawless, hyperrealistic, ultra-realistic, photorealistic, 8K, masterpiece, cinematic, epic, dramatic, vibrant, stylish, refined, luxurious, editorial realism, award-winning, sharp focus on everything, glowing skin.

### Things that are always said

- Full body shots: "Head and both feet inside the frame."
- "No text, signs or lettering in the scene" unless the place needs one, and then spell it in quotes.
- "No beauty filter, no skin smoothing, no rim glow."
- Glasses: "clear lenses, his eyes visible through them, a small window reflection is fine."

## 6. Shot recipes

Per outfit: editorial, studio, real-life, macro. Plus one portrait per edition and one `onYou` per product.

| Shot | Distance | Light | Notes |
|---|---|---|---|
| **Editorial** | 4 to 6 m, full body | Scene's natural light, strong direction | The story's first frame. Pose from the top pin. |
| **Studio** | 4 m, full body, straight on | One large soft source camera left, light grey seamless paper, floor shadow | The truth shot for fit. Arms relaxed, no pose. This is also the base for `onYou`. |
| **Real-life** | 2 to 3 m, phone height | Whatever the place has: window, shop light, overcast | Looks like a friend took it. Slightly off-level, a bit of foreground. |
| **Macro** | 40 cm | Side light across the fabric | One detail: collar, cuff, print, shoe upper. Weave and stitching visible. No face needed. |
| **Portrait** | 1 m, chest up | Match one panel of `sai-ref-06-lighting` | Eyes to camera. The only shot where they are. |
| **onYou** | Studio base | Same as studio | See below. |

### onYou (one photo per product)

Cheapest and most faithful: edit, do not regenerate.

1. Take today's approved **studio** shot of the outfit that contains the product.
2. Reframe by category: tops = chest to hip, bottoms = waist to ankle, shoes = knee to floor at a low angle, extras = where it is worn.
3. Prompt: "Image 1 is the photo to keep. Change only the framing: crop to [region], camera at [height]. Keep his face, body, every garment and the light exactly as they are. The [product] must match image 2: colour, shape, print, sole."
4. For a product that is not in any of today's looks (store items): Virtual Try-On Space with the studio shot as the person photo and the product photo as the garment.

## 7. Worked example

Outfit: black crew tee, black slim jeans, white sneakers. Scene: Al Fahidi lane, golden hour. Assets in order: face crop, three-quarter ref, lighting ref, tee, jeans, sneakers, pin.

```text
The man in image 1. Same face, same loose dark curls, same light stubble, same round black glasses with clear lenses. Body, height and build as image 2. Where image 2 and image 1 disagree on hair, follow image 1. Light on his face behaves like the golden panel of image 3.

He wears the black crew-neck tee from image 4, the black slim jeans from image 5 and the white low sneakers from image 6. Each matches its photo exactly: colour, neckline, stitching, sole shape. Medium tee on a slim build, shoulder seam on the shoulder, hem at the hip. Jeans sit at the waist and break once on the shoe. No logos that are not in the product photos.

He is mid-stride toward camera right, left hand in his pocket, looking down the lane, not at the camera. Pose and framing only from image 7; ignore the person in it.

Al Fahidi lane, Dubai, 5:40 pm in December. Sand-coloured plaster walls, a wooden door, one parked bicycle. Two people far behind him, out of focus.

Low sun from camera left. Hard warm edge on his right cheek and shoulder, long shadow falling right, shade side stays dark. Contact shadow under both shoes.

Shot from 5 m at chest height. Full body, head and both feet inside the frame with headroom, subject about 70% of frame height. Slight motion blur in the back foot. Creases at the elbow and behind the knee. Unretouched skin with visible pores. Neutral colour. No text in the scene. No beauty filter, no rim glow.
```

## 8. Video

Two kinds, every edition: **one clip per drop** (5 seconds, `video` on the outfit) and **one opening film** (6 to 8 seconds, `splash.video`). Always from stills that already passed the checks.

### Drop clips

- Send the approved editorial still as `role: "start_frame"`. Nothing else. The face comes from the frame; extra references make it drift.
- The prompt describes **motion only**. Do not describe his face or clothes again.
- One action, one camera move, three beats in order. Start with "Open exactly on @image_1." (Kling 4.5 names the start frame `@image_1`; Kling 4.0 and Seedance name references by position: `@Image1`.)
- Keep his face toward camera within about 45 degrees. No spin, no walking away, no talking, no fast hands near the face.
- Sound: one line of ambience, "no music". The store plays it muted.
- Draft first. Watch it. Final only if it passes section 9. A Kling draft expires in one hour.

```text
Open exactly on @image_1. Handheld vertical shot. He takes two unhurried steps toward the camera along the lane; the camera eases back to keep him framed from mid-thigh up, with a little handheld sway. On the second step he lifts his right hand and pushes his glasses up, without stopping. He lets the hand drop and glances down the lane to camera right. Fabric moves with each step; shadows stay where the sun puts them. Street ambience, distant traffic, soft footsteps, no music.
```

Save as H.264 mp4 under 4 MB in `images/`, set `video` on that outfit.

### The opening film

It starts on Sai's own wardrobe and ends on today's best look. The reader scrubs it by scrolling, so it must be one slow, continuous push with no cut.

1. **Make the first frame.** An image, 9:16: his real wardrobe as an open rail or shelf, shot straight on from 3 m. Only pieces from `LIBRARY.wardrobe` plus today's picks, each matched to its product photo. Soft daylight from one side. No person.
2. **The last frame** is the approved editorial still of the strongest look.
3. **Generate** with a model that takes both: first frame as `start_frame`, last as `end_frame` (Kling 4.5 names them `@image_1` and `@image_2`). 8 seconds.
4. **Prompt the move only:**

```text
Open exactly on @image_1. One slow, steady push forward toward the rail, no cut. The hanging pieces sway slightly as the camera passes between them; the black tee and the jeans slide out of frame left and right. The camera keeps moving through the gap and the scene resolves into @image_2, arriving at full-body distance and settling. Constant speed, no shake, no zoom jump, no text. Silent.
```

5. If the model cannot bridge the two frames cleanly (the clothes melt, a face appears early), make two clips instead and never join them: use the rail push as the film and let the store's zoom do the hand-over.
6. Encode for scrubbing: `ffmpeg -i in.mp4 -an -vf scale=720:1280 -g 2 -crf 26 -movflags +faststart images/splash.mp4`. Under 6 MB. Save the first frame as `images/splash.webp` for `poster`.

## 9. Checks before a render is used

Look at every render at full size next to `sai-real-face-crop` and the product photos. Reject on any one:

- Face is not clearly him: jaw, nose, brows, curl, stubble.
- Glasses missing, wrong shape or tinted.
- A hand with the wrong finger count, or fused fingers.
- A garment differs from its product photo: colour, print, collar, sole.
- A logo or text that is not on the product.
- Head or feet cut. Not 9:16.
- Skin looks waxy, or there is a glow around him.
- Warm, orange or yellow cast on his skin, or the neck is a different colour from the face. Check: whites in the frame (sneakers, walls) must look white.
- Head too large or too tall for the body, neck long or thin, shoulders not clearly wider than the head. Compare against `sai-ref-11-fullbody` side by side.
- Light on him disagrees with the shadows in the scene.
- Video only: the face changes between first and last frame, or a limb bends wrong.

On a reject: change one thing (pose, distance, or swap the body ref), re-roll once. Two rejects on the same shot: try the second-opinion model. Still wrong: leave it out and let the engine use its crop. A missing shot is better than a wrong face.

## 10. Keep the prompts

Write every prompt that shipped to `prompts/log/YYYY-MM-DD.md`: shot, model, asset names in order, prompt, takes made, which take won. When Sai tags a look `ai-slop`, open that day's log first, find what was different, and add a dated line to the log below.

## Log

- 2026-12-19: File created from the Sloosh guides. Not yet proven on a live render. First run should compare one editorial shot written this way against the old method and note the result here.
- 2026-12-19: First live test, asked for by Sai. `muse-image-2`, 9:16, 2K, two takes, 0.3 credits. References in order: face crop, three-quarter, lighting sheet, tee, jeans, sneakers. Result against the checks: curls, glasses and stubble follow the real photo (the old render had the short spiky sheet hair); all three garments match their product photos, including the red stripe and wordmark on the sneakers (the old render showed a printed tee, cargo trousers and black sneakers); head and feet in frame; no stray text. Weak points: the golden light is glossier than a real phone photo, skin is a little smooth, and the sun direction did not follow the prompt exactly. Next time: pick an overcast or shade scene for the truth test, and name the shadow direction once, at the end. Sai saw both takes next to his real photo and said "Merge and use this": this method is the standard. Prompt in `prompts/log/2026-12-19.md`.
- 2026-12-19: Sai on the first test: warm tint on skin and neck, neck-to-body proportions off, "egghead". Second test fixed all three with: full-body ref in slot 2, explicit head/neck/shoulder lines, hair height capped, one even skin tone named, open-shade daylight, 5500 K white balance, 50 mm lens, lighting sheet left out. Same model, two takes, 0.3 credits. These are now part of the standard prompt and the checks. Example prompt in section 7 predates this; follow section 5 and `prompts/log/2026-12-19.md`.
