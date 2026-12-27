---
name: onboard
description: Turn one voice note, WhatsApp message or spoken sentence from your person into the saved profile, once, and use that profile for every later request. Read when someone says who they are, what they wear, like or never want, their sizes, or asks for anything at all.
---

# Onboard once, use it forever

They talk for twenty seconds. After that nobody asks again.

## Three ways in, one profile

| They do | You get |
|---|---|
| hold the mic in the store | words, already saved in the profile. Nothing to do |
| the same, on a phone that cannot write speech down | a sound file. `node muse.mjs` writes it to `.muse/` and tells you to listen |
| send you a voice note or a message on WhatsApp | the note itself, in your chat |

## When a voice note about them arrives

1. Write down every word. Do not tidy it.
2. Copy the saved profile into `.muse/profile.json` (`getFeedback`, date `2000-01-01`; nothing there: `{}`).
3. `node muse.mjs onboard "<every word>"`
4. Read what it prints against what was said. It knows common words only. "I live in linen" is yours to add: put "Linen" in `likes` in `.muse/profile.json`.
5. Sizes are saved the UK way for shoes and in inches for the waist. It turns a US shoe size into UK once it knows men's or women's (one less, two less). Said in EU sizes or centimetres: convert it with the shop's own size chart, and tell them what you wrote down.
6. Something missing? Ask for all of it in **one** message: "Waist and shoe size, and I'm set." Then run it again with the answer.
7. Save the profile back as it tells you. The store opens on the boxes from then on, on every phone.
8. Answer in one line with the link: "Got it. Navy, straight jeans, no logos. Your boxes come tomorrow morning."

If you cannot play voice notes in this chat, say so, and ask them to hold the mic in the store or type it.

## When they ask for something

"I need a shirt for Friday."

1. Copy the profile and today's feedback into `.muse/`.
2. `node muse.mjs ask "I need a shirt for Friday"`
3. It prints who they are, the sizes, the likes and the never-list. Shop with all of it. **Do not ask for anything on that list.**
4. It leads the next edition as box 1, theme `asked`. Needed today? Pack and ship it now.

## Changing an answer

"I'm a large now" goes through `onboard` again. New words win over old ones. What was not mentioned stays.

## Never

- Never guess who they are, or a size. Missing is missing.
- Never write any of this in the repository. `.muse/` is ignored by git.
- Never turn a passing remark ("ugh, beige") into a rule without the word being about clothes they would wear.
