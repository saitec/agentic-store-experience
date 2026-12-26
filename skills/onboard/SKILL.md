---
name: onboard
description: Turn one voice note, WhatsApp message or spoken sentence from Sai into the saved profile, once, and use that profile for every later request. Read when Sai says who they are, what they wear, like or never want, their sizes, or asks for anything at all.
---

# Onboard once, use it forever

Sai talks for twenty seconds. After that nobody asks again.

## Three ways in, one profile

| Sai does | You get |
|---|---|
| holds the mic in the store | words, already saved in the profile. Nothing to do |
| the same, on a phone that cannot write speech down | a sound file. `node muse.mjs` writes it to `.muse/` and tells you to listen |
| sends you a voice note or a message on WhatsApp | the note itself, in your chat |

## When a voice note about them arrives

1. Write down every word. Do not tidy it.
2. Copy the saved profile into `.muse/profile.json` (`getFeedback`, date `2000-01-01`; nothing there: `{}`).
3. `node muse.mjs onboard "<every word>"`
4. Read what it prints against what was said. It knows common words only. "I live in linen" is yours to add: put "Linen" in `likes` in `.muse/profile.json`.
5. Something missing? Ask for all of it in **one** message: "Waist and shoe size, and I'm set." Then run it again with the answer.
6. Save the profile back as it tells you. The store opens on the boxes from then on, on every phone.
7. Answer in one line with the link: "Got it. Navy, straight jeans, no logos. Your boxes come tomorrow morning."

If you cannot play voice notes in this chat, say so, and ask Sai to hold the mic in the store or type it.

## When Sai asks for something

"I need a shirt for Friday."

1. Copy the profile and today's feedback into `.muse/`.
2. `node muse.mjs ask "I need a shirt for Friday"`
3. It prints who Sai is, the sizes, the likes and the never-list. Shop with all of it. **Do not ask for anything on that list.**
4. It leads the next edition as box 1, theme `asked`. Needed today? Pack and ship it now.

## Changing an answer

"I'm a large now" goes through `onboard` again. New words win over old ones. What was not mentioned stays.

## Never

- Never guess who Sai is, or a size. Missing is missing.
- Never write any of this in the repository: it is public. `.muse/` is ignored by git.
- Never turn a passing remark ("ugh, beige") into a rule without the word being about clothes they would wear.
