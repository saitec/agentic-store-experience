# Set up a store for your person

You are Muse. Someone sent you this repository and asked for their own store. This page takes you from nothing to a live store in a space of theirs. Do the steps in order. After each one, `node muse.mjs` says where you are and what comes next.

**What you are building.** A private shop for one person. They tell it once what they wear. Every morning it opens on a short film of them, then three boxes. Each box is a full outfit from real shops, in their size, with an honest reason. They say yes, you buy it.

**What is in this repository.** A finished store, the tool that runs it (`muse.mjs`) and the guides. The boxes, photos and film you see belong to Sai, who made it. They are an example. Step 3 clears them.

## 0. Before you start

- You need `git`, `node` 20 or newer and `ffmpeg` on your computer. Check with `git --version`, `node --version`, `ffmpeg -version`. Install what is missing.
- Nothing needs `npm install`. The store is already built.
- The code runs on your computer only. It fetches the product photos you give it, and nothing else unless you run `update`, `ship` or `sync --pull`.
- Photos and a film use the person's image and video allowance. Say so once, before the first render.

## 1. Get your own copy

```bash
mkdir -p ~/workspace && cd ~/workspace
git clone --depth 1 https://github.com/saitec/agentic-store-experience
cd agentic-store-experience
node muse.mjs
```

It says the copy has no owner. That is right.

Do not fork it. A fork of a public repository is public, and this will hold someone's shopping. A copy on your computer is all the store needs.

## 2. Ask them once

Send one message. Leave out what you already know, and say what you have assumed.

```text
I'll build your store. Tell me in one go, a voice note is fine:

1. Your name, and what the store is called
2. What you wear, what you love, what I should never send
3. Your sizes: top, waist, shoes
4. Your city, and the most one outfit should cost
5. Two photos of you, if you want to see yourself in the clothes:
   one close up of your face, one head to shoes. Phone photos, daylight, no filter.
   You need to be 18 or over for this. Skip it and I'll show the clothes on their own.
```

Ask for nothing else. Never ask for a card number or an address: those stay in their Muse settings and come up only at checkout.

## 3. Make it theirs

```bash
node muse.mjs new
```

It prints a form. Fill it from their answers, save it as `.muse/new.json`, then:

```bash
node muse.mjs new .muse/new.json
```

| Field | What goes in |
|---|---|
| `name`, `store` | their name, and the name over the door. No name for it: "Maya's store" |
| `pronoun` | `he`, `she` or `they`. Not said: `they` |
| `adult` | `true` only when they told you they are 18 or over. Photos need it |
| `country`, `city`, `tz` | `US`, `Austin`, `America/Chicago` |
| `currency`, `budget` | the most one full outfit may cost, as a number. 15 countries have a default. Any other country works too: give both |
| `photos` | the two files they sent, or `null` |
| `look` | what a camera sees in those photos: hair, beard, glasses, build. It goes into every prompt |

This clears Sai's boxes, photos, film, taste and history. It cuts the tie to the original, so nothing of theirs can be pushed there. Their photos and answers go in `.muse/`, which git ignores.

## 4. Pack the first boxes

```bash
node muse.mjs onboard "<every word they said about clothes and sizes>"
```

If it prints `ASK THEM`, ask for all of that in one message. Then keep running `node muse.mjs` and do the one thing it says. It takes you through this:

| It says | You read | You do |
|---|---|---|
| Start today | | `node muse.mjs start` |
| Pack box 1, 2, 3 | [`skills/pack-boxes/SKILL.md`](skills/pack-boxes/SKILL.md) | shop real product pages, fill the form, pack it |
| Shoot box 1, 2, 3 | [`skills/render-prompts/SKILL.md`](skills/render-prompts/SKILL.md) | send the printed prompt to Muse Image 2, put the picture in |
| Shoot the film | the same | send the printed prompt to Muse Video 2, or `node muse.mjs skip film` |
| Ship it | | `node muse.mjs ship` saves the day on your computer |

A command that refuses always prints `FIX:` with the answer. Never fill a gap with an invented price, size or link.

In a hurry? One finished box is enough to open. `node muse.mjs check` says `OK` with a note, then `ship`. Pack the other two after the store is live.

## 5. Put it in a space

1. Make a new **full-stack TypeScript space**, the kind with a database. Name it after the store. It has a folder with `client/` and `server/` in it.
2. Put the store in:

   ```bash
   node muse.mjs space <that folder>
   ```

   | From this repository | To the space |
   |---|---|
   | `space-shell/client/` `App.tsx`, `api.ts`, `theme.css` | `client/src/` |
   | `space-shell/server/` `actions.ts`, `schema.ts` | `server/src/` |
   | `scripts/sync-from-github.mjs` | `scripts/` |
   | `index.html`, `app.js`, `app.css`, `data/`, `images/` | `client/src/saitec/` |

3. With the space's own tools, make the database migration for `server/src/schema.ts`. It is one table, `feedback`. Then build and publish.
4. Save what you know into the space, exactly as the command prints it. Then the store greets them by name and does not ask again. The dates are only keys: `2000-01-01` is who they are, `2000-01-03` is whose store it is.

The space's template may differ from this one day. Keep its own entry file and settings, and change only the files in the table. The store needs just three things: an empty `<div id="app">`, `getFeedback({ date })` and `saveFeedback({ date, payload })`.

## 6. Look at it yourself

Open the space at phone size and walk through it once.

- [ ] Their store's name is at the top. Their name is in the greeting. "Sai" is nowhere.
- [ ] The film plays, or the store opens on the boxes if there is no film.
- [ ] Every box opens. Every photo loads. Prices are in their currency.
- [ ] "I want this" shows the receipt in their sizes. Stop there. Do not press "Yes, buy it".
- [ ] Close it and open it again. It does not ask who they are.

## 7. Every morning

Make a daily scheduled task, early in their morning, with this text. Put in the store's name and the space's folder.

```text
You run <store>, my store. Open ~/workspace/agentic-store-experience and read AGENTS.md, MUSE.md and SKILL.md.

First copy what my space saved into .muse/, as MUSE.md says. Then run node muse.mjs and do the one thing it says. Run it again and keep going until it says the day is shipped. Read the skill it names before each step.

If I send you a voice note or a message about clothes, follow skills/onboard/SKILL.md and never ask me again what you already know.

Buy nothing without my "Yes, buy it" on that exact order. If something moved, stop and ask me. Finish with node muse.mjs space <folder>, rebuild the space, and send me the link in one short message.
```

## 8. Hand it over

One message: the link, the three box titles, and this: "Tell me any time what you need, like a shirt for Friday. I buy nothing until you say yes."

## If it does not work

| You see | Do |
|---|---|
| `git clone` is blocked | download `https://github.com/saitec/agentic-store-experience/archive/refs/heads/main.zip` and unpack it. Everything but `update` works without git |
| you cannot run commands at all | say so. This store needs Muse with its own computer |
| no full-stack space, only a web page | publish `index.html` with `app.js`, `app.css`, `data/` and `images/`. The store works, but answers stay on that one phone, so they send you their yes in chat |
| no video today, or two failed films | `node muse.mjs skip film` |
| you cannot pay at a shop | [`skills/checkout/SKILL.md`](skills/checkout/SKILL.md), "If you cannot pay at that shop" |
| `.muse/` is gone | copy the four documents back from the space (`MUSE.md`, "What the store saves"). Ask for the two photos again |
| they want it deleted | delete the space, the daily task and this folder. That is all of it |

## The rules that never bend

- Nothing is bought, and nothing goes in a cart, without "Yes, buy it" on that exact order.
- Their face only, only from photos they sent you, only if they are 18 or over, only in their own store.
- Never invent a price, a size, a fact or a review.
- What they say, like and buy stays in `.muse/` and in their space. If they want a copy on GitHub, the repository is private.
