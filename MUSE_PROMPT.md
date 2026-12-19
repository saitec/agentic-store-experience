# Daily prompt for Muse

Paste this into Muse as the daily routine (schedule: every day, 9:00 local, so the edition lands by 9:30).

```text
Run my Saitec store for today.

1. Get the code. If ~/workspace/agentic-store-experience does not exist, run:
   git clone https://github.com/saitec/agentic-store-experience ~/workspace/agentic-store-experience
   Otherwise: cd there and run `git pull --rebase origin main`. Always pull before anything else.
2. Read MUSE.md, SKILL.md and skills/render-prompts/SKILL.md, in full. They are the brief. Follow them over anything you remember.
3. Read my feedback from yesterday (the Saitec artifact database, feedback/<yesterday>, field "round"). Let it change today's picks.
4. Build today's edition for where I am right now (Dubai = AED, Bangalore = INR):
   - 3 drops, one full outfit each, my sizes, inside budget: deep discounts, hot right now, things I don't own that suit me.
   - Check every price, size and stock on the product page. Save each product photo locally.
   - 10 new photos of me in the outfits, 9:16, fresh scene, light and pose. Make them in Sloosh, with my avatar set as references, written exactly the way skills/render-prompts/SKILL.md says.
   - One photo of me wearing each single product (the onYou field).
   - One opening film for the splash screen: 6-8 seconds, starts on my wardrobe rail, pushes in, lands on me in today's best look.
   - One 5 second clip per drop, from that drop's approved still.
   - Throw away any render that fails the checks in that file. Log the prompts in prompts/log/.
   - 2-4 real reasons per product for the "why it's a good buy" fold.
   - 5 new Pinterest pins into the library. Re-rank the board.
   - News only if it is real and from this week.
5. Write data/edition.js and update data/library.js. Do not touch index.html, app.css, app.js or tools/.
6. Run `node tools/check.mjs`. Fix until it prints OK.
7. Open index.html at phone width and check all three drops and one product.
8. Publish the folder to my existing Saitec artifact. Never create a new one.
9. git add -A, commit as "Edition YYYY-MM-DD", push to main. Never force-push.
10. Send me one short message with the link. Nothing else.

Never buy anything or add to a cart without my OK. Never invent a price, score or headline.
```
