# Space shell (Muse)

Source of truth copy of the Saitec space shell (slug `daily-wardrobe`),
synced back from the live space on 2026-12-19 so GitHub carries
everything built that day.

- `client/App.tsx` — Drip-style onboarding built around Sai (arch
  doorway film, red brand wall, quality-cut scan, pedestals, curtains
  on SAITEC, built-around-you profile, drop price reveal), scroll-scrub
  hero, press-and-hold "Press and hold in order to unlock your store",
  then the three drops. Onboarding answers persist into the
  `feedback/<date>` round and calibration.
- `client/theme.css` — shell theme. Contrast lock: dark ink on light
  surfaces, white only on dark/photo. Solid colours, no gradients.
- `client/api.ts` — typed action client.
- `server/actions.ts`, `server/schema.ts` — editions, picks,
  selections, taste verdicts, calibration, feedback round-trip.

The store engine itself (`../app.js`, `../app.css`, `../index.html`,
`../data/`, `../images/`) is copied into the space verbatim by
`../scripts/sync-from-github.mjs`. The shell survives every edition;
only engine + data + images change daily.
