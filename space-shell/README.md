# Space shell

The exact shell Muse keeps in the Saitec space (slug `daily-wardrobe`). It only hosts the engine; the engine draws the whole store.

- `client/App.tsx`: loads the data (edition, library, face points), rewrites image paths, connects `feedback/<date>` to the actions, mounts the engine into `#app`.
- `client/api.ts`: the typed action client.
- `client/theme.css`: one line, so the page is white edge to edge.
- `server/actions.ts`, `server/schema.ts`: `getFeedback` and `saveFeedback`, one JSON row per edition date.

`../scripts/sync-from-github.mjs` copies the engine, `data/` and `images/` into `client/src/saitec/` every day.
