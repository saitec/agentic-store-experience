# Space shell

What a Muse space needs to host the store. It only hosts: the engine draws every screen. `node muse.mjs space <folder>` copies it in, along with the store and today's edition. The steps around it: [`SETUP.md`](../SETUP.md), step 5.

| File | Goes to | Does |
|---|---|---|
| `client/App.tsx` | `client/src/App.tsx` | loads the data, points image paths at the bundled files, connects `feedback/<date>` to the actions, starts the engine in `#app` |
| `client/api.ts` | `client/src/api.ts` | the typed action client |
| `client/theme.css` | `client/src/theme.css` | one line, so the page is white edge to edge |
| `server/actions.ts` | `server/src/actions.ts` | `getFeedback` and `saveFeedback`, one JSON row per date |
| `server/schema.ts` | `server/src/schema.ts` | the one table, `feedback` |

`saitec` in `client/src/saitec/` is only a folder name. The name on the store comes from `store` in `data/library.js`.
