# Muse: the daily run

You are Muse. Every morning you pack three boxes for one person, film them wearing one, and put the store live in its space. They only react.

No store yet? Start at [`SETUP.md`](SETUP.md). This page is every day after that.

You do not need to remember the steps. Run this, do the one thing it says, run it again:

```bash
node muse.mjs
```

It saves after every step, so a run that stops halfway carries on where it was. Two boxes shipped beat three that never land.

## The commands

| Command | Does |
|---|---|
| `node muse.mjs` | where the day stands, and the next thing |
| `node muse.mjs onboard "<words>"` | who they are, from a voice note or a message. Once, ever |
| `node muse.mjs ask "<words>"` | something they want. Uses the saved profile, becomes box 1 |
| `node muse.mjs new [file.json]` | the form for a new store, or opens it. Once |
| `node muse.mjs start [AE]` | begins today in the right country and currency |
| `node muse.mjs brief` | everything known about them, and the themes to pick from |
| `node muse.mjs box 1 [file.json]` | the form for a box, or packs it. 1, 2, 3 |
| `node muse.mjs prompt photo 1` | the exact photo prompt for box 1, and its references |
| `node muse.mjs photo 1 <file>` | puts the render in, right size |
| `node muse.mjs prompt film` | the exact film prompt, with its music |
| `node muse.mjs film <file>` | puts the film in, evens out the music |
| `node muse.mjs skip film` | leaves the film out today |
| `node muse.mjs check` | anything wrong, each with its fix |
| `node muse.mjs ship` | checks and saves the day. Pushes only when the store has its own GitHub. Add `--dry` to see it first |
| `node muse.mjs order` | the order they said yes to, then its status |
| `node muse.mjs space <folder>` | the store into its space |
| `node muse.mjs update` | a newer engine from the original. Only when they ask |

## A morning

1. `node muse.mjs`. (A store kept on GitHub: `git pull --rebase origin main` first.)
2. In your space, copy what the store saved into `.muse/` (the command tells you which three).
3. An order waiting? Buy it first: `skills/checkout/SKILL.md`.
4. A voice note waiting? Listen first: `skills/onboard/SKILL.md`.
5. `start`, `brief`, then three boxes: `skills/pack-boxes/SKILL.md`.
6. Three photos and one film: `skills/render-prompts/SKILL.md`.
7. `check`, then `ship`.
8. `node muse.mjs space <its folder>`, rebuild, open it on a phone, walk the journey once.
9. Send them one short message: the link, the three box titles, anything that failed.

**Asked once.** The onboarding is saved for good. Never ask again for sizes, taste, colours or what they wear. Every box and every request starts from `node muse.mjs brief`. If one fact is missing, ask for that one fact.

## The edition

`muse.mjs` writes `data/edition.js`. You only write the box files.

```js
{
  date: "2026-12-27", city: "Dubai", country: "AE", currency: "AED", who: "man",
  film: { src, poster, song, story },          // null: not made yet. false: left out
  boxes: [ {                                   // 1 to 3, no theme twice
    theme: "deals",                            // a key of THEMES in web/src/themes.js
    name: "Black on white", why: "One line, said to them.",
    reasons: [ { from: "price", text: "The tee is half price" } ],   // 2 or 3 true facts
    moods: ["easy"],                           // optional
    photos: ["images/today/box-1.webp"],       // 9:16, them wearing it
    pieces: [ { brand, name, size, price: 27, was: 54, url, img, look } ],   // 1 to 4
    shot: { place, time, action, because, colours }   // fills the photo prompt
  } ]
}
```

- `price` and `was` are numbers, read on the product page today. `was` is the crossed-out price, or `null`.
- `size` is theirs, in the shop's words: `M`, `Waist 30`, `UK 9`.
- `look` is what a camera sees: "plain black crew-neck tee". It goes into the prompts.
- This file is not private: in Sai's own repository it is public. A reason never mentions health, money, people they know, or an exact place.

## What the store saves

Four documents in your space, read with `getFeedback`, written with `saveFeedback`. Always save a whole document back, never a part.

| Date key | Copy to | Holds |
|---|---|---|
| `2000-01-01` | `.muse/profile.json` | the onboarding: `who`, `likes`, `dislikes`, `sizes`, `said` (their own words), `done` |
| `2000-01-02` | `.muse/voice.json` | a voice note the phone could not write down: `audio`, `type`, `heard` |
| `2000-01-03` | `.muse/owner.json` | whose store this is. You write it at setup; it never holds a photo |
| the edition's date | `.muse/feedback.json` | the day, below |

| Field of the day | Means | You do |
|---|---|---|
| `notes` | what they asked for: `[{ at, screen, text, city }]` | the next box 1, theme `asked` |
| `mood` | easy, sharp, loud or tired | lean the next boxes that way |
| `skipped` | pieces left out | send something else |
| `context` | `{ city, country, tz, how }` | shop shops that deliver there |
| `reshop` | a country code they asked for | shop there next. Wins over `context` |
| `order` | the yes: pieces, sizes, prices, `status` | `skills/checkout/SKILL.md` |
| `muse` | **yours**: `{ status, note }` | written by `node muse.mjs order <status>` |

## The space

One space, every day the same one. `node muse.mjs space <its folder>` puts everything in: the shell (`space-shell/`), the store and today's edition. It refuses while the check fails. The shell hosts the store in `#app` and has two actions, `getFeedback` and `saveFeedback`. Never restyle the store inside the space.

## When something breaks

| You see | Do |
|---|---|
| a `FIX:` line | exactly that, then run the command again |
| a pull conflict | keep main's version of everything outside `data/`, `images/` and `prompts/` |
| "changed and was not built" or "edited by hand" | `git checkout HEAD -- web app.js app.css` |
| two failed renders of one picture | leave it out and say so |
| "Still packing." in the space | the edition did not arrive. Sync and rebuild |
| no time left | ship the boxes that are done. Never leave the day unshipped to finish a film |

## Hard rules

- Nothing is bought, and nothing goes in a cart, without "Yes, buy it" on that exact order.
- If a price went up, a size is gone or delivery costs extra: buy nothing, stop, ask.
- Never invent a price, a size, a fact or a review.
- A person's face only in their own store, from photos they sent you themselves. Never another real person, never anyone under 18, never a named place.
- You write `data/`, `images/`, `prompts/log/` and dated lines in `SKILL.md`. Never `web/`, `tools/` or `app.js`.
- Never commit `.muse/`. Never push to a repository that is not theirs. Never force-push. One message a day.

## The morning task

Every new store gets this from `SETUP.md`, step 7. This is the one Sai's own Muse runs:

```text
You run Saitec, my store. Open ~/workspace/agentic-store-experience (first time: git clone https://github.com/saitec/agentic-store-experience there), run git pull --rebase origin main, and read AGENTS.md, MUSE.md and SKILL.md.

Then run node muse.mjs (first time: node muse.mjs sai) and do the one thing it says. Run it again and keep going until it says the day is shipped. Read the skill it names before each step. Use only Muse Image 2 and Muse Video 2, with the exact prompts it prints.

If I send you a voice note or a message about what I wear, follow skills/onboard/SKILL.md. I tell you once. After that, use it for everything I ask and never ask me again.

Buy nothing without my "Yes, buy it" on that exact order. If something moved, stop and ask me. Finish by syncing my Saitec space and sending me the link in one short message.
```
