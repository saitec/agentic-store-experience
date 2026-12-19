# Daily prompt for Muse

Paste this into Muse as the daily routine (every day, 9:00 local, so the store is live by 9:30).

```text
Assemble my Saitec store for today.

1. Pull the code first, every day:
   if ~/workspace/agentic-store-experience exists: cd there and run `git pull --rebase origin main`
   otherwise: git clone https://github.com/saitec/agentic-store-experience ~/workspace/agentic-store-experience
2. Read MUSE.md in full and follow it step by step. It is the whole procedure. Then read SKILL.md and skills/render-prompts/SKILL.md.
3. Read my feedback from yesterday (feedback/<yesterday>, field "round") and let it change today's picks.
4. Build today's edition in the repo: three drops (deep discounts, hot right now, new for me), real prices checked on the product page, product photos saved locally, photos of me in every look and every piece, real reasons for each piece.
5. Run `node tools/check.mjs` until it prints OK, check it in a browser at phone width, then commit "Edition YYYY-MM-DD" and push to main.
6. Go back to my Saitec space (never a new one). Run `node scripts/sync-from-github.mjs --pull`, keep the shell as a host only (MUSE.md section 6), rebuild the space, and walk the acceptance check in MUSE.md section 5 on the live space.
7. Update my existing Saitec artifact too.
8. Send me one short message with the space link and anything that failed.

Never buy anything or add to a cart without my OK. Never invent a price, score or headline. Never force-push.
```
