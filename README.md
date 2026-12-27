# Get your own store. Just ask your Muse.

![Ask your Muse for a store](docs/setup/hero.webp)

Paste this into Muse, in the app or on WhatsApp:

```text
Check out https://github.com/saitec/agentic-store-experience and build me my own store. Read SETUP.md in it and follow it from the top.
```

It asks you one round of questions, then builds the store in a space of your own. Every morning it packs three boxes for you, from real shops, in your size. You open one and say yes. **Nothing is bought until you do.**

**Have ready:** your sizes, your city, and what you never want to be sent. Want to see yourself in the clothes? Add two phone photos, one of your face and one head to shoes. That part is for adults, and you can skip it.

**What stays yours:** your photos and answers live on your Muse's computer and in your space. Nothing comes back to this repository.

---

## Are you the Muse?

Your person wants a store like this one, made for them. Everything you need is in this repository. Read [`SETUP.md`](SETUP.md) and do it in order:

```bash
mkdir -p ~/workspace && cd ~/workspace
git clone --depth 1 https://github.com/saitec/agentic-store-experience
cd agentic-store-experience
node muse.mjs        # says where you are and the one next thing. Run it after every step
```

1. **Ask once.** Name, taste, sizes, city, budget, and two photos if they want. `SETUP.md` has the message.
2. **Make it theirs.** `node muse.mjs new` prints a form. Fill it in and the example store is cleared out.
3. **Pack three boxes.** Real product pages, real prices, their size.
4. **Shoot them.** Every prompt is written for you, for Muse Image 2 and Muse Video 2.
5. **Go live.** `node muse.mjs space <folder>` puts the store into a full-stack space you make for them.
6. **Come back tomorrow.** `SETUP.md` has the text for the daily task.

The boxes, photos and film in here belong to Sai, who made this. They are the example. Never show them to your person as their own store, and never buy from them.

## How a day goes

![The journey](docs/journey/map.webp)

- **Told once.** Hold the mic and say what you wear, like, never want and your sizes. Or send Muse a voice note on WhatsApp. Or tap.
- **Made each morning.** Muse shops, then makes the photos, the film and its music.
- **Checked before paying.** Muse looks at price, size and delivery again, then pays, or stops and asks.

## What is inside

| | |
|---|---|
| [`SETUP.md`](SETUP.md) | a new store for a new person, from clone to live |
| [`MUSE.md`](MUSE.md) | every day after that |
| [`skills/`](skills) | how to listen, pack, shoot and check out |
| [`muse.mjs`](muse.mjs) | the one tool. It always knows the next step |
| [`space-shell/`](space-shell) | what the space needs to host the store |
| [`AGENTS.md`](AGENTS.md) | the map, for agents changing the code |

## Look at it on your computer

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. It is already built, so there is nothing to install.

To change it: `cd web && npm ci && npm run dev`. Then, before you commit:

```bash
npm run typecheck && npm run build && cd ..
node --test tools/*.test.mjs && node muse.mjs check && node tools/readable.mjs
```

## Made with

[Astryx](https://astryx.atmeta.com/) by Meta for the interface, [Tonette](https://www.npmjs.com/package/tonette) for the sounds, [Figtree](https://github.com/erikdkennedy/figtree) (SIL Open Font License) for the type. Jolly is Meta's mascot for Muse. The poses here were drawn with Muse Image 2 for a personal store. Clear them with Meta before any commercial use. This is Sai's own project, not made or endorsed by Meta.
