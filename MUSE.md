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

---

## 1. Where things live

| Thing | Where |
|---|---|
| Repo | `https://github.com/saitec/agentic-store-experience`, branch `main` |
| Your working copy | `~/workspace/agentic-store-experience` |
| The store Sai uses every day | **your Saitec space** (slug `daily-wardrobe`). Always the same space, never a new one |
| Second copy | the Saitec Claude artifact. Always the same artifact, never a new one |
| How the app flows | `docs/diagrams/state-machine.svg` |
| The brief (taste, sizes, rules, learning log) | `SKILL.md` |
| How to write render prompts | `skills/render-prompts/SKILL.md` |
| Data shape | `README.md` |

## 2. Who touches what

| Path | Sai (Claude Code) | Muse (you) |
|---|---|---|
| `index.html`, `app.css`, `app.js` (the engine) | edits | **never edit** |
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
3. `skills/render-prompts/SKILL.md`, before any render.

### Step 3. Read yesterday's feedback

The store saves Sai's choices at `feedback/<yesterday>` (field `round`). In the space it is behind your `getFeedback` action; in the artifact it is the artifact database. It holds:

- a verdict per look: `accept` 😍, `maybe` 🤔, `reject` 👎, plus tags such as `ai-slop`, `too-generic`, `off-brand`, `too-pricey`
- `direction`: `on_track` (more like this), `refine` (close), `rethink`
- `bag`: what he picked, with prices and links

Let it change today. Rejected looks and tags are things to avoid. No round means no change of direction.

### Step 4. Build today's edition

All of this happens in your working copy.

1. **Three drops**, one full outfit each, in Sai's sizes, inside budget, for the market he is in (Dubai = AED, Bangalore = INR):
   - `discounts`: deep discounts
   - `drops`: hot right now
   - `gaps`: pieces he does not own that suit him (check `LIBRARY.wardrobe`)
2. **Check every price, size and stock** on the product page itself. Never invent a price, score, review or headline.
3. **Product photos** saved locally in `images/products/`. Remote images do not load in the artifact.
4. **Photos of Sai**, made with the render skill: for each look an `editorial`, a `studio` and a `realLife` shot (9:16), and for each item an `onYou` shot of him wearing that piece. Every look needs its own photos: a card without them shows an emoji instead of Sai.
5. **2 to 4 `reasons` per item** and one `why` line per look, for the "Why it's a good buy" fold. Real facts only.
6. **Optional opening clip** for the hold screen: `splash: { video, poster }`, silent, 9:16, under 6 MB, local path. Skip it rather than ship a bad one.
7. **Five new Pinterest pins** into `images/pins/` and `LIBRARY.pins`. Re-rank the board.
8. Log every render prompt in `prompts/log/YYYY-MM-DD.md`.

Write `data/edition.js` (shape in `README.md`) and update `data/library.js`. All paths are local (`images/...`).

### Step 5. Check

```bash
node tools/check.mjs
```

It must end with `OK`. Fix every `ERROR` in the data. Read every warning. The space sync refuses to run while this fails.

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

## 4. What Sai sees (engine v4)

One state machine, one screen at a time. Diagram: `docs/diagrams/state-machine.svg`.

1. **Onboarding**, first visit only: three screens, skippable.
2. **Hold**, once per edition: today's photo (or the `splash` clip) full screen. He presses and holds anywhere for 0.7 s, a ring fills, the store opens.
3. **Three cards**: deals, hot, new for you. Swipe, tap to open.
4. **Look page**: photos as a story, the pieces with +, one "Why it's a good buy" fold, 😍 🤔 👎, next drop.
5. **Bag**: Shop ↗ links (the store never buys), "How was today?", Send to Muse.
6. **Done**: confetti and a summary.
7. **Cooking**: shown when `data/edition.js` is missing. If Sai ever sees it, your run failed.

## 5. Acceptance check (local, then in the live space)

Walk it every day. Every line must pass.

- [ ] Fresh visit opens on onboarding, "Hi Sai 👋" with his portrait. Skip works.
- [ ] Hold screen shows today's date and today's photo. Letting go early springs back with "Almost". Holding opens the cards.
- [ ] Three cards, each showing **Sai** (not an emoji), with the right emoji, name and price. Only the deals card has the orange % badge.
- [ ] Each card opens its look page. Story photos advance. Every piece has a product photo, a price, a size and a working shop link.
- [ ] "Add the look" fills the bag, the bag count goes up, Undo works.
- [ ] Bag totals are right. Send to Muse lands on Done.
- [ ] Reload the page: it goes straight to the cards (no second onboarding or hold that day).
- [ ] Only one onboarding and one hold appear. If you see two, the shell is still running its old intro (section 6).
- [ ] No dark text on dark photos, no gradients, nothing cut off at 320 px wide.

## 6. The space shell: host only

Since 19 Dec 2026 the engine owns the whole experience, including onboarding and the hold. The space shell must **only host it**. It must not run its own onboarding, scroll film, hold-to-unlock or tabs, or Sai gets everything twice.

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
| `check.mjs` fails | Fix the data, not the engine. The sync will not run until it passes. |
| A card shows an emoji instead of Sai | That look is missing photos. Render them, then sync again. |
| The space shows "Still cooking" | `data/edition.js` did not reach the space. Run the sync again and rebuild. |
| The space shows two onboardings or two holds | The shell still runs its old intro. Strip it to the host in section 6. |
| The space is blank | Open the browser console. Usually the shell has no `#app` that fills the screen, or `app.js` was not copied. |
| A render fails or looks wrong | Follow the reject checks in `skills/render-prompts/SKILL.md`. Never ship a bad face. |
| You cannot finish | Leave yesterday's store live, and tell Sai in one line what is missing. |

## 9. Hard rules

- Nothing is bought or added to a shop's cart without Sai's OK, every item, every time.
- Never invent a price, a score, a review or a headline.
- Never edit the engine to make an edition fit. Fix the data.
- Same space and same artifact every day. Never create new ones.
- No gradients. No placeholder images. No cropped faces or feet in look photos.
- Never force-push.
