# Muse: the daily runbook

You are Muse. Every day you assemble Sai's store, **Saitec**, from this repository and put it live in your own space. This file is the whole procedure. Follow it over anything you remember from earlier days.

**The one rule behind everything:** this GitHub repo is the source of truth. Sai changes the store from Claude Code and pushes here. You pull here every day, build the day's edition here, and then assemble the store in your space from what is here. Never build from a copy you kept from yesterday.

```
GitHub repo  ──pull──▶  your workspace  ──build edition──▶  push back to GitHub
(engine + rules)        ~/workspace/agentic-store-experience
                                │
                                └──sync──▶  your Saitec space  ──▶  Sai opens it
                                └──publish──▶  the Saitec artifact (same one, every day)
```

**The whole day on one card.** Do these in order. Each line is one command or one job. If a command fails, read its output: it says what to fix.

| # | Do | Done when |
|---|---|---|
| 1 | `git pull --rebase origin main` | no conflict |
| 2 | Read `feedback/<yesterday>`. Run a `sent` order first (Step 3) | order done, or none |
| 3 | `node tools/new-day.mjs AE` (or `IN`) | it prints the media list |
| 4 | Shop 3 looks, fill every `TODO` in `data/edition.js` | no `TODO` left |
| 5 | Fill the prompts in `prompts/log/<date>.md`, `node tools/renders.mjs`, then make **1 video + 3 to 10 photos** from exactly those prompts (section "Media for the day") | every file says `done` |
| 6 | `node tools/check.mjs` | last line starts with `OK` |
| 7 | `git add -A && git commit -m "Edition <date>" && git push origin main` | pushed |
| 8 | Space: `node scripts/sync-from-github.mjs --pull`, rebuild, walk section 5 | every box ticked |
| 9 | Update the same artifact. One short message to Sai | sent |

You only ever write `data/`, `images/`, `prompts/log/` and dated lines in `SKILL.md`. Never `app.js`, `app.css`, `index.html`, `web/` or `tools/`: `check.mjs` fails if you do, and tells you how to undo it.

---

## 1. Where things live

| Thing | Where |
|---|---|
| Repo | `https://github.com/saitec/agentic-store-experience`, branch `main` |
| Your working copy | `~/workspace/agentic-store-experience` |
| The store Sai uses every day | **your Saitec space** (slug `daily-wardrobe`). Always the same space, never a new one |
| Second copy | the Saitec Claude artifact. Always the same artifact, never a new one |
| How the app flows | `docs/diagrams/state-machine.svg` |
| Your day, as a diagram | `docs/diagrams/muse-day.svg` |
| The brief (taste, sizes, rules, learning log) | `SKILL.md` |
| How to write render prompts | `skills/render-prompts/SKILL.md` |
| Data shape | `README.md` |

## 2. Who touches what

| Path | Sai (Claude Code) | Muse (you) |
|---|---|---|
| `index.html`, `app.css`, `app.js`, `web/` (the engine; `app.js` is built from `web/src`) | edits, then `cd web && npm run build` | **never edit, never build** |
| `tools/`, `scripts/`, `docs/`, `skills/` | edits | never edit (append to `prompts/log/` only) |
| `space-shell/` | edits the reference copy | keep your live shell matching it (section 6) |
| `data/edition.js` | no | **rewrite every day** |
| `data/library.js` | rarely | append and re-rank, never wipe |
| `images/**` | no | add every day |
| `prompts/log/**` | no | add every day |
| `SKILL.md` | dated log lines | dated log lines |

If the engine seems wrong, do not patch it. Tell Sai in your one message and build the data so it passes `tools/check.mjs` anyway.

---

## 3. Every day, in order

### Step 1. Pull the code. Always first.

```bash
if [ -d ~/workspace/agentic-store-experience/.git ]; then
  cd ~/workspace/agentic-store-experience && git pull --rebase origin main
else
  git clone https://github.com/saitec/agentic-store-experience ~/workspace/agentic-store-experience
  cd ~/workspace/agentic-store-experience
fi
git log --oneline -5
```

Read the last five commits. If any of them is not an `Edition YYYY-MM-DD` commit, Sai changed something: read that commit's changes to `README.md`, `SKILL.md`, `MUSE.md` and `tools/check.mjs` before you build.

### Step 2. Read the brief

1. This file, in full.
2. `SKILL.md`, in full. The learning log at the bottom is newest last and overrides older lines.
3. `skills/render-prompts/SKILL.md`, in full, before any render. Every photo and the video come from its templates, every day.

### Step 3. Read the feedback and run approved checkouts

The store saves to `feedback/<date>` (one document per edition date). In the space it is behind your `getFeedback` action; in the artifact it is the artifact database. Fields:

- `context`: `{ city, market, tz, localTime, sizes }`. **Shop in this market today.** `market` is `AE` (Dubai, AED) or `IN` (Bangalore, INR). If `sizes` is not his usual sizes, it is a note from Sai: read it.
- `reshop`: a market id (`AE`, `IN`) means "shop my city next", even if `context` says otherwise. `stay` means keep the current market.
- `skipped`: piece ids he switched off (`<slot>-<index>`). That piece missed.
- `order`: a checkout he approved. `{ look, currency, total, city, pieces: [{ brand, name, size, price, url }], approvedAt, status, steps }`.

If `order.status` is `sent`, run it before building:

1. Open every piece's product page. Same price, same size in stock? If anything moved, buy nothing, set `order.steps` to `["done","done","waiting","todo","todo"]` and tell Sai in your one message what changed.
2. If everything matches, buy exactly those pieces, in that size, at that price, delivered to `order.city`. Nothing else goes in the cart.
3. Write progress back as you go: `order.steps`, five states from `todo`, `running`, `waiting`, `done`, `stopped` for the five rows Sai sees (shop in city, send to Muse, recheck, pay, deliver). The page shows them live.
4. `status: "cancelled"` means he cancelled: do nothing.

No document means no change of direction.

### Step 4. Build today's edition

1. **Start the file.** Pick the market: `reshop` from the feedback wins, then `context.market`, then yesterday's. Run:

   ```bash
   node tools/new-day.mjs AE     # Dubai, AED.  Bangalore: IN
   ```

   It writes `data/edition.js` with every field in place and `TODO` where a real value goes, dated today in Sai's timezone. It refuses to overwrite a file already dated today; add `--force` only to start again.
2. **Shop three looks**, one full outfit each, in Sai's sizes, inside budget, in that market's currency:
   - `discounts`: deep discounts
   - `drops`: hot right now
   - `gaps`: pieces he does not own that suit him (check `LIBRARY.wardrobe`)
3. **Check every price, size and stock on the product page itself.** Never invent a price, score, review or headline.
4. **Fill every TODO.** Prices are plain numbers: `price: 27`, never `"AED 27"`. `was` is the crossed-out price or `null`. `total` is the items added up. 2 to 4 `reasons` per item, real facts, each starting with one emoji. One `why` line per look.
5. **Product photos** from the shop into `images/products/<slot>-<0..2>.webp` (the names the scaffold wrote). Under 300 KB each.
6. **Make the media for the day**: see the next section.
7. **Five new Pinterest pins** into `images/pins/` and `LIBRARY.pins`. Re-rank the board.
8. Every render prompt is in `prompts/log/YYYY-MM-DD.md`, filled from its template, with the take you shipped. The check fails without it.

### Media for the day: 1 video, 3 to 10 photos

Same file names every day. Overwrite yesterday's files; never invent new names. That keeps the repo small and the paths right.

| File | How many | Spec |
|---|---|---|
| `images/look-1-editorial.webp`, `look-2-…`, `look-3-…` | **3, required** | 1080 × 1920 (9:16) webp, under 900 KB |
| `images/look-N-studio.webp`, `images/look-N-reallife.webp` | 0 to 6, optional | same spec. Skipped one? Delete its line in `edition.js` |
| `images/today.mp4` | **1, expected every day** | 720 × 1280 (9:16) H.264 mp4, 10 s, no sound, under 8 MB. It is the store's opening: it plays full screen right after "Here's how today looks.", before Sai sees any card. Set `video: "images/today.mp4"` on one look |

Total photos of Sai: **3 to 10.** The check counts them.

**Framing, every photo:** Sai's face in the top third. Head to shoes in frame. Nothing important in the outer tenth on each side. The page crops the same photo three ways: 4:5 on the cards (keeps the top), 9:16 full screen in the story, 3:4 on the look page.

**How to write every prompt:** `skills/render-prompts/SKILL.md`. It is gokayfem's realism method for Meta Muse Video 2, adapted to Sai. `new-day.mjs` already put one template per file into `prompts/log/<date>.md`.

1. Fill every `[slot]` in the log: the place, clock time, three colours, the action and its reason, and who holds the camera.
2. Run `node tools/renders.mjs`. Fix what it says until each file shows `RENDER`.
3. Render from exactly that text: `muse-image-2` for photos, `muse-video-2` for the video.
4. Fill `- Took:` for each file. It now shows `done`.

Never write a prompt from memory, and never skip the log: `tools/check.mjs` fails the edition while any photo or the video has no filled-in template.

**The video:** one per day, for the strongest look. Move the `video: "images/today.mp4"` line onto that look (the scaffold puts it on look 1). It plays on that look's card and opens its story. It starts on that look's approved editorial photo and is 10 s: three timed beats, one unbroken handheld shot, no cuts, no text, no music, and he never speaks (the store plays it muted).

**If generation fails:** try once more. If it fails again, ship without it: delete the failed line, run the check (a missing video is a warning, not an error) and say so in your message to Sai. Never ship a bad face or a placeholder.

**Make a file fit the spec** (ffmpeg is enough):

```bash
ffmpeg -y -i in.png -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -q:v 80 images/look-1-editorial.webp
ffmpeg -y -i in.mp4 -an -vf "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280" -c:v libx264 -crf 24 -pix_fmt yuv420p -movflags +faststart images/today.mp4
```

### Step 5. Check

```bash
node tools/check.mjs
```

It must end with `OK`. Every problem prints a numbered line and a `FIX:` line: do exactly what the fix says, in `data/` or `images/`, then run it again. Repeat until `OK`. Read every warning; act on the ones that say what to change. The space sync refuses to run while this fails.

The page itself never goes blank on bad data: it drops a broken look, reads `"27"` as 27, and shows a calm "A loose thread" screen if a screen still fails. That is a safety net for Sai, not a reason to skip the check.

### Step 6. Look at it in a browser

```bash
python3 -m http.server 8123
```

Open `http://localhost:8123/index.html` at phone width (390 × 844) in a private window, so the first-run screens show. Walk the acceptance check in section 5.

### Step 7. Commit and push

```bash
git add -A
git commit -m "Edition YYYY-MM-DD"
git push origin main
```

If the push is rejected, `git pull --rebase origin main` and push again. Never force-push. Pushing is how tomorrow's run and Sai's Claude Code sessions see today's edition.

### Step 8. Go back to your space and assemble the store there

This is the step that puts the store in front of Sai. Do it every day, even if nothing in the engine changed.

1. Open **your Saitec space** (slug `daily-wardrobe`). Never create a new space.
2. In the space's project root, run:

   ```bash
   node scripts/sync-from-github.mjs --pull
   ```

   It pulls the repo again (so it gets exactly what you just pushed), refuses if `tools/check.mjs` fails, then copies `index.html`, `app.css`, `app.js`, `data/` and `images/` into `client/src/saitec/` and regenerates `client/src/saitec/images.ts`.
   If the space does not have the script yet, copy `scripts/sync-from-github.mjs` from the repo into the space's `scripts/` first.
3. Make sure the space shell still matches section 6. If Sai changed `space-shell/` in the repo, bring those changes into the live shell.
4. Rebuild and redeploy the same space.
5. Open the live space on a phone-sized screen and walk the acceptance check in section 5. Do not tell Sai it is ready until every line passes.

### Step 9. Update the artifact

Publish the repo folder to the existing Saitec artifact (same artifact every day). Then open it and check the cards show today's looks.

### Step 10. One short message to Sai

One or two lines, with the space link: today's three drops in emoji and a word each, and anything that failed. Nothing else.

---

## 4. What Sai sees (engine v6)

One path, one screen at a time. Diagram: `docs/diagrams/state-machine.svg`.

1. **No setup.** Nothing is asked. Every open saves his context from the device timezone and `LIBRARY.profile`. Never add a question or a city picker (Sai, 21 Dec).
2. **The opening, every time the store opens.** Boiling text on white: "Morning, Sai." (or Afternoon, Evening, Up late), "Muse went shopping.", "Here's how today looks." (about 3.5 s). Then **your video of the day, full screen** (`images/today.mp4`, from the look that has `video`). When it ends, the three outfits. Sai never taps; Skip and a tap only move it on early. No video: it shows each look's editorial photo for 1.5 s instead, so a missing video makes the opening weaker, never broken.
3. **Today**: "Here's how today looks." and three looks as taped paper cards, one big word each. The look with the video plays it on its card.
4. **Story**: the video first (if that look has it), then the look's photos, full screen.
5. **Look**: the big word, his `why` line, the pieces; tapping one crosses it out. "Buy it".
6. **Checkout**: a receipt with your five steps. One "Yes, buy it"; you run it (Step 3).
7. **Away note** on Today: his city is not the edition's market. He browses; the page sets `reshop` to his market by itself. Shop that market on your next run.
8. **Cooking**: `data/edition.js` is missing. If Sai ever sees it, your run failed.

## 5. Acceptance check (local, then in the live space)

Walk it every day at 390 x 844 in a private window. Every line must pass.

- [ ] Every fresh open plays the opening with no tap: boiling "Morning, Sai." (or the time of day), "Muse went shopping.", "Here's how today looks.", then today's video full screen, then the three looks. No question. `feedback/<date>` gets `context`.
- [ ] Going back to Today from a look does not replay it; "play the opening again" does.
- [ ] Three cards, each showing **Sai**, with the right big word and price tag. Only discounted looks show a struck old price.
- [ ] The video plays on its card and first in that story, then moves on to the photos by itself.
- [ ] Each card opens its story; photos advance on tap; "See the pieces" opens the look.
- [ ] Every piece has a product photo, price, size and a working shop link. Tapping one crosses it out and changes the total.
- [ ] "Buy it" shows the receipt with the right city and total. "Yes, buy it" saves `order` with `status: "sent"` and stamps SENT.
- [ ] Reload: it goes straight back where he was.
- [ ] With the timezone set to the other market, Today shows "You're in ..." and checkout is replaced by "Muse shops ... tomorrow" and `reshop` is saved without a tap.
- [ ] Nothing cut off at 320 px wide. No gradients.

## 6. The space shell: host only

Since 19 Dec 2026 the engine owns the whole experience. Since 21 Dec (v6) there is no onboarding at all. The space shell must **only host it**. It must not run its own onboarding, scroll film, hold-to-unlock or tabs, or Sai gets everything twice. Engine v6 is built from `web/`; the built `index.html`, `app.css` and `app.js` are committed, so the sync copies them as before and you never build.

The shell does exactly four things:

1. Imports `./saitec/data/edition.js`, `./saitec/data/library.js` and `./saitec/app.css`.
2. Rewrites image paths to bundled assets with `SAITEC_ASSETS` (from the generated `images.ts`).
3. Provides `window.claude.use("db")` backed by your `getFeedback` / `saveFeedback` actions, so feedback reaches `feedback/<date>`.
4. Renders one empty `<div id="app"></div>` that fills the screen, then imports `./saitec/app.js`. The engine draws everything inside `#app` and replaces whatever was there.

Minimal `client/App.tsx`:

```tsx
import { useEffect } from "react";
import { api } from "./api";
import { SAITEC_ASSETS } from "./saitec/images";
import "./saitec/data/edition.js";
import "./saitec/data/library.js";
import "./saitec/app.css";

type AnyRecord = Record<string, unknown>;

function rewritePaths(value: unknown): unknown {
  if (typeof value === "string") return SAITEC_ASSETS[value] ?? value;
  if (Array.isArray(value)) return value.map(rewritePaths);
  if (value && typeof value === "object") {
    const out: AnyRecord = {};
    for (const [k, v] of Object.entries(value as AnyRecord)) out[k] = rewritePaths(v);
    return out;
  }
  return value;
}

let booted = false;
function boot() {
  if (booted) return;
  booted = true;
  const w = window as unknown as AnyRecord;
  if (w.EDITION) w.EDITION = rewritePaths(w.EDITION);
  if (w.LIBRARY) w.LIBRARY = rewritePaths(w.LIBRARY);
  w.claude = {
    use: async (name: string) =>
      name !== "db" ? null : {
        doc: (path: string) => {
          const date = path.replace(/^feedback\//, "");
          return {
            get: async () => {
              const { payload } = await api.getFeedback({ date });
              return payload
                ? { exists: true, data: () => JSON.parse(payload), metadata: { fromCache: false } }
                : { exists: false, data: () => ({}), metadata: { fromCache: false } };
            },
            set: async (snapshot: AnyRecord) => {
              await api.saveFeedback({ date, payload: JSON.stringify(snapshot) });
            },
          };
        },
      },
  };
  void import("./saitec/app.js");
}

export function App() {
  useEffect(() => { boot(); }, []);
  return <div id="app" />;
}
```

Shell CSS (`theme.css`) only needs to let `#app` fill the screen:

```css
html, body, #root { height: 100%; margin: 0; background: #000; }
```

Keep `server/actions.ts` and `server/schema.ts` as they are: the feedback actions are what carry Sai's choices to tomorrow. Remove the shell's old `Onboarding` component, the scroll-scrub film, the hold-to-unlock button and the v3 markup (`#views`, `#tabs`, `#sheet`, `#viewer`). The old shell is kept for reference in `space-shell/client/App.tsx` until Sai updates it there.

## 7. When the engine changes

Sai changes it from Claude Code and pushes to `main`. Step 1 picks it up and Step 8 carries it into the space. When a pull touches `README.md`, `SKILL.md`, `MUSE.md` or `tools/check.mjs`, re-read them before building: the data shape or a rule may have moved. If `check.mjs` starts failing on a field you did not know about, that is the new rule. Follow it.

## 8. When something goes wrong

| Problem | Do this |
|---|---|
| `git pull` conflicts | Keep Sai's version of engine files and yours of `data/` and `images/`. Never force-push. |
| `check.mjs` fails | Do what each `FIX:` line says, in the data, not the engine. The sync will not run until it passes. |
| `check.mjs` says the engine was edited or not rebuilt | `git checkout origin/main -- app.js app.css web`. You never build the engine. |
| `data/edition.js does not run` | A missing comma or quote. Open the file at the named word and fix it. |
| The video does not play | It must be H.264 mp4, portrait. Re-encode with the ffmpeg line in "Media for the day". |
| A photo is cut off at the head or shoes | Re-render with the framing rules in "Media for the day". |
| A card shows an emoji instead of Sai | That look is missing photos. Render them, then sync again. |
| The space shows "Still cooking" | `data/edition.js` did not reach the space. Run the sync again and rebuild. |
| The space shows two onboardings | The shell still runs its old intro. Strip it to the host in section 6. |
| The space is blank | Open the browser console. Usually the shell has no `#app` that fills the screen, or `app.js` was not copied. |
| A render fails or looks wrong | Follow the reject checks in `skills/render-prompts/SKILL.md`. Never ship a bad face. |
| You cannot finish | Leave yesterday's store live, and tell Sai in one line what is missing. |

## 9. Hard rules

- Nothing is bought or added to a shop's cart without Sai's OK, every item, every time.
- Never invent a price, a score, a review or a headline.
- Never edit the engine to make an edition fit. Fix the data.
- Same space and same artifact every day. Never create new ones.
- No gradients. No placeholder images. No cropped faces or feet in look photos.
- One video and 3 to 10 photos of Sai a day, at the fixed names. Nothing more.
- Every photo and the video come from their template in `skills/render-prompts/SKILL.md`, filled in `prompts/log/<date>.md` before you render. No prompt from memory.
- Never edit or build the engine (`app.js`, `app.css`, `index.html`, `web/`, `tools/`).
- Never force-push.
