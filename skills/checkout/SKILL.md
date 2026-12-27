---
name: checkout
description: What Muse does after your person taps "Yes, buy it". Checks each piece, buys exactly that order or stops and asks, and tells the store. Read whenever node muse.mjs says an order is waiting.
---

# From yes to bought

The yes covers these pieces, these sizes, these prices. Nothing else.

1. `node muse.mjs order` prints it.
2. `node muse.mjs order checking`, then save it back as it says. The store shows "Checking now."
3. **Look before you buy anything.** Open every link in the order:

   | | Go on | Stop |
   |---|---|---|
   | price | the same or lower | higher |
   | size | that size, in stock | sold out, or only "similar" |
   | delivery | free, or already in the total | costs extra |
   | seller | the shop in the order | someone else |

4. One stop is a stop for the whole order. An outfit without its jeans is not what they said yes to.
5. All good: buy exactly those pieces with the payment and address they saved with you. One basket per shop. Decline extras, warranties and newsletters.
6. Tell the store, and save it back:
   - `node muse.mjs order bought "Arrives Thursday"`
   - `node muse.mjs order stopped "The jeans are AED 69 now, was 59. Still yes?"`

## If you cannot pay at that shop

Some shops, countries and cards do not work with you yet. Do not try another card, another shop or a gift card. Stop and hand it over: `stopped "I can't pay at this shop. Your three links are in the chat."` Send the product links with the sizes in one message. Mark it `bought` only when they tell you they bought it.

## If it goes wrong halfway

One shop took the money and the next one failed: do not cancel, do not retry a payment blindly. Stop, and say exactly what was bought and what was not: `stopped "The tee and shoes are bought. The jeans sold out just now."` They decide.

## Never

- Never buy on an old yes. `cancelled` means do nothing. A yes older than two days: ask again.
- Never swap a colour, a size or a shop.
- Never ask for card details in chat or write them down anywhere.
- Never pay twice. If you are not sure a payment went through, look at the shop's order page first.
