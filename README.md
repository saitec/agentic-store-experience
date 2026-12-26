# Saitec

A store where the agent does the shopping. Muse packs three boxes a day for one person. They watch a ten-second film of themselves, open a box and say yes.

![The journey](docs/journey/map.webp)

- **Told once.** Hold the mic and say what you wear, like, never want and your sizes. Or send Muse a voice note on WhatsApp. Or tap. It is saved and used for everything after.
- **Made each morning.** The film, its music and every photo come from Muse Video 2 and Muse Image 2.
- **Nothing bought without a yes.** Muse checks price, size and delivery again, then pays or stops and asks.

## See it

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. `app.js` and `app.css` are built and committed, so there is nothing to install.

## Change it

```bash
cd web && npm ci && npm run dev
```

```bash
npm run typecheck && npm run build
```

```bash
cd .. && node --test tools/*.test.mjs && node muse.mjs check && node tools/readable.mjs
```

[`AGENTS.md`](AGENTS.md) is the map of the repository. [`MUSE.md`](MUSE.md) is the daily run, with the prompt to paste into Muse.

## Made with

[Astryx](https://astryx.atmeta.com/) by Meta for the interface, [Tonette](https://www.npmjs.com/package/tonette) for the sounds, [Figtree](https://github.com/erikdkennedy/figtree) (SIL Open Font License) for the type. Jolly is Meta's mascot for Muse. The poses here were drawn with Muse Image 2 for this personal store. Clear them with Meta before any commercial use.
